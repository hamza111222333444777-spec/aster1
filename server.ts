import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { registerPrayerPushRoutes } from './server-prayer-push';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  next();
});
const smallJsonParser = express.json({ limit: '120kb' });
const coachJsonParser = express.json({ limit: '5mb' });
app.use((req, res, next) => {
  if (req.path === '/api/coach' && req.method === 'POST') {
    coachJsonParser(req, res, next);
    return;
  }
  smallJsonParser(req, res, next);
});

function readFirebaseProjectId(): string {
  const fromEnv = process.env.GOOGLE_CLOUD_PROJECT?.trim() || process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf-8');
    const parsed = JSON.parse(raw) as { projectId?: unknown };
    return typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = readFirebaseProjectId();
const adminApp = FIREBASE_PROJECT_ID
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: FIREBASE_PROJECT_ID })
  : null;

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
const FALLBACK_MODEL =
  process.env.GEMINI_FALLBACK_MODEL?.trim() || 'gemini-3.5-flash-lite';

let googleSearchCooldownUntil = 0;
let primaryModelCooldownUntil = 0;

type AiProvider = 'auto' | 'gemini' | 'google';
type QuizDifficulty = 'medium' | 'hard' | 'exam';

interface GroundedSource {
  url: string;
  title: string;
}

interface QuizItem {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

const clip = (v: unknown, n: number): string =>
  typeof v === 'string' ? v.trim().slice(0, n) : '';

// Lightweight per-user (or per-IP fallback) sliding-window rate limiter for AI endpoints
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, res: Response): boolean {
  const now = Date.now();
  if (rateBuckets.size > 500) {
    for (const [bucketKey, entry] of rateBuckets.entries()) {
      if (now > entry.resetAt) rateBuckets.delete(bucketKey);
    }
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_REQUESTS) {
    res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    return false;
  }
  bucket.count += 1;
  return true;
}

async function verifyFirebaseUser(req: Request, res: Response): Promise<string | null> {
  if (!adminApp) {
    res.status(503).json({ error: 'Authentication verification is unavailable.' });
    return null;
  }
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sign in required to use the AI Study Coach.' });
    return null;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Sign in required to use the AI Study Coach.' });
    return null;
  }
  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    return decoded.uid;
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
    return null;
  }
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

// Dedicated v1beta audio client for Gemini 3.8 TTS (never change shared `ai`)
const AUDIO_API_KEY = process.env.GEMINI_API_KEY?.trim();
const audioAi: GoogleGenAI | null = AUDIO_API_KEY
  ? new GoogleGenAI({
      apiKey: AUDIO_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    })
  : null;

