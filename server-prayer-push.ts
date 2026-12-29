import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, Request, Response } from 'express';
import * as webpushNs from 'web-push';

const webpush =
  (webpushNs as unknown as { default?: typeof webpushNs }).default ?? webpushNs;

type PrayerKey = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
const REMINDER_PRAYERS: readonly PrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const PRAYER_NAMES: Record<PrayerKey, { ar: string; en: string }> = {
  Fajr: { ar: 'الفجر', en: 'Fajr' },
  Dhuhr: { ar: 'الظهر', en: 'Dhuhr' },
  Asr: { ar: 'العصر', en: 'Asr' },
  Maghrib: { ar: 'المغرب', en: 'Maghrib' },
  Isha: { ar: 'العشاء', en: 'Isha' },
};

interface StoredPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: {
    p256dh: string;
    auth: string;
  };
}

interface SubscriberPrayerSettings {
  enabled: boolean;
  city: string;
  country: string;
  method: number;
  useCoords: boolean;
  lat: number | null;
  lng: number | null;
  minutesBefore: 0 | 5 | 10 | 15;
  atTimeAlert: boolean;
  strongKnock: boolean;
  enabledPrayers: Record<PrayerKey, boolean>;
  lang: 'ar' | 'en';
}

interface PushRecord {
  id: string;
  subscription: StoredPushSubscription;
  settings: SubscriberPrayerSettings;
  updatedAt: number;
}

interface CachedTimings {
  dateKey: string;
  timezone: string;
  timings: Record<PrayerKey, string>;
  fetchedAt: number;
}

