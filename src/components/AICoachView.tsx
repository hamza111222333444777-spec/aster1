import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Camera,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Mic,
  MicOff,
  Plus,
  Radio,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Lang, Subject } from '../types';
import { auth } from '../firebase';
import { FlashcardsSection } from './FlashcardsSection';
import {
  AILiveOverlay,
  CameraCaptureModal,
  CapturedPageImage,
  getSpeechRecognitionCtor,
  SpeechRecognitionLike,
} from './AICoachLiveAndCamera';
import {
  createGeminiSpeechController,
  GeminiSpeechController,
} from '../utils/geminiSpeech';

interface Props {
  lang: Lang;
  subjects: Subject[];
  initialPrompt?: string;
  onConsumeInitialPrompt?: () => void;
}

type AiProvider = 'auto' | 'gemini' | 'google';
type QuizDifficulty = 'medium' | 'hard' | 'exam';

interface GroundedSource {
  url: string;
  title: string;
}

interface Msg {
  role: 'user' | 'model';
  text: string;
  imagePreviewUrl?: string;
  providerLabel?: string;
  sources?: GroundedSource[];
  suggestedQuestions?: string[];
}

interface Q {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

interface ProviderStatus {
  gemini: boolean;
  googleSearch: boolean;
}

const L = {
  en: {
    title: 'AI Study Coach & Question Bank',
    subtitle: 'Connected to Gemini and Google for explanations, sources, and expanded quizzes',
    ask: 'Ask anything about your studies…',
    send: 'Send',
    quiz: 'Expanded Question Bank',
    topic: 'Topic (e.g. Photosynthesis, Algebra, Grammar)',
    make: 'Generate Quiz',
    moreBtn: '+10 More Questions',
    resetQuiz: 'Clear',
    err: 'Something went wrong. Try again.',
    signInRequired: 'Please sign in with Google first to use the AI Study Coach.',
    hello:
      'Hi! Ask me to explain any lesson, look up references on Google, or drill you with follow-up questions.',
    sourcesTitle: 'Google Sources',
    followUpTitle: 'Suggested Questions',
    countLabel: 'Questions',
    diffLabel: 'Level',
    diffMedium: 'Standard',
    diffHard: 'Advanced',
    diffExam: 'Exam Style',
    scoreLabel: 'Score',
    answeredLabel: 'Answered',
    ready: 'Connected',
    providers: {
      auto: 'Gemini + Google',
      gemini: 'Gemini',
      google: 'Google Search',
    },
    quickActionsTitle: 'Quick Study Actions',
    actionExplain: 'Explain Lesson',
    actionSummarize: 'Summarize Topic',
    actionPlan: '60-Min Study Plan',
    starterQuestions: [
      'Give me 5 practice questions on my current subjects',
      'Explain the hardest concept step by step with examples',
      'Build me a 60-minute focused revision plan',
      'Quiz me with 3 quick conceptual questions right now',
    ],
  },
  ar: {
    title: 'المساعد الذكي وبنك الأسئلة',
    subtitle: 'متصل بـ Gemini و Google للشرح المباشر، الروابط، وتوليد أسئلة أكثر',
    ask: 'اسأل أي سؤال في المنهج أو اطلب أسئلة تدريبية…',
    send: 'إرسال',
    quiz: 'كويز وأسئلة تدريبية موسعة',
    topic: 'الموضوع أو الدرس (مثلاً: البناء الضوئي، المعادلات، القواعد)',
    make: 'اعمل أسئلة',
    moreBtn: '+10 أسئلة إضافية',
    resetQuiz: 'مسح',
    err: 'حصل خطأ. جرّب تاني.',
    signInRequired: 'من فضلك سجّل دخول بحساب Google الأول عشان تستخدم المساعد الذكي.',
    hello:
      'إزيك؟ قولي إيه اللي واقف معاك في المذاكرة، أو صوّر الصفحة وهنشرحها أو نحلها سوا بهدوء.',
    sourcesTitle: 'مصادر بحث Google',
    followUpTitle: 'أسئلة مقترحة للمتابعة',
    countLabel: 'عدد الأسئلة',
    diffLabel: 'المستوى',
    diffMedium: 'متوسط',
    diffHard: 'متقدم',
    diffExam: 'أسئلة امتحانات',
    scoreLabel: 'النتيجة',
    answeredLabel: 'تمت الإجابة',
    ready: 'متصل',
    providers: {
      auto: 'Gemini + Google',
      gemini: 'Gemini',
      google: 'بحث Google',
    },
    quickActionsTitle: 'أدوات المذاكرة السريعة',
    actionExplain: 'اشرح درس',
    actionSummarize: 'لخّص موضوع',
    actionPlan: 'خطة مراجعة 60 د',
    starterQuestions: [
      'اديني 5 أسئلة تدريبية على موادي الحالية مع الحل',
      'اشرح لي أصعب جزء في المادة خطوة بخطوة بالأمثلة',
      'اعمل لي خطة مراجعة مركزة لمدة 60 دقيقة',
      'اسألني 3 أسئلة فهم سريعة لاختبار مستواي',
    ],
  },
};

function isSafeExternalUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

async function post<T = Record<string, unknown>>(
  url: string,
  body: unknown,
  signInMsg: string
): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error(signInMsg);
  }
  const idToken = await currentUser.getIdToken();
  const r = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(body),
  });
  const payload = await r.json().catch(() => ({}));
  if (!r.ok) {
    const errMsg =
      payload && typeof payload.error === 'string' && payload.error
        ? payload.error
        : 'Request failed';
    throw new Error(errMsg);
  }
  return payload as T;
}