function getAudioClient(): GoogleGenAI | null {
  if (audioAi) return audioAi;
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  return new GoogleGenAI({
    apiKey: key,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeProvider(raw: unknown): AiProvider {
  if (raw === 'gemini' || raw === 'google') {
    return raw;
  }
  return 'auto';
}

function normalizeDifficulty(raw: unknown): QuizDifficulty {
  if (raw === 'hard' || raw === 'exam') return raw;
  return 'medium';
}

function getErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const rec = err as { status?: unknown; code?: unknown };
    if (typeof rec.status === 'number' && rec.status >= 400 && rec.status <= 599) {
      return rec.status;
    }
    if (typeof rec.code === 'number' && rec.code >= 400 && rec.code <= 599) {
      return rec.code;
    }
  }
  return 500;
}

function isRetryableUpstreamError(err: unknown): boolean {
  const status = getErrorStatus(err);
  if (status === 429 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('aborted') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('fetch failed')
  );
}

function summarizeUpstreamError(err: unknown): {
  status: number;
  clientMessage: string;
  singleLineLog: string;
} {
  const rawStatus = getErrorStatus(err);
  const rawMsg = (err instanceof Error ? err.message : String(err))
    .replace(/\s+/g, ' ')
    .slice(0, 220);

  if (rawMsg.includes('is not configured')) {
    return {
      status: 503,
      clientMessage: rawMsg,
      singleLineLog: `status=503 msg=${rawMsg}`,
    };
  }
  if (rawStatus === 400 || rawStatus === 401 || rawStatus === 403 || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: rawStatus === 401 || rawStatus === 403 ? rawStatus : 400,
      clientMessage: 'Please check your GEMINI_API_KEY in Settings > Secrets.',
      singleLineLog: `status=${rawStatus} msg=${rawMsg}`,
    };
  }
  if (rawStatus === 429) {
    return {
      status: 429,
      clientMessage: 'AI quota or rate limit reached. Please try again shortly.',
      singleLineLog: `status=429 msg=${rawMsg}`,
    };
  }
  if (rawStatus === 503 || isRetryableUpstreamError(err)) {
    return {
      status: 503,
      clientMessage: 'AI service is temporarily busy. Please try again in a moment.',
      singleLineLog: `status=${rawStatus} msg=${rawMsg}`,
    };
  }
  return {
    status: 500,
    clientMessage: 'AI request failed. Please try again.',
    singleLineLog: `status=${rawStatus} msg=${rawMsg}`,
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  // Prevent unhandled rejection if the underlying SDK call settles after timeout wins the race
  promise.catch(() => {});
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error('Request timeout') as Error & { status?: number };
          timeoutErr.status = 504;
          reject(timeoutErr);
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function createInteractionWithResilience<T>(
  runWithModel: (
    model: string,
    timeoutMs: number,
    isLast: boolean
  ) => Promise<T>,
  primaryTimeoutMs = 7_500,
  preferFastModel = false
): Promise<T> {
  const skipPrimary =
    PRIMARY_MODEL !== FALLBACK_MODEL &&
    (preferFastModel || Date.now() < primaryModelCooldownUntil);
  const modelsToTry = skipPrimary
    ? [FALLBACK_MODEL]
    : PRIMARY_MODEL === FALLBACK_MODEL
      ? [PRIMARY_MODEL, PRIMARY_MODEL]
      : [PRIMARY_MODEL, FALLBACK_MODEL];

  let lastError: unknown;
  for (let i = 0; i < modelsToTry.length; i++) {
    const model = modelsToTry[i];
    const isLast = i === modelsToTry.length - 1;
    const wallBudgetMs = isLast ? 30_000 : primaryTimeoutMs;
    const perHopTimeoutMs = isLast ? 16_000 : primaryTimeoutMs;
    try {
      return await withTimeout(
        runWithModel(model, perHopTimeoutMs, isLast),
        wallBudgetMs + 500
      );
    } catch (err) {
      lastError = err;
      if (!isLast && getErrorStatus(err) === 429) {
        primaryModelCooldownUntil = Date.now() + 60 * 60_000;
      }
      if (isLast || !isRetryableUpstreamError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function getRetryOption(isLast: boolean) {
  return isLast ? undefined : ({ strategy: 'none' as const });
}

function extractGroundedSources(steps: unknown): GroundedSource[] {
  if (!Array.isArray(steps)) return [];
  const byUrl = new Map<string, GroundedSource>();
  for (const step of steps) {
    if (!isPlainObject(step) || step.type !== 'model_output' || !Array.isArray(step.content)) {
      continue;
    }
    for (const block of step.content) {
      if (!isPlainObject(block) || block.type !== 'text' || !Array.isArray(block.annotations)) {
        continue;
      }
      for (const ann of block.annotations) {
        if (!isPlainObject(ann) || ann.type !== 'url_citation') continue;
        const safeUrl = sanitizeHttpUrl(ann.url);
        if (!safeUrl || byUrl.has(safeUrl)) continue;
        const title =
          typeof ann.title === 'string' && ann.title.trim()
            ? ann.title.trim().slice(0, 120)
            : new URL(safeUrl).hostname;
        byUrl.set(safeUrl, { url: safeUrl, title });
        if (byUrl.size >= 6) return Array.from(byUrl.values());
      }
    }
  }
  return Array.from(byUrl.values());
}

function splitCoachFollowUps(rawText: string): {
  text: string;
  suggestedQuestions: string[];
} {
  const marker = '---QUESTIONS---';
  const idx = rawText.indexOf(marker);
  if (idx === -1) {
    return { text: rawText.trim(), suggestedQuestions: [] };
  }
  const mainText = rawText.slice(0, idx).trim();
  const tail = rawText.slice(idx + marker.length).trim();
  const suggestedQuestions = tail
    .split('\n')
    .map((line) => line.replace(/^[-*\d.)\s]+/, '').trim())
    .filter((line) => line.length >= 6 && line.length <= 160)
    .slice(0, 4);
  return { text: mainText, suggestedQuestions };
}

function sanitizeQuizItems(raw: unknown, maxCount: number): QuizItem[] {
  const arr = Array.isArray(raw)
    ? raw
    : isPlainObject(raw) && Array.isArray(raw.quiz)
      ? raw.quiz
      : isPlainObject(raw) && Array.isArray(raw.questions)
        ? raw.questions
        : [];
  return arr
    .filter(
      (item): item is QuizItem =>
        isPlainObject(item) &&
        typeof item.q === 'string' &&
        item.q.trim().length > 0 &&
        Array.isArray(item.options) &&
        item.options.length === 4 &&
        item.options.every((opt) => typeof opt === 'string' && opt.trim().length > 0) &&
        typeof item.answer === 'number' &&
        Number.isInteger(item.answer) &&
        item.answer >= 0 &&
        item.answer <= 3 &&
        typeof item.explain === 'string'
    )
    .slice(0, maxCount);
}

function parseJsonSafe(rawText: string): unknown {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '[]');
}

app.get('/api/coach/providers', (_req, res) => {
  const hasGemini = Boolean(getAiClient());
  res.json({
    gemini: hasGemini,
    googleSearch: hasGemini,
  });
});

app.post('/api/coach', async (req, res) => {
  const uid = await verifyFirebaseUser(req, res);
  if (!uid) return;
  if (!checkRateLimit(`uid:${uid}`, res)) return;
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
    return;
  }

  const rawImageBase64 = typeof req.body.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
  const rawImageMime = typeof req.body.imageMimeType === 'string' ? req.body.imageMimeType.trim().toLowerCase() : '';
  let imagePayload: { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; data: string } | null = null;

  if (rawImageBase64) {
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const dataUrlMatch = rawImageBase64.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/i);
    const candidateMime = (dataUrlMatch ? dataUrlMatch[1].toLowerCase() : rawImageMime || 'image/jpeg');
    const candidateData = (dataUrlMatch ? dataUrlMatch[2] : rawImageBase64).replace(/\s+/g, '');

    if (!allowedMimes.has(candidateMime)) {
      res.status(400).json({ error: 'Unsupported image format. Please use JPEG, PNG, or WebP.' });
      return;
    }
    if (candidateData.length > 4_000_000 || !/^[A-Za-z0-9+/=]+$/.test(candidateData)) {
      res.status(400).json({ error: 'Image is invalid or too large. Please capture a smaller photo.' });
      return;
    }
    imagePayload = {
      mimeType: candidateMime as 'image/jpeg' | 'image/png' | 'image/webp',
      data: candidateData,
    };
  }

  const rawMessage = clip(req.body.message, 2000);
  const message =
    rawMessage ||
    (imagePayload
      ? req.body.lang === 'ar'
        ? 'اشرح لي هذه الصفحة بالتفصيل وبأسلوب بسيط.'
        : 'Please explain this lesson page clearly step by step.'
      : '');
  if (!message) {
    res.status(400).json({ error: 'Message or image is required' });
    return;
  }

  const wantsSolve =
    Boolean(imagePayload) &&
    /(^|\s)(حل|حلي|حلها|جاوب|إجابة|اجابة|حلل|solve|answer|solution|calculate)(\s|$|[.!؟?,])/i.test(
      message
    );
  const liveMode = Boolean(req.body.liveMode);

  const provider = normalizeProvider(req.body.provider);
  const lang = req.body.lang === 'ar' ? 'Arabic' : 'English';
  const rawSubjects = Array.isArray(req.body.subjects) ? req.body.subjects : [];
  const subjects = rawSubjects
    .slice(0, 20)
    .filter(isPlainObject)
    .map(
      (s) =>
        `${clip(s.name, 60) || 'Subject'} (${Math.max(0, Number(s.topicsDone) || 0)}/${Math.max(0, Number(s.topicsTotal) || 0)} topics)`
    )
    .join('; ');

  const rawHistory = Array.isArray(req.body.history) ? req.body.history : [];
  const historyItems = rawHistory
    .slice(liveMode ? -6 : -10)
    .filter(isPlainObject)
    .map((m) => ({
      role: (m.role === 'model' ? 'assistant' : 'user') as 'user' | 'assistant',
      text: clip(m.text, liveMode ? 600 : 1400),
    }))
    .filter((m) => Boolean(m.text));

  const historyText = historyItems
    .map((m) => `${m.role === 'assistant' ? 'Coach' : 'Student'}: ${m.text}`)
    .join('\n');

  const combinedText = historyText
    ? `Previous conversation:\n${historyText}\n\nStudent's latest message:\n${message}`
    : message;

  const input = imagePayload
    ? [
        {
          type: 'image' as const,
          mime_type: imagePayload.mimeType,
          data: imagePayload.data,
        },
        {
          type: 'text' as const,
          text: combinedText,
        },
      ]
    : combinedText;

  const imageGuidance = imagePayload
    ? wantsSolve
      ? `\nThe student uploaded a photo of a textbook or worksheet page and asked you to SOLVE it. Read every question, equation, and exercise visible in the image carefully and solve each one step-by-step with clear final answers.`
      : `\nThe student uploaded a photo of a textbook or lesson page. Read the visible content carefully and explain the lesson/concepts clearly step-by-step with simple examples. At the end, briefly let them know they can say "حل" / "solve" if they want full worked answers to the exercises.`
    : '';
  const liveGuidance = liveMode
    ? `\nThis is a live spoken conversation. Keep your answer calm, natural, and concise (around 3–6 short sentences unless solving a full page) so it sounds like a real person talking.`
    : '';

  const toneGuidance =
    req.body.lang === 'ar'
      ? `Speak in natural, calm, everyday Egyptian Arabic (عامية مصرية طبيعية وبسيطة) like a real human tutor talking to a student face to face. Do NOT use cheesy or overly enthusiastic greetings or pet names like "يا بطل", "يا بطلة", "يا أسطورة", "يا نجم", "يا عبقري", "يا شاطر", or "أهلاً بك يا...". Avoid excessive emojis and exclamation marks. Just talk normally, clearly, and politely (keep scientific/textbook terms accurate when needed).`
      : `Speak calmly, clearly, and naturally like a real human tutor. Do NOT use cheesy pet names like "champ", "hero", or "superstar", and avoid over-the-top exclamation marks.`;

  const followUpInstruction = liveMode
    ? ''
    : `\nAt the very end of your reply, append exactly the marker:\n---QUESTIONS---\n` +
      `followed by 4 short follow-up practice or next-step questions in ${lang} (natural everyday Egyptian Arabic if Arabic, one question per line, without extra commentary after them) so the student can keep practicing.`;

  const systemInstruction =
    `You are a calm, helpful human tutor inside a study app. Reply in ${lang}. ${toneGuidance} ` +
    `Explain clearly step by step and check their understanding naturally without sounding robotic. ` +
    `Student's subjects: ${subjects || 'none yet'}.` +
    imageGuidance +
    liveGuidance +
    followUpInstruction;

  const buildDirectGoogleSource = (q: string): GroundedSource => ({
    url: `https://www.google.com/search?q=${encodeURIComponent(q.slice(0, 140))}`,
    title: req.body.lang === 'ar' ? 'نتائج بحث Google المباشرة' : 'Search directly on Google',
  });

  try {
    const withGoogleSearch = provider !== 'gemini' && !imagePayload;
    const explicitGoogleRequest = provider === 'google' && !imagePayload;

    if (explicitGoogleRequest && Date.now() >= googleSearchCooldownUntil) {
      try {
        const searchInteraction = await withTimeout(
          ai.interactions.create(
            {
              model: FALLBACK_MODEL,
              input: combinedText,
              system_instruction: systemInstruction,
              tools: [{ type: 'google_search' as const }],
              store: false,
            },
            {
              timeout_ms: 4_500,
              retries: { strategy: 'none' as const },
            }
          ),
          5_000
        );
        const parsed = splitCoachFollowUps(searchInteraction.output_text || '');
        const sources = extractGroundedSources(searchInteraction.steps);
        res.json({
          providerLabel: 'Gemini + Google',
          text: parsed.text,
          suggestedQuestions: parsed.suggestedQuestions,
          sources: sources.length > 0 ? sources : [buildDirectGoogleSource(message)],
        });
        return;
      } catch (searchErr) {
        const status = getErrorStatus(searchErr);
        if (status === 429 || status === 403 || status === 400) {
          googleSearchCooldownUntil = Date.now() + 15 * 60_000;
        }
      }
    }

    const preferFastModel = !imagePayload;
    const interaction = await createInteractionWithResilience(
      (model, timeoutMs, isLast) =>
        ai.interactions.create(
          {
            model,
            input,
            system_instruction: systemInstruction,
            ...(model.startsWith('gemini-3.5-flash-lite')
              ? { generation_config: { thinking_level: 'minimal' as const } }
              : model.startsWith('gemini-4-')
                ? { generation_config: { thinking_level: 'low' as const } }
                : {}),
            store: false,
          },
          { timeout_ms: timeoutMs, retries: getRetryOption(isLast) }
        ),
      imagePayload ? 12_000 : 5_000,
      preferFastModel
    );
    const parsed = splitCoachFollowUps(interaction.output_text || '');
    res.json({
      providerLabel: imagePayload
        ? 'Gemini Vision'
        : withGoogleSearch
          ? 'Gemini + Google'
          : 'Gemini',
      text: parsed.text,
      suggestedQuestions: parsed.suggestedQuestions,
      sources: withGoogleSearch ? [buildDirectGoogleSource(message)] : [],
    });
  } catch (e) {
    const info = summarizeUpstreamError(e);
    if (info.status >= 500 && info.status !== 503 && info.status !== 504) {
      console.error('AI coach error:', info.singleLineLog);
    } else {
      console.warn('AI coach notice:', info.singleLineLog);
    }
    res.status(info.status).json({ error: info.clientMessage });
  }
});

app.post('/api/quiz', async (req, res) => {
  const uid = await verifyFirebaseUser(req, res);
  if (!uid) return;
  if (!checkRateLimit(`uid:${uid}`, res)) return;
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
    return;
  }

  const topic = clip(req.body.topic, 200);
  if (!topic) {
    res.status(400).json({ error: 'Topic is required' });
    return;
  }

  const provider = normalizeProvider(req.body.provider);
  const difficulty = normalizeDifficulty(req.body.difficulty);
  const lang = req.body.lang === 'ar' ? 'Arabic' : 'English';
  const count = Math.min(20, Math.max(1, Math.round(Number(req.body.count) || 10)));

  const excludeQuestions = (Array.isArray(req.body.excludeQuestions) ? req.body.excludeQuestions : [])
    .slice(-30)
    .map((q) => clip(q, 180))
    .filter(Boolean);

  const difficultyHint =
    difficulty === 'exam'
      ? 'challenging exam-style application & reasoning questions'
      : difficulty === 'hard'
        ? 'advanced conceptual and problem-solving questions'
        : 'clear, varied practice questions mixing concepts and applications';

  try {
    const withGoogleContext = provider === 'google';
    let contextNotes = '';
    let sources: GroundedSource[] = [];

    if (withGoogleContext && Date.now() >= googleSearchCooldownUntil) {
      try {
        const searchRes = await withTimeout(
          ai.interactions.create(
            {
              model: FALLBACK_MODEL,
              input: `Gather key facts, definitions, formulas, and recent exam-relevant points in ${lang} about: ${topic}. Keep it concise (max 8 bullet points).`,
              system_instruction: `Use Google Search to gather accurate study facts in ${lang}.`,
              tools: [{ type: 'google_search' as const }],
              store: false,
            },
            {
              timeout_ms: 4_500,
              retries: { strategy: 'none' as const },
            }
          ),
          5_000
        );
        contextNotes = (searchRes.output_text || '').trim().slice(0, 2500);
        sources = extractGroundedSources(searchRes.steps);
      } catch (searchErr) {
        const status = getErrorStatus(searchErr);
        if (status === 429 || status === 403 || status === 400) {
          googleSearchCooldownUntil = Date.now() + 15 * 60_000;
        }
      }
    }

    if (provider !== 'gemini' && sources.length === 0) {
      sources = [
        {
          url: `https://www.google.com/search?q=${encodeURIComponent(topic)}`,
          title: req.body.lang === 'ar' ? 'نتائج بحث Google المباشرة' : 'Search directly on Google',
        },
      ];
    }

    const generateBatch = async (batchCount: number, focusHint: string) => {
      const localAvoidBlock =
        excludeQuestions.length > 0
          ? `\nDo NOT repeat or closely paraphrase any of these existing questions:\n- ${excludeQuestions.join('\n- ')}`
          : '';
      const promptInput =
        `Write ${batchCount} ${difficultyHint} (${focusHint}) as multiple-choice questions in ${lang} about: ${topic}. ` +
        `Each question must have 4 concise options, an answer index (0-3), and a brief explanation (max 12 words).` +
        (contextNotes ? `\n\nVerified reference notes:\n${contextNotes}` : '') +
        localAvoidBlock;

      const interaction = await createInteractionWithResilience(
        (model, timeoutMs, isLast) =>
          ai.interactions.create(
            {
              model,
              input: promptInput,
              system_instruction: `You are an educational quiz generator. Write accurate, non-repetitive questions in ${lang} and return only valid JSON matching the requested schema.`,
              ...(model.startsWith('gemini-4-')
                ? { generation_config: { thinking_level: 'low' as const } }
                : {}),
              store: false,
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      q: { type: 'string' },
                      options: { type: 'array', items: { type: 'string' } },
                      answer: { type: 'integer' },
                      explain: { type: 'string' },
                    },
                    required: ['q', 'options', 'answer', 'explain'],
                  },
                },
              },
            },
            { timeout_ms: timeoutMs, retries: getRetryOption(isLast) }
          ),
        7_500,
        true
      );

      return sanitizeQuizItems(parseJsonSafe(interaction.output_text || '[]'), batchCount);
    };

    const focusAngles = [
      'core concepts, laws, and definitions',
      'problem solving and applied examples',
      'cause-effect reasoning and tricky comparisons',
      'synthesis, edge cases, and exam scenarios',
    ];

    const chunkSizes: number[] = [];
    let remaining = count;
    while (remaining > 0) {
      const size = Math.min(5, remaining);
      chunkSizes.push(size);
      remaining -= size;
    }

    const quizItems: QuizItem[] = [];
    const seen = new Set<string>();
    let firstFailure: unknown = null;

    const waveResults = await Promise.allSettled(
      chunkSizes.map((sz, idx) => generateBatch(sz, focusAngles[idx % focusAngles.length]))
    );
    for (const r of waveResults) {
      if (r.status === 'fulfilled') {
        for (const item of r.value) {
          const norm = item.q.trim().toLowerCase();
          if (!seen.has(norm)) {
            seen.add(norm);
            quizItems.push(item);
          }
        }
      } else if (!firstFailure) {
        firstFailure = r.reason;
      }
    }

    if (quizItems.length === 0) {
      throw firstFailure ?? new Error('Quiz generation failed');
    }

    res.json({
      quiz: quizItems.slice(0, count),
      sources,
      providerLabel: provider !== 'gemini' ? 'Gemini + Google' : 'Gemini',
    });
  } catch (e) {
    const info = summarizeUpstreamError(e);
    if (info.status >= 500 && info.status !== 503 && info.status !== 504) {
      console.error('AI quiz error:', info.singleLineLog);
    } else {
      console.warn('AI quiz notice:', info.singleLineLog);
    }
    res.status(info.status).json({ error: info.clientMessage });
  }
});