interface AladhanApiResponse {
  data?: {
    timings?: Record<string, string>;
    meta?: { timezone?: string };
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const VAPID_FILE = path.join(DATA_DIR, 'vapid-keys.json');
const SUBS_FILE = path.join(DATA_DIR, 'push-subscriptions.json');
const MAX_SUBSCRIPTIONS = 2000;
const SCHEDULER_INTERVAL_MS = 20_000;
const PUSH_RATE_WINDOW_MS = 60_000;

const ALLOWED_PUSH_HOST_SUFFIXES = [
  '.googleapis.com',
  '.push.services.mozilla.com',
  '.push.apple.com',
  '.notify.windows.com',
  '.push.samsung.com',
  '.webpush.opera.com',
];

const timingsCache = new Map<string, CachedTimings>();
const firedMap = new Map<string, number>(); // key -> timestamp
const knockJobs = new Map<string, NodeJS.Timeout[]>(); // subId -> pending knock timers
const pushRateBuckets = new Map<string, { count: number; resetAt: number }>();
let records: PushRecord[] = [];
let schedulerTimer: NodeJS.Timeout | null = null;
let schedulerRunning = false;
let vapidPublicKey = '';

const MAX_KNOCKS = 5;
const KNOCK_INTERVAL_MS = 45_000;

function cancelKnockJobs(subId: string): void {
  const timers = knockJobs.get(subId);
  if (!timers) return;
  for (const t of timers) {
    clearTimeout(t);
  }
  knockJobs.delete(subId);
}

function scheduleKnockBurst(
  record: PushRecord,
  options: {
    prayerKey: string;
    prayerName: string;
    hhmm: string;
    isAr: boolean;
    totalKnocks: number;
    intervalMs: number;
    isTest?: boolean;
  }
): void {
  cancelKnockJobs(record.id);
  const timers: NodeJS.Timeout[] = [];
  for (let idx = 2; idx <= options.totalKnocks; idx += 1) {
    const delayMs = (idx - 1) * options.intervalMs;
    const timer = setTimeout(() => {
      const currentRecord =
        records.find((r) => r.id === record.id) || (options.isTest ? record : null);
      if (!currentRecord) return;
      const title = options.isTest
        ? options.isAr
          ? `🔔🔔 خبطة تجريبية (${idx}/${options.totalKnocks}) — اصحَ!`
          : `🔔🔔 Test Knock (${idx}/${options.totalKnocks}) — Wake Up!`
        : options.isAr
          ? `🔔🔔 خبطة (${idx}/${options.totalKnocks}) — اصحَ لصلاة ${options.prayerName}!`
          : `🔔🔔 Knock (${idx}/${options.totalKnocks}) — Wake up for ${options.prayerName}!`;
      const body = options.isTest
        ? options.isAr
          ? 'شايف؟ بيفضل يخبط ويرن لحد ما تدوس «صحيت / أوقف الرنّ»!'
          : 'Keeps knocking until you tap "I\'m awake / Stop"!'
        : options.isAr
          ? `لسه مأذّن ${options.prayerName} (${format12h(options.hhmm, 'ar')}) — دوس «صحيت / أوقف الرنّ» عشان يوقف.`
          : `It's ${options.prayerName} (${format12h(options.hhmm, 'en')}) — tap "I'm awake / Stop" to silence.`;
      void sendStrongPush(currentRecord, {
        title,
        body,
        prayerKey: options.prayerKey,
        offsetMinutes: 0,
        knockIndex: idx,
        isTest: options.isTest,
      });
      if (idx === options.totalKnocks) {
        knockJobs.delete(record.id);
      }
    }, delayMs);
    timers.push(timer);
  }
  if (timers.length > 0) {
    knockJobs.set(record.id, timers);
  }
}

function ensureDataDir(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // ignore if filesystem is read-only
  }
}

function initVapid(): boolean {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject =
    process.env.VAPID_SUBJECT?.trim() ||
    (process.env.APP_URL?.trim()?.startsWith('https://')
      ? process.env.APP_URL.trim()
      : 'mailto:support@aster-study.app');

  let publicKey = envPublic || '';
  let privateKey = envPrivate || '';

  if (!publicKey || !privateKey) {
    ensureDataDir();
    try {
      if (fs.existsSync(VAPID_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(VAPID_FILE, 'utf-8')) as {
          publicKey?: string;
          privateKey?: string;
        };
        if (parsed.publicKey && parsed.privateKey) {
          publicKey = parsed.publicKey;
          privateKey = parsed.privateKey;
        }
      }
    } catch {
      // regenerate below
    }
  }

  if (!publicKey || !privateKey) {
    const generated = webpush.generateVAPIDKeys();
    publicKey = generated.publicKey;
    privateKey = generated.privateKey;
    try {
      ensureDataDir();
      fs.writeFileSync(VAPID_FILE, JSON.stringify({ publicKey, privateKey }, null, 2), 'utf-8');
    } catch {
      // keep in memory for this runtime
    }
  }

  try {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidPublicKey = publicKey;
    return true;
  } catch (err) {
    console.warn('Failed to initialize VAPID keys:', err instanceof Error ? err.message : String(err));
    return false;
  }
}

function loadSubscriptions(): void {
  try {
    if (!fs.existsSync(SUBS_FILE)) {
      records = [];
      return;
    }
    const parsed = JSON.parse(fs.readFileSync(SUBS_FILE, 'utf-8')) as unknown;
    if (Array.isArray(parsed)) {
      records = parsed.filter(
        (item): item is PushRecord =>
          Boolean(
            item &&
              typeof item === 'object' &&
              typeof (item as PushRecord).id === 'string' &&
              (item as PushRecord).subscription?.endpoint &&
              (item as PushRecord).subscription?.keys?.p256dh &&
              (item as PushRecord).subscription?.keys?.auth
          )
      );
    }
  } catch {
    records = [];
  }
}

function saveSubscriptions(): void {
  try {
    ensureDataDir();
    const tmp = `${SUBS_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(records, null, 2), 'utf-8');
    fs.renameSync(tmp, SUBS_FILE);
  } catch {
    // ignore write failures in ephemeral environments
  }
}

function hashEndpoint(endpoint: string): string {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 24);
}

function isAllowedPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return false;
  let parsed: URL;
  try {
    parsed = new URL(endpoint);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || /^[0-9.]+$/.test(host) || host.includes(':')) {
    return false;
  }
  return ALLOWED_PUSH_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

function validateSubscription(raw: unknown): StoredPushSubscription | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as {
    endpoint?: unknown;
    expirationTime?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  if (!isAllowedPushEndpoint(candidate.endpoint)) return null;
  const p256dh = typeof candidate.keys?.p256dh === 'string' ? candidate.keys.p256dh.trim() : '';
  const auth = typeof candidate.keys?.auth === 'string' ? candidate.keys.auth.trim() : '';
  if (!p256dh || !auth || p256dh.length > 256 || auth.length > 128) return null;
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(p256dh) || !/^[A-Za-z0-9_-]+={0,2}$/.test(auth)) {
    return null;
  }
  return {
    endpoint: candidate.endpoint,
    expirationTime: typeof candidate.expirationTime === 'number' ? candidate.expirationTime : null,
    keys: { p256dh, auth },
  };
}

function sanitizeSettings(raw: unknown): SubscriberPrayerSettings {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const minutesRaw = Number(src.minutesBefore);
  const minutesBefore: 0 | 5 | 10 | 15 =
    minutesRaw === 0 || minutesRaw === 5 || minutesRaw === 10 || minutesRaw === 15
      ? minutesRaw
      : 5;
  const rawMethod = Number(src.method);
  const method = [2, 3, 4, 5].includes(rawMethod) ? rawMethod : 5;
  const city = typeof src.city === 'string' && src.city.trim() ? src.city.trim().slice(0, 80) : 'Cairo';
  const country = typeof src.country === 'string' && src.country.trim() ? src.country.trim().slice(0, 80) : 'Egypt';
  const lat = typeof src.lat === 'number' && Number.isFinite(src.lat) && Math.abs(src.lat) <= 90 ? src.lat : null;
  const lng = typeof src.lng === 'number' && Number.isFinite(src.lng) && Math.abs(src.lng) <= 180 ? src.lng : null;
  const useCoords = Boolean(src.useCoords && lat !== null && lng !== null);
  const ep = src.enabledPrayers && typeof src.enabledPrayers === 'object'
    ? (src.enabledPrayers as Record<string, unknown>)
    : {};
  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : true,
    city,
    country,
    method,
    useCoords,
    lat,
    lng,
    minutesBefore,
    atTimeAlert: typeof src.atTimeAlert === 'boolean' ? src.atTimeAlert : true,
    strongKnock: typeof src.strongKnock === 'boolean' ? src.strongKnock : true,
    enabledPrayers: {
      Fajr: typeof ep.Fajr === 'boolean' ? ep.Fajr : true,
      Dhuhr: typeof ep.Dhuhr === 'boolean' ? ep.Dhuhr : true,
      Asr: typeof ep.Asr === 'boolean' ? ep.Asr : true,
      Maghrib: typeof ep.Maghrib === 'boolean' ? ep.Maghrib : true,
      Isha: typeof ep.Isha === 'boolean' ? ep.Isha : true,
    },
    lang: src.lang === 'en' ? 'en' : 'ar',
  };
}

function checkPushRateLimit(req: Request, res: Response, bucketName: string, maxReq: number): boolean {
  const ip = req.ip || 'unknown';
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  if (pushRateBuckets.size > 1000) {
    for (const [k, v] of pushRateBuckets.entries()) {
      if (now > v.resetAt) pushRateBuckets.delete(k);
    }
  }
  const bucket = pushRateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    pushRateBuckets.set(key, { count: 1, resetAt: now + PUSH_RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= maxReq) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
    return false;
  }
  bucket.count += 1;
  return true;
}

function getLocalClock(timezone: string, now: Date): { dateKey: string; minutesOfDay: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(now);
    const map: Record<string, string> = {};
    for (const p of parts) {
      map[p.type] = p.value;
    }
    const hourNum = Number(map.hour) === 24 ? 0 : Number(map.hour) || 0;
    const minNum = Number(map.minute) || 0;
    return {
      dateKey: `${map.year}-${map.month}-${map.day}`,
      minutesOfDay: hourNum * 60 + minNum,
    };
  } catch {
    return {
      dateKey: now.toISOString().slice(0, 10),
      minutesOfDay: now.getUTCHours() * 60 + now.getUTCMinutes(),
    };
  }
}

function cleanHHMM(val: unknown): string {
  if (typeof val !== 'string') return '00:00';
  const m = val.trim().match(/^(\d{1,2}):(\d{2})/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '00:00';
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':');
  return (Number(h) || 0) * 60 + (Number(m) || 0);
}

function format12h(hhmm: string, lang: 'ar' | 'en'): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const period = h >= 12 ? (lang === 'ar' ? 'م' : 'PM') : lang === 'ar' ? 'ص' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

function buildLocationCacheKey(settings: SubscriberPrayerSettings, utcDate: string): string {
  if (settings.useCoords && settings.lat !== null && settings.lng !== null) {
    return `${utcDate}_geo_${settings.lat.toFixed(2)}_${settings.lng.toFixed(2)}_m${settings.method}`;
  }
  return `${utcDate}_${settings.city.toLowerCase().replace(/\s+/g, '-')}_${settings.country.toLowerCase().replace(/\s+/g, '-')}_m${settings.method}`;
}

async function fetchTimingsForSubscriber(settings: SubscriberPrayerSettings): Promise<CachedTimings | null> {
  const now = new Date();
  const utcDate = now.toISOString().slice(0, 10);
  const key = buildLocationCacheKey(settings, utcDate);
  const existing = timingsCache.get(key);
  if (existing && Date.now() - existing.fetchedAt < 6 * 60 * 60 * 1000) {
    return existing;
  }

  let url: string;
  if (settings.useCoords && settings.lat !== null && settings.lng !== null) {
    const ts = Math.floor(now.getTime() / 1000);
    url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${encodeURIComponent(String(settings.lat))}&longitude=${encodeURIComponent(String(settings.lng))}&method=${encodeURIComponent(String(settings.method))}`;
  } else {
    url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(settings.city)}&country=${encodeURIComponent(settings.country)}&method=${encodeURIComponent(String(settings.method))}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) return existing || null;
    const json = (await res.json()) as AladhanApiResponse;
    const raw = json?.data?.timings;
    if (!raw?.Fajr || !raw?.Dhuhr || !raw?.Asr || !raw?.Maghrib || !raw?.Isha) {
      return existing || null;
    }
    const timezone = json?.data?.meta?.timezone || 'Africa/Cairo';
    const localClock = getLocalClock(timezone, now);
    const cached: CachedTimings = {
      dateKey: localClock.dateKey,
      timezone,
      timings: {
        Fajr: cleanHHMM(raw.Fajr),
        Dhuhr: cleanHHMM(raw.Dhuhr),
        Asr: cleanHHMM(raw.Asr),
        Maghrib: cleanHHMM(raw.Maghrib),
        Isha: cleanHHMM(raw.Isha),
      },
      fetchedAt: Date.now(),
    };
    timingsCache.set(key, cached);
    return cached;
  } catch {
    return existing || null;
  }
}