export function AICoachView({
  lang,
  subjects,
  initialPrompt,
  onConsumeInitialPrompt,
}: Props) {
  const x = L[lang];
  const ar = lang === 'ar';
  const [coachMode, setCoachMode] = useState<'tutor' | 'quiz' | 'flashcards'>('tutor');
  const [provider, setProvider] = useState<AiProvider>('auto');
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>({
    gemini: true,
    googleSearch: true,
  });

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [liveOpen, setLiveOpen] = useState(false);
  const [pendingImage, setPendingImage] = useState<CapturedPageImage | null>(null);
  const [listening, setListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const micRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRef = useRef<GeminiSpeechController | null>(null);
  if (!speechRef.current) {
    speechRef.current = createGeminiSpeechController();
  }
  const micSupported = Boolean(getSpeechRecognitionCtor());

  const [topic, setTopic] = useState('');
  const [quizCount, setQuizCount] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('medium');
  const [quiz, setQuiz] = useState<Q[]>([]);
  const [quizSources, setQuizSources] = useState<GroundedSource[]>([]);
  const [quizLabel, setQuizLabel] = useState('');
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [quizBusy, setQuizBusy] = useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      try {
        micRef.current?.stop();
      } catch {
        // Ignore
      }
      speechRef.current?.stop();
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/coach/providers')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data && typeof data.gemini === 'boolean') {
          setProviderStatus({
            gemini: Boolean(data.gemini),
            googleSearch: Boolean(data.googleSearch),
          });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setInput(initialPrompt.trim());
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  const displayedMsgs: Msg[] = [
    {
      role: 'model',
      text: x.hello,
      suggestedQuestions: x.starterQuestions,
    },
    ...msgs,
  ];

  async function send(
    overrideText?: string,
    overrideImage?: CapturedPageImage,
    liveMode = false
  ): Promise<string> {
    const imgToSend = overrideImage ?? pendingImage ?? undefined;
    const rawText = (overrideText ?? input).trim();
    const text =
      rawText ||
      (imgToSend
        ? ar
          ? 'اشرح لي هذه الصفحة بالتفصيل وبأسلوب بسيط.'
          : 'Please explain this lesson page clearly step by step.'
        : '');
    if (!text || (chatBusy && !liveMode)) return '';
    if (!overrideText) setInput('');
    if (!overrideImage && pendingImage) setPendingImage(null);
    setError('');
    setChatBusy(true);
    const history = msgs.map((m) => ({ role: m.role, text: m.text }));
    const prevMsgs = msgs;
    setMsgs((m) => [
      ...m,
      { role: 'user', text, imagePreviewUrl: imgToSend?.dataUrl },
    ]);
    try {
      const d = await post<{
        text?: string;
        providerLabel?: string;
        sources?: GroundedSource[];
        suggestedQuestions?: string[];
      }>(
        '/api/coach',
        {
          message: text,
          history,
          lang,
          subjects,
          provider,
          liveMode,
          ...(imgToSend
            ? {
                imageBase64: imgToSend.base64,
                imageMimeType: imgToSend.mimeType,
              }
            : {}),
        },
        x.signInRequired
      );
      const replyText = String(d.text ?? '');
      setMsgs((m) => [
        ...m,
        {
          role: 'model',
          text: replyText,
          providerLabel: d.providerLabel,
          sources: Array.isArray(d.sources) ? d.sources : [],
          suggestedQuestions: Array.isArray(d.suggestedQuestions) ? d.suggestedQuestions : [],
        },
      ]);
      return replyText;
    } catch (err) {
      setMsgs(prevMsgs);
      if (!overrideText && rawText) setInput(rawText);
      if (imgToSend && !overrideImage) setPendingImage(imgToSend);
      const msg = err instanceof Error && err.message ? err.message : x.err;
      setError(msg);
      throw new Error(msg);
    } finally {
      setChatBusy(false);
    }
  }

  const toggleChatMic = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        ar
          ? 'المتصفح الحالي لا يدعم التعرّف الصوتي. يمكنك استخدام الكتابة أو الكاميرا.'
          : 'Voice recognition is unavailable in this browser.'
      );
      return;
    }
    if (listening) {
      try {
        micRef.current?.stop();
      } catch {
        // Ignore
      }
      setListening(false);
      return;
    }
    setError('');
    try {
      const rec = new Ctor();
      rec.lang = ar ? 'ar-EG' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript) {
          setInput(transcript);
          void send(transcript).catch(() => {});
        }
      };
      rec.onerror = () => {
        setListening(false);
        setError(
          ar
            ? 'تعذّر استخدام الميكروفون. تأكد من صلاحية المايك في المتصفح.'
            : 'Could not access microphone. Please check browser permissions.'
        );
      };
      rec.onend = () => setListening(false);
      micRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setError(
        ar
          ? 'الميكروفون غير متاح الآن. اكتب سؤالك أو جرّب مرة أخرى.'
          : 'Microphone unavailable right now.'
      );
    }
  };

  async function generateQuiz(append: boolean) {
    const cleanTopic = topic.trim();
    if (!cleanTopic || quizBusy) return;
    setError('');
    setQuizBusy(true);
    if (!append) {
      setPicked({});
      setQuiz([]);
      setQuizSources([]);
      setQuizLabel('');
    }
    try {
      const batchCount = append ? 10 : quizCount;
      const excludeQuestions = append ? quiz.map((item) => item.q) : [];
      const data = await post<{
        quiz?: Q[];
        sources?: GroundedSource[];
        providerLabel?: string;
      }>(
        '/api/quiz',
        {
          topic: cleanTopic,
          lang,
          count: batchCount,
          difficulty,
          provider,
          excludeQuestions,
        },
        x.signInRequired
      );
      const nextItems = Array.isArray(data.quiz) ? data.quiz : [];
      setQuiz((prev) => {
        if (!append) return nextItems;
        const seen = new Set(prev.map((q) => q.q.trim().toLowerCase()));
        const uniqueNew = nextItems.filter((q) => !seen.has(q.q.trim().toLowerCase()));
        return [...prev, ...uniqueNew];
      });
      if (Array.isArray(data.sources) && data.sources.length > 0) {
        setQuizSources(data.sources);
      }
      if (data.providerLabel) setQuizLabel(data.providerLabel);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : x.err);
    } finally {
      setQuizBusy(false);
    }
  }

  const answeredCount = Object.keys(picked).length;
  const correctCount = quiz.reduce(
    (acc, q, idx) => (picked[idx] === q.answer ? acc + 1 : acc),
    0
  );
  const wrongItems = quiz
    .map((q, idx) => ({ q, idx, chosen: picked[idx] }))
    .filter((entry) => entry.chosen !== undefined && entry.chosen !== entry.q.answer);
  const accuracyPct =
    answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  const analyzeMistakes = () => {
    if (wrongItems.length === 0 || chatBusy) return;
    const summary = wrongItems
      .slice(0, 6)
      .map(
        (w, i) =>
          `${i + 1}) ${w.q.q} — ${ar ? 'إجابتي:' : 'My answer:'} "${w.q.options[w.chosen] || ''}" | ${ar ? 'الصحيحة:' : 'Correct:'} "${w.q.options[w.q.answer] || ''}"`
      )
      .join('\n');
    const prompt = ar
      ? `حلّل أخطائي دي في موضوع "${topic.trim() || subjects[0]?.name || 'الدرس'}":\n${summary}\nاشرح لي ليه كل إجابة غلط، واديني قاعدة سريعة أحفظ بيها الصح.`
      : `Analyze these mistakes on "${topic.trim() || subjects[0]?.name || 'my topic'}":\n${summary}\nExplain clearly why each answer was wrong and give me a quick memory tip.`;
    setCoachMode('tutor');
    void send(prompt);
  };

  const card =
    'aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-4 sm:p-5';
  const field =
    'flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50';
  const btn =
    'aster-btn-pro inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap';

  const activeFocusTopic =
    topic.trim() ||
    input.trim() ||
    subjects[0]?.name ||
    (lang === 'ar' ? 'الدرس الحالي' : 'my current lesson');

  const triggerQuickAction = (kind: 'explain' | 'summarize' | 'plan') => {
    if (chatBusy) return;
    if (kind === 'explain') {
      void send(
        lang === 'ar'
          ? `اشرح لي موضوع "${activeFocusTopic}" خطوة بخطوة بأسلوب سهل مع أمثلة عملية و3 نقاط أساسية للحفظ.`
          : `Explain "${activeFocusTopic}" step by step in simple language with practical examples and 3 key takeaways.`
      );
    } else if (kind === 'summarize') {
      void send(
        lang === 'ar'
          ? `لخّص لي موضوع "${activeFocusTopic}" في نقاط مركزة ومختصرة سهلة المراجعة قبل الامتحان.`
          : `Summarize "${activeFocusTopic}" into concise bullet points ideal for quick exam revision.`
      );
    } else {
      void send(
        lang === 'ar'
          ? `اعمل لي خطة مراجعة مركزة لمدة 60 دقيقة لموضوع "${activeFocusTopic}" مقسمة بالوقت مع استراحة قصيرة.`
          : `Build me a focused 60-minute revision plan for "${activeFocusTopic}" broken down by time blocks with a short break.`
      );
    }
  };

  const providerOptions: AiProvider[] = ['auto', 'gemini', 'google'];

  return (
    <div className="space-y-6">
      {/* Header + Live Connection Indicators */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-100">
            <Sparkles size={20} className="text-violet-600 dark:text-cyan-400" />
            {x.title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {x.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium ${
              providerStatus.gemini
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-500'
            }`}
          >
            <CheckCircle2 size={13} />
            Gemini: {x.ready}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium ${
              providerStatus.googleSearch
                ? 'border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-500'
            }`}
          >
            <Globe size={13} />
            Google: {x.ready}
          </span>
        </div>
      </div>

      {/* Clean 3-Mode SaaS Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-white/[0.04] w-fit">
        {(
          [
            { id: 'tutor', label: ar ? 'المدرس الذكي' : 'AI Tutor' },
            { id: 'quiz', label: ar ? 'الاختبار التكيفي' : 'Adaptive Quiz' },
            { id: 'flashcards', label: ar ? 'البطاقات الذكية' : 'Smart Flashcards' },
          ] as const
        ).map((tab) => {
          const active = coachMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCoachMode(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'aster-nav-active shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Engine Switcher (Tutor & Quiz only) */}
      {coachMode !== 'flashcards' && (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {providerOptions.map((opt) => {
            const active = provider === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setProvider(opt)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-violet-500/10'
                }`}
              >
                {x.providers[opt]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={chatBusy}
            onClick={() => triggerQuickAction('explain')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <BookOpen size={13} />
            {x.actionExplain}
          </button>
          <button
            type="button"
            disabled={chatBusy}
            onClick={() => triggerQuickAction('summarize')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <FileText size={13} />
            {x.actionSummarize}
          </button>
          <button
            type="button"
            disabled={chatBusy}
            onClick={() => triggerQuickAction('plan')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <CalendarClock size={13} />
            {x.actionPlan}
          </button>
          <button
            type="button"
            disabled={chatBusy}
            onClick={() => setCameraOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/45 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-800 dark:text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Camera size={13} />
            {ar ? 'صوّر صفحة' : 'Scan Page'}
          </button>
          <button
            type="button"
            onClick={() => setLiveOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-fuchsia-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow hover:brightness-110 cursor-pointer transition-all"
          >
            <Radio size={13} className="animate-pulse" />
            {ar ? 'AI لايف مباشر' : 'AI Live'}
          </button>
        </div>
      </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-600 dark:text-rose-400"
        >
          {error}
        </p>
      )}

      {coachMode === 'flashcards' && (
        <FlashcardsSection
          lang={lang}
          subjects={subjects}
          currentUid={auth.currentUser?.uid}
        />
      )}

      {/* AI Chat Section */}
      {coachMode === 'tutor' && (
      <section className={card}>
        <div className="max-h-[28rem] space-y-4 overflow-y-auto pb-3">
          {displayedMsgs.map((m, i) => {
            const isLastModel = m.role === 'model' && i === displayedMsgs.length - 1;
            const validSources = (m.sources || []).filter((s) => isSafeExternalUrl(s.url));
            return (
              <div key={i} className="space-y-2">
                <div className={m.role === 'user' ? 'text-end' : 'text-start'}>
                  {m.role === 'model' && m.providerLabel && (
                    <div className="mb-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      {m.providerLabel}
                    </div>
                  )}
                  <span
                    className={`inline-block max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-medium'
                        : 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {m.imagePreviewUrl && (
                      <img
                        src={m.imagePreviewUrl}
                        alt={ar ? 'صفحة مرفوعة' : 'Uploaded lesson page'}
                        className="mb-2 max-h-56 w-auto rounded-xl border border-white/20 object-contain"
                      />
                    )}
                    {m.text}
                  </span>
                  {m.role === 'model' && i > 0 && (
                    <div className="mt-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (speakingIdx === i) {
                            speechRef.current?.stop();
                            setSpeakingIdx(null);
                            return;
                          }
                          setSpeakingIdx(i);
                          void speechRef.current?.speak(m.text, lang, {
                            voice: 'Puck',
                            onStart: () => setSpeakingIdx(i),
                            onEnd: () => setSpeakingIdx((curr) => (curr === i ? null : curr)),
                          });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-500 hover:text-cyan-600 dark:text-slate-400 dark:hover:text-cyan-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer transition-colors"
                      >
                        {speakingIdx === i ? <VolumeX size={13} /> : <Volume2 size={13} />}
                        <span>
                          {speakingIdx === i
                            ? ar
                              ? 'إيقاف الصوت'
                              : 'Stop'
                            : ar
                              ? 'اسمع بصوت Gemini'
                              : 'Listen'}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {validSources.length > 0 && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 p-2.5">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <Globe size={12} />
                      {x.sourcesTitle}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {validSources.map((src, si) => (
                        <a
                          key={si}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-xs text-sky-600 dark:text-sky-400 hover:underline"
                        >
                          <span className="max-w-[14rem] truncate">{src.title}</span>
                          <ExternalLink size={11} />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {isLastModel && m.suggestedQuestions && m.suggestedQuestions.length > 0 && (
                  <div className="pt-1">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <HelpCircle size={12} />
                      {x.followUpTitle}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {m.suggestedQuestions.map((qText, qi) => (
                        <button
                          key={qi}
                          type="button"
                          disabled={chatBusy}
                          onClick={() => void send(qText)}
                          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-2.5 py-1.5 text-start text-xs text-slate-700 dark:text-slate-200 hover:border-amber-500/60 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {qText}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {chatBusy && <p className="text-sm text-slate-500">…</p>}
        </div>

        {pendingImage && (
          <div className="mb-2.5 flex flex-wrap items-center gap-3 rounded-2xl border border-cyan-500/35 bg-cyan-500/10 p-2.5">
            <img
              src={pendingImage.dataUrl}
              alt={ar ? 'معاينة الصفحة' : 'Page preview'}
              className="h-16 w-16 rounded-xl object-cover border border-cyan-400/30 shrink-0"
            />
            <div className="flex-1 min-w-[160px] flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={chatBusy}
                onClick={() =>
                  void send(
                    ar
                      ? 'اشرح لي هذه الصفحة بالتفصيل وبأسلوب بسيط.'
                      : 'Please explain this lesson page clearly step by step.',
                    pendingImage
                  ).then(() => setPendingImage(null)).catch(() => {})
                }
                className="aster-btn-pro px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {ar ? '📖 اشرح الصفحة' : '📖 Explain Page'}
              </button>
              <button
                type="button"
                disabled={chatBusy}
                onClick={() =>
                  void send(
                    ar
                      ? 'حل جميع الأسئلة والمسائل في هذه الصفحة خطوة بخطوة مع الإجابة النهائية.'
                      : 'Solve all exercises and questions on this page step by step with final answers.',
                    pendingImage
                  ).then(() => setPendingImage(null)).catch(() => {})
                }
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer disabled:opacity-50"
              >
                {ar ? '✅ حل الصفحة' : '✅ Solve Page'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPendingImage(null)}
              aria-label={ar ? 'إزالة الصورة' : 'Remove photo'}
              className="p-1.5 rounded-xl text-slate-500 hover:bg-white/20 hover:text-rose-500 cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            disabled={chatBusy}
            onClick={() => setCameraOpen(true)}
            title={ar ? 'صوّر صفحة الدرس أو المسألة' : 'Scan textbook page'}
            aria-label={ar ? 'صوّر صفحة' : 'Scan page'}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <Camera size={18} />
          </button>

          {micSupported && (
            <button
              type="button"
              disabled={chatBusy}
              onClick={toggleChatMic}
              title={
                listening
                  ? ar
                    ? 'إيقاف التسجيل'
                    : 'Stop listening'
                  : ar
                    ? 'تكلّم بسؤالك بالمايك'
                    : 'Speak question'
              }
              aria-label={ar ? 'التحدث بالمايك' : 'Voice input'}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all cursor-pointer disabled:opacity-50 ${
                listening
                  ? 'border-rose-400 bg-rose-500 text-white animate-pulse shadow-lg'
                  : 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300 hover:bg-violet-500/20'
              }`}
            >
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          )}

          <input
            className={`${field} text-base sm:text-sm`}
            value={input}
            placeholder={
              pendingImage
                ? ar
                  ? 'اكتب «حل» أو سؤالك عن الصورة...'
                  : 'Type "solve" or ask about the photo...'
                : x.ask
            }
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                void send().catch(() => {});
              }
            }}
          />
          <button
            type="button"
            className={btn}
            onClick={() => void send().catch(() => {})}
            disabled={chatBusy}
          >
            <Send size={16} />
            {x.send}
          </button>
        </div>
      </section>
      )}

      <CameraCaptureModal
        open={cameraOpen}
        lang={lang}
        onClose={() => setCameraOpen(false)}
        onCaptured={(img) => setPendingImage(img)}
      />

      <AILiveOverlay
        open={liveOpen}
        lang={lang}
        onClose={() => setLiveOpen(false)}
        onAskLive={async (spokenText, liveImg) => {
          return await send(spokenText, liveImg, true);
        }}
      />

      {/* Expanded Question Bank / Quiz Section */}
      {coachMode === 'quiz' && (
      <section className={card}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-900 dark:text-slate-100">{x.quiz}</h3>
          {quiz.length > 0 && (
            <div className="flex items-center gap-3 text-xs font-semibold">
              {quizLabel && (
                <span className="text-amber-600 dark:text-amber-400">{quizLabel}</span>
              )}
              <span className="text-slate-600 dark:text-slate-300">
                {x.answeredLabel}: {answeredCount}/{quiz.length}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {x.scoreLabel}: {correctCount}/{quiz.length}
              </span>
            </div>
          )}
        </div>

        {subjects.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {subjects.slice(0, 8).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setTopic(s.name)}
                className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                  topic === s.name
                    ? 'border-violet-500 bg-violet-500/15 text-violet-700 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-violet-500/50'
                }`}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}

        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">{x.countLabel}:</span>
            {[5, 10, 15, 20].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQuizCount(n)}
                className={`rounded-md border px-2.5 py-1 font-semibold cursor-pointer ${
                  quizCount === n
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">{x.diffLabel}:</span>
            {(
              [
                { id: 'medium', label: x.diffMedium },
                { id: 'hard', label: x.diffHard },
                { id: 'exam', label: x.diffExam },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDifficulty(d.id)}
                className={`rounded-md border px-2.5 py-1 font-semibold cursor-pointer ${
                  difficulty === d.id
                    ? 'border-cyan-500 bg-cyan-500/20 text-cyan-700 dark:text-cyan-300'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <input
            className={field}
            list="coach-subjects"
            value={topic}
            placeholder={x.topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                void generateQuiz(false);
              }
            }}
          />
          <datalist id="coach-subjects">
            {subjects.map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>
          <button
            type="button"
            className={btn}
            onClick={() => void generateQuiz(false)}
            disabled={quizBusy || !topic.trim()}
          >
            {x.make}
          </button>
        </div>

        {quizSources.filter((s) => isSafeExternalUrl(s.url)).length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-500 dark:text-slate-400">
              <Globe size={12} />
              {x.sourcesTitle}:
            </span>
            {quizSources
              .filter((s) => isSafeExternalUrl(s.url))
              .map((src, si) => (
                <a
                  key={si}
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2 py-0.5 text-sky-600 dark:text-sky-400 hover:underline"
                >
                  <span className="max-w-[12rem] truncate">{src.title}</span>
                  <ExternalLink size={11} />
                </a>
              ))}
          </div>
        )}

        <div className="mt-4 space-y-4">
          {quiz.map((q, qi) => (
            <div
              key={qi}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5"
            >
              <p className="mb-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                {qi + 1}. {q.q}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, oi) => {
                  const chosen = picked[qi] !== undefined;
                  const right = oi === q.answer;
                  const tone = !chosen
                    ? 'border-slate-300 dark:border-slate-700 hover:border-amber-500/50'
                    : right
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : picked[qi] === oi
                        ? 'border-rose-500 bg-rose-500/10'
                        : 'border-slate-300 dark:border-slate-700 opacity-75';
                  return (
                    <button
                      key={oi}
                      type="button"
                      disabled={chosen}
                      onClick={() => setPicked((p) => ({ ...p, [qi]: oi }))}
                      className={`rounded-lg border px-3 py-2 text-start text-sm text-slate-900 dark:text-slate-100 cursor-pointer transition-colors ${tone}`}
                    >
                      {o}
                    </button>
                  );
                })}
              </div>
              {picked[qi] !== undefined && (
                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{q.explain}</p>
              )}
            </div>
          ))}
        </div>

        {answeredCount >= 3 && (
          <div
            className={`mt-4 rounded-2xl border p-4 flex flex-wrap items-center justify-between gap-3 ${
              accuracyPct >= 80
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200'
                : accuracyPct >= 50
                  ? 'border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                  : 'border-rose-500/35 bg-rose-500/10 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="text-xs sm:text-sm font-semibold">
              {accuracyPct >= 80
                ? ar
                  ? `أداء ممتاز (${accuracyPct}%)! جرّب رفع المستوى إلى «متقدم» أو «أسئلة امتحانات».`
                  : `Strong accuracy (${accuracyPct}%)! Ready to step up to Advanced or Exam Style.`
                : accuracyPct >= 50
                  ? ar
                    ? `تقدّم جيد (${accuracyPct}%) — راجع الأخطاء لتقوية النقاط الضعيفة.`
                    : `Solid progress (${accuracyPct}%) — review missed questions to lock them in.`
                  : ar
                    ? `دقتك الحالية (${accuracyPct}%) — خلّي المدرس الذكي يشرح لك الأخطاء خطوة بخطوة.`
                    : `Current accuracy (${accuracyPct}%) — let the AI Tutor walk through your missed concepts.`}
            </div>
            {wrongItems.length > 0 && (
              <button
                type="button"
                onClick={analyzeMistakes}
                className="rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3.5 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                {ar
                  ? `اشرح أخطائي (${wrongItems.length})`
                  : `Analyze Mistakes (${wrongItems.length})`}
              </button>
            )}
          </div>
        )}

        {quiz.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              className={btn}
              disabled={quizBusy || !topic.trim()}
              onClick={() => void generateQuiz(true)}
            >
              <Plus size={16} />
              {x.moreBtn}
            </button>
            {wrongItems.length > 0 && answeredCount < 3 && (
              <button
                type="button"
                onClick={analyzeMistakes}
                className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-bold text-violet-700 dark:text-violet-200 cursor-pointer"
              >
                {ar
                  ? `اشرح أخطائي (${wrongItems.length})`
                  : `Analyze Mistakes (${wrongItems.length})`}
              </button>
            )}
            <button
              type="button"
              disabled={quizBusy}
              onClick={() => {
                setQuiz([]);
                setPicked({});
                setQuizSources([]);
                setQuizLabel('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <RotateCcw size={14} />
              {x.resetQuiz}
            </button>
          </div>
        )}
      </section>
      )}
    </div>
  );
}