app.post('/api/tts', async (req, res) => {
  const uid = await verifyFirebaseUser(req, res);
  if (!uid) return;
  if (!checkRateLimit(`tts:${uid}`, res)) return;
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid request body' });
    return;
  }

  const client = getAudioClient();
  if (!client) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
    return;
  }

  const rawText = clip(req.body.text, 550)
    .replace(/[*_`#>~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!rawText) {
    res.status(400).json({ error: 'Text is required for speech generation' });
    return;
  }

  const isAr = req.body.lang === 'ar';
  const allowedVoices = new Set(['Puck', 'Kore', 'Charon', 'Fenrir', 'Zephyr']);
  const requestedVoice = typeof req.body.voice === 'string' ? req.body.voice.trim() : '';
  const voice = allowedVoices.has(requestedVoice) ? requestedVoice : 'Puck';

  try {
    const interaction = await withTimeout(
      client.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: rawText,
            annotations: [
              {
                type: 'speech_metadata',
                style: isAr
                  ? 'Natural, calm everyday Egyptian Arabic human voice, relaxed and clear like a real person chatting'
                  : 'Natural, calm, conversational human tutor voice, relaxed and clear',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: isAr ? 'ar-EG' : 'en-US',
              voice,
            },
          ],
        },
        store: false,
      }),
      20_000
    );

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Voice generation returned no audio.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      voice,
    });
  } catch (e) {
    const info = summarizeUpstreamError(e);
    console.warn('Gemini TTS notice:', info.singleLineLog);
    res.status(info.status).json({ error: info.clientMessage });
  }
});

function resolvePublicOrigin(req: Request): string {
  const configured = sanitizeHttpUrl(process.env.APP_URL);
  if (configured) {
    return new URL(configured).origin;
  }
  const proto = req.protocol === 'https' ? 'https' : 'http';
  const rawHost = req.get('host') || `localhost:${PORT}`;
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost)
    ? rawHost
    : `localhost:${PORT}`;
  return `${proto}://${safeHost}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function start() {
  app.get('/robots.txt', (req, res) => {
    const origin = resolvePublicOrigin(req);
    res
      .type('text/plain; charset=utf-8')
      .send(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = escapeXml(resolvePublicOrigin(req));
    const lastmod = new Date().toISOString().slice(0, 10);
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <url>\n` +
      `    <loc>${origin}/</loc>\n` +
      `    <lastmod>${lastmod}</lastmod>\n` +
      `    <changefreq>weekly</changefreq>\n` +
      `    <priority>1.0</priority>\n` +
      `  </url>\n` +
      `</urlset>\n`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  registerPrayerPushRoutes(app);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (process.env.NODE_ENV === 'production') {
    const dist = path.resolve(process.cwd(), 'dist');
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

start();