async function sendStrongPush(
  record: PushRecord,
  payload: {
    title: string;
    body: string;
    prayerKey: string;
    offsetMinutes: number;
    knockIndex?: number;
    isTest?: boolean;
  }
): Promise<'ok' | 'expired' | 'failed'> {
  try {
    await webpush.sendNotification(
      record.subscription,
      JSON.stringify({
        type: 'ASTER_PRAYER_PUSH',
        title: payload.title,
        body: payload.body,
        prayerKey: payload.prayerKey,
        offsetMinutes: payload.offsetMinutes,
        knockIndex: payload.knockIndex ?? 1,
        isTest: Boolean(payload.isTest),
        ts: Date.now(),
      }),
      {
        TTL: 600,
        urgency: 'high',
      }
    );
    return 'ok';
  } catch (err: unknown) {
    const statusCode =
      err && typeof err === 'object' && 'statusCode' in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : 0;
    if (statusCode === 404 || statusCode === 410) {
      return 'expired';
    }
    return 'failed';
  }
}

function cleanupOldFired(): void {
  const cutoff = Date.now() - 36 * 60 * 60 * 1000;
  for (const [k, ts] of firedMap.entries()) {
    if (ts < cutoff) firedMap.delete(k);
  }
}

async function runSchedulerTick(): Promise<void> {
  if (schedulerRunning || records.length === 0) return;
  schedulerRunning = true;
  try {
    cleanupOldFired();
    const now = new Date();
    const expiredIds = new Set<string>();

    for (const record of records) {
      const s = record.settings;
      if (!s.enabled) continue;

      const data = await fetchTimingsForSubscriber(s);
      if (!data) continue;

      const clock = getLocalClock(data.timezone, now);
      const isAr = s.lang !== 'en';

      for (const prayerKey of REMINDER_PRAYERS) {
        if (!s.enabledPrayers[prayerKey]) continue;
        const hhmm = data.timings[prayerKey];
        const prayerMin = toMinutes(hhmm);
        const prayerName = isAr ? PRAYER_NAMES[prayerKey].ar : PRAYER_NAMES[prayerKey].en;

        // Pre-prayer alert
        if (s.minutesBefore > 0) {
          const preTargetMin = prayerMin - s.minutesBefore;
          if (clock.minutesOfDay === preTargetMin) {
            const fireKey = `${record.id}_${clock.dateKey}_${prayerKey}_${s.minutesBefore}`;
            if (!firedMap.has(fireKey)) {
              firedMap.set(fireKey, Date.now());
              const status = await sendStrongPush(record, {
                title: isAr ? `⏰ اقتربت صلاة ${prayerName}` : `⏰ ${prayerName} Prayer Soon`,
                body: isAr
                  ? `باقي ${s.minutesBefore} دقائق على صلاة ${prayerName} (${format12h(hhmm, 'ar')}). استعد للصلاة!`
                  : `${s.minutesBefore} minutes until ${prayerName} (${format12h(hhmm, 'en')}). Get ready for prayer!`,
                prayerKey,
                offsetMinutes: s.minutesBefore,
              });
              if (status === 'expired') expiredIds.add(record.id);
            }
          }
        }

        // Exact Adhan time alert (with escalating multi-knock burst when strongKnock is on!)
        if (s.atTimeAlert && clock.minutesOfDay === prayerMin) {
          const fireKey = `${record.id}_${clock.dateKey}_${prayerKey}_0`;
          if (!firedMap.has(fireKey)) {
            firedMap.set(fireKey, Date.now());
            const status = await sendStrongPush(record, {
              title: isAr
                ? s.strongKnock
                  ? `🔔🔔 اصحَ! حان وقت صلاة ${prayerName}`
                  : `🕌 حان الآن وقت صلاة ${prayerName}`
                : s.strongKnock
                  ? `🔔🔔 Wake Up! Time for ${prayerName}`
                  : `🕌 Time for ${prayerName} Prayer`,
              body: isAr
                ? `موعد أذان ${prayerName} (${format12h(hhmm, 'ar')}). قم للصلاة الآن!${s.strongKnock ? ' (هيفضل يخبط كل 45 ثانية لحد ما تدوس صحيت)' : ''}`
                : `It is now ${prayerName} (${format12h(hhmm, 'en')}).${s.strongKnock ? ' (Repeats every 45s until you tap stop)' : ''}`,
              prayerKey,
              offsetMinutes: 0,
              knockIndex: 1,
            });
            if (status === 'expired') {
              expiredIds.add(record.id);
            } else if (s.strongKnock) {
              scheduleKnockBurst(record, {
                prayerKey,
                prayerName,
                hhmm,
                isAr,
                totalKnocks: MAX_KNOCKS,
                intervalMs: KNOCK_INTERVAL_MS,
              });
            }
          }
        }
      }
    }

    if (expiredIds.size > 0) {
      records = records.filter((r) => !expiredIds.has(r.id));
      saveSubscriptions();
    }
  } finally {
    schedulerRunning = false;
  }
}

export function registerPrayerPushRoutes(app: Express): void {
  const ready = initVapid();
  if (!ready) {
    console.warn('Prayer Web Push disabled because VAPID initialization failed.');
    return;
  }

  loadSubscriptions();

  app.get('/api/prayer-push/vapid-key', (_req, res) => {
    res.json({ publicKey: vapidPublicKey });
  });

  app.post('/api/prayer-push/subscribe', (req, res) => {
    if (!checkPushRateLimit(req, res, 'subscribe', 20)) return;
    const subscription = validateSubscription(req.body?.subscription);
    if (!subscription) {
      res.status(400).json({ error: 'Invalid push subscription endpoint or keys.' });
      return;
    }
    const settings = sanitizeSettings(req.body?.settings);
    const id = hashEndpoint(subscription.endpoint);
    const existingIdx = records.findIndex((r) => r.id === id);

    const record: PushRecord = {
      id,
      subscription,
      settings,
      updatedAt: Date.now(),
    };

    if (existingIdx >= 0) {
      records[existingIdx] = record;
    } else {
      if (records.length >= MAX_SUBSCRIPTIONS) {
        records.sort((a, b) => a.updatedAt - b.updatedAt);
        records.shift();
      }
      records.push(record);
    }

    saveSubscriptions();
    // Warm up timings cache asynchronously
    void fetchTimingsForSubscriber(settings);
    res.json({ ok: true, id });
  });

  app.post('/api/prayer-push/unsubscribe', (req, res) => {
    if (!checkPushRateLimit(req, res, 'unsubscribe', 20)) return;
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== 'string' || !endpoint) {
      res.status(400).json({ error: 'Missing endpoint.' });
      return;
    }
    const id = hashEndpoint(endpoint);
    cancelKnockJobs(id);
    const before = records.length;
    records = records.filter((r) => r.id !== id);
    if (records.length !== before) {
      saveSubscriptions();
    }
    res.json({ ok: true });
  });

  app.post('/api/prayer-push/ack', (req, res) => {
    if (!checkPushRateLimit(req, res, 'ack', 40)) return;
    const endpoint = req.body?.endpoint;
    if (typeof endpoint !== 'string' || !endpoint) {
      res.status(400).json({ error: 'Missing endpoint.' });
      return;
    }
    const id = hashEndpoint(endpoint);
    cancelKnockJobs(id);
    res.json({ ok: true });
  });

  app.post('/api/prayer-push/test', async (req, res) => {
    if (!checkPushRateLimit(req, res, 'test', 6)) return;
    const subscription = validateSubscription(req.body?.subscription);
    if (!subscription) {
      res.status(400).json({ error: 'Invalid push subscription.' });
      return;
    }
    const isAr = req.body?.lang !== 'en';
    const knockBurst = Boolean(req.body?.knockBurst);
    const id = hashEndpoint(subscription.endpoint);
    const tempRecord: PushRecord = {
      id,
      subscription,
      settings: sanitizeSettings(req.body?.settings),
      updatedAt: Date.now(),
    };
    const status = await sendStrongPush(tempRecord, {
      title: isAr
        ? knockBurst
          ? '🔔🔔 خبطة تجريبية (1/2) — اصحَ للصلاة!'
          : '🕌 تجربة التنبيه القوي للصلاة — أستر'
        : knockBurst
          ? '🔔🔔 Test Knock (1/2) — Wake Up!'
          : '🕌 Strong Prayer Alert Test — Aster',
      body: isAr
        ? knockBurst
          ? 'الخبطة التانية جاية بعد 6 ثواني! دوس «صحيت / أوقف الرنّ» عشان توقفها فورًا.'
          : 'تمام! التنبيه شغال حتى لو قفلت الموقع تمامًا. هتوصلك إشعارات الصلاة في وقتها.'
        : knockBurst
          ? 'Knock #2 arrives in 6 seconds! Tap "I\'m awake / Stop" to cancel it immediately.'
          : 'All set! Strong alerts will arrive even when Aster is completely closed.',
      prayerKey: 'Test',
      offsetMinutes: 0,
      knockIndex: 1,
      isTest: true,
    });
    if (status === 'ok') {
      if (knockBurst) {
        scheduleKnockBurst(tempRecord, {
          prayerKey: 'Test',
          prayerName: isAr ? 'تجربة' : 'Test',
          hhmm: '00:00',
          isAr,
          totalKnocks: 2,
          intervalMs: 6_000,
          isTest: true,
        });
      }
      res.json({ ok: true });
    } else if (status === 'expired') {
      res.status(410).json({ error: 'Subscription expired. Please re-enable alerts.' });
    } else {
      res.status(502).json({ error: 'Could not deliver test notification.' });
    }
  });

  if (!schedulerTimer) {
    schedulerTimer = setInterval(() => {
      void runSchedulerTick();
    }, SCHEDULER_INTERVAL_MS);
  }
}
