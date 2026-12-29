export type PrayerKey = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const REMINDER_PRAYERS: readonly PrayerKey[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const ALL_DISPLAY_PRAYERS: readonly PrayerKey[] = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const PRAYER_LABELS: Record<PrayerKey, { ar: string; en: string }> = {
  Fajr: { ar: 'الفجر', en: 'Fajr' },
  Sunrise: { ar: 'الشروق', en: 'Sunrise' },
  Dhuhr: { ar: 'الظهر', en: 'Dhuhr' },
  Asr: { ar: 'العصر', en: 'Asr' },
  Maghrib: { ar: 'المغرب', en: 'Maghrib' },
  Isha: { ar: 'العشاء', en: 'Isha' },
};

export interface CityPreset {
  id: string;
  city: string;
  country: string;
  labelAr: string;
  labelEn: string;
  defaultMethod: number;
}

export const CITY_PRESETS: readonly CityPreset[] = [
  { id: 'cairo', city: 'Cairo', country: 'Egypt', labelAr: 'القاهرة، مصر', labelEn: 'Cairo, Egypt', defaultMethod: 5 },
  { id: 'alexandria', city: 'Alexandria', country: 'Egypt', labelAr: 'الإسكندرية، مصر', labelEn: 'Alexandria, Egypt', defaultMethod: 5 },
  { id: 'giza', city: 'Giza', country: 'Egypt', labelAr: 'الجيزة، مصر', labelEn: 'Giza, Egypt', defaultMethod: 5 },
  { id: 'mansoura', city: 'Mansoura', country: 'Egypt', labelAr: 'المنصورة، مصر', labelEn: 'Mansoura, Egypt', defaultMethod: 5 },
  { id: 'tanta', city: 'Tanta', country: 'Egypt', labelAr: 'طنطا، مصر', labelEn: 'Tanta, Egypt', defaultMethod: 5 },
  { id: 'aswan', city: 'Aswan', country: 'Egypt', labelAr: 'أسوان، مصر', labelEn: 'Aswan, Egypt', defaultMethod: 5 },
  { id: 'riyadh', city: 'Riyadh', country: 'Saudi Arabia', labelAr: 'الرياض، السعودية', labelEn: 'Riyadh, Saudi Arabia', defaultMethod: 4 },
  { id: 'jeddah', city: 'Jeddah', country: 'Saudi Arabia', labelAr: 'جدة، السعودية', labelEn: 'Jeddah, Saudi Arabia', defaultMethod: 4 },
  { id: 'makkah', city: 'Makkah', country: 'Saudi Arabia', labelAr: 'مكة المكرمة', labelEn: 'Makkah, Saudi Arabia', defaultMethod: 4 },
  { id: 'dubai', city: 'Dubai', country: 'United Arab Emirates', labelAr: 'دبي، الإمارات', labelEn: 'Dubai, UAE', defaultMethod: 4 },
  { id: 'amman', city: 'Amman', country: 'Jordan', labelAr: 'عمّان، الأردن', labelEn: 'Amman, Jordan', defaultMethod: 3 },
  { id: 'casablanca', city: 'Casablanca', country: 'Morocco', labelAr: 'الدار البيضاء، المغرب', labelEn: 'Casablanca, Morocco', defaultMethod: 3 },
];

export const CALCULATION_METHODS: readonly { id: number; labelAr: string; labelEn: string }[] = [
  { id: 5, labelAr: 'الهيئة المصرية العامة للمساحة', labelEn: 'Egyptian General Authority of Survey' },
  { id: 4, labelAr: 'جامعة أم القرى (مكة)', labelEn: 'Umm al-Qura University, Makkah' },
  { id: 3, labelAr: 'رابطة العالم الإسلامي', labelEn: 'Muslim World League (MWL)' },
  { id: 2, labelAr: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', labelEn: 'ISNA (North America)' },
];

export type MinutesBeforeOption = 0 | 5 | 10 | 15;

export interface PrayerSettings {
  enabled: boolean;
  city: string;
  country: string;
  method: number;
  useCoords: boolean;
  lat: number | null;
  lng: number | null;
  minutesBefore: MinutesBeforeOption;
  atTimeAlert: boolean;
  soundEnabled: boolean;
  strongKnock: boolean;
  enabledPrayers: Record<PrayerKey, boolean>;
}

export interface PrayerTimingsData {
  dateKey: string; // YYYY-MM-DD local
  readableDate: string;
  hijriDate: string;
  timezone: string;
  sourceLabel: string;
  timings: Record<PrayerKey, string>; // "HH:MM" 24h
  fetchedAt: number;
}

export interface NextPrayerInfo {
  key: PrayerKey;
  nameAr: string;
  nameEn: string;
  time24: string;
  targetDate: Date;
  remainingMs: number;
  hhmmss: string;
  isTomorrow: boolean;
}

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  enabled: true,
  city: 'Cairo',
  country: 'Egypt',
  method: 5,
  useCoords: false,
  lat: null,
  lng: null,
  minutesBefore: 5,
  atTimeAlert: true,
  soundEnabled: true,
  strongKnock: true,
  enabledPrayers: {
    Fajr: true,
    Sunrise: false,
    Dhuhr: true,
    Asr: true,
    Maghrib: true,
    Isha: true,
  },
};

const SETTINGS_PREFIX = 'aster_prayer_settings_v1_';
const CACHE_PREFIX = 'aster_prayer_cache_v1_';
const FIRED_KEY = 'aster_prayer_fired_v1';
const SETTINGS_CHANGED_EVENT = 'aster-prayer-settings-changed';

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadPrayerSettings(uid?: string | null): PrayerSettings {
  try {
    const key = `${SETTINGS_PREFIX}${uid || 'guest'}`;
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_PRAYER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PrayerSettings>;
    const validBefore = parsed.minutesBefore === 0 || parsed.minutesBefore === 5 || parsed.minutesBefore === 10 || parsed.minutesBefore === 15
      ? parsed.minutesBefore
      : DEFAULT_PRAYER_SETTINGS.minutesBefore;
    return {
      ...DEFAULT_PRAYER_SETTINGS,
      ...parsed,
      city: typeof parsed.city === 'string' && parsed.city.trim() ? parsed.city.trim() : DEFAULT_PRAYER_SETTINGS.city,
      country: typeof parsed.country === 'string' && parsed.country.trim() ? parsed.country.trim() : DEFAULT_PRAYER_SETTINGS.country,
      method: typeof parsed.method === 'number' && Number.isFinite(parsed.method) ? parsed.method : DEFAULT_PRAYER_SETTINGS.method,
      useCoords: Boolean(parsed.useCoords && typeof parsed.lat === 'number' && typeof parsed.lng === 'number'),
      lat: typeof parsed.lat === 'number' && Number.isFinite(parsed.lat) ? parsed.lat : null,
      lng: typeof parsed.lng === 'number' && Number.isFinite(parsed.lng) ? parsed.lng : null,
      minutesBefore: validBefore,
      atTimeAlert: typeof parsed.atTimeAlert === 'boolean' ? parsed.atTimeAlert : true,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      strongKnock: typeof parsed.strongKnock === 'boolean' ? parsed.strongKnock : true,
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      enabledPrayers: {
        ...DEFAULT_PRAYER_SETTINGS.enabledPrayers,
        ...(parsed.enabledPrayers && typeof parsed.enabledPrayers === 'object' ? parsed.enabledPrayers : {}),
        Sunrise: false,
      },
    };
  } catch {
    return DEFAULT_PRAYER_SETTINGS;
  }
}

export function savePrayerSettings(uid: string | null | undefined, settings: PrayerSettings): void {
  try {
    const key = `${SETTINGS_PREFIX}${uid || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent(SETTINGS_CHANGED_EVENT, { detail: settings }));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribePrayerSettings(callback: (settings: PrayerSettings) => void): () => void {
  const handler = (event: Event) => {
    const custom = event as CustomEvent<PrayerSettings>;
    if (custom.detail) callback(custom.detail);
  };
  window.addEventListener(SETTINGS_CHANGED_EVENT, handler);
  return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, handler);
}

function buildCacheKey(settings: PrayerSettings, dateKey: string): string {
  if (settings.useCoords && settings.lat !== null && settings.lng !== null) {
    return `${CACHE_PREFIX}${dateKey}_geo_${settings.lat.toFixed(2)}_${settings.lng.toFixed(2)}_m${settings.method}`;
  }
  const citySlug = settings.city.trim().toLowerCase().replace(/\s+/g, '-');
  const countrySlug = settings.country.trim().toLowerCase().replace(/\s+/g, '-');
  return `${CACHE_PREFIX}${dateKey}_${citySlug}_${countrySlug}_m${settings.method}`;
}

export function getCachedPrayerTimes(settings: PrayerSettings, dateKey = getLocalDateKey()): PrayerTimingsData | null {
  try {
    const raw = localStorage.getItem(buildCacheKey(settings, dateKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PrayerTimingsData;
    if (parsed && parsed.dateKey === dateKey && parsed.timings?.Fajr && parsed.timings?.Isha) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function cleanTimingValue(value: unknown): string {
  if (typeof value !== 'string') return '00:00';
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '00:00';
  return `${match[1].padStart(2, '0')}:${match[2]}`;
}

interface AladhanResponse {
  code?: number;
  data?: {
    timings?: Record<string, string>;
    date?: {
      readable?: string;
      hijri?: {
        day?: string;
        year?: string;
        month?: { ar?: string; en?: string };
      };
    };
    meta?: {
      timezone?: string;
    };
  };
}

export async function fetchTodayPrayerTimes(
  settings: PrayerSettings,
  options?: { forceRefresh?: boolean; signal?: AbortSignal }
): Promise<PrayerTimingsData> {
  const now = new Date();
  const dateKey = getLocalDateKey(now);

  if (!options?.forceRefresh) {
    const cached = getCachedPrayerTimes(settings, dateKey);
    if (cached) return cached;
  }

  let url: string;
  let sourceLabel: string;
  if (settings.useCoords && settings.lat !== null && settings.lng !== null) {
    const ts = Math.floor(now.getTime() / 1000);
    url = `https://api.aladhan.com/v1/timings/${ts}?latitude=${encodeURIComponent(String(settings.lat))}&longitude=${encodeURIComponent(String(settings.lng))}&method=${encodeURIComponent(String(settings.method))}`;
    sourceLabel = `${settings.lat.toFixed(2)}, ${settings.lng.toFixed(2)}`;
  } else {
    const city = encodeURIComponent(settings.city.trim() || 'Cairo');
    const country = encodeURIComponent(settings.country.trim() || 'Egypt');
    url = `https://api.aladhan.com/v1/timingsByCity?city=${city}&country=${country}&method=${encodeURIComponent(String(settings.method))}`;
    sourceLabel = `${settings.city.trim()}, ${settings.country.trim()}`;
  }

  const res = await fetch(url, { signal: options?.signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const json = (await res.json()) as AladhanResponse;
  const rawTimings = json?.data?.timings;
  if (!rawTimings || !rawTimings.Fajr || !rawTimings.Dhuhr || !rawTimings.Asr || !rawTimings.Maghrib || !rawTimings.Isha) {
    throw new Error('INVALID_TIMINGS');
  }

  const hijri = json.data?.date?.hijri;
  const hijriMonth = hijri?.month?.ar || hijri?.month?.en || '';
  const hijriDate = hijri?.day && hijri?.year ? `${hijri.day} ${hijriMonth} ${hijri.year}`.trim() : '';

  const payload: PrayerTimingsData = {
    dateKey,
    readableDate: json.data?.date?.readable || dateKey,
    hijriDate,
    timezone: json.data?.meta?.timezone || '',
    sourceLabel,
    timings: {
      Fajr: cleanTimingValue(rawTimings.Fajr),
      Sunrise: cleanTimingValue(rawTimings.Sunrise),
      Dhuhr: cleanTimingValue(rawTimings.Dhuhr),
      Asr: cleanTimingValue(rawTimings.Asr),
      Maghrib: cleanTimingValue(rawTimings.Maghrib),
      Isha: cleanTimingValue(rawTimings.Isha),
    },
    fetchedAt: Date.now(),
  };

  try {
    localStorage.setItem(buildCacheKey(settings, dateKey), JSON.stringify(payload));
  } catch {
    // ignore cache quota errors
  }
  return payload;
}

export function getPrayerDateToday(time24: string, baseDate = new Date()): Date {
  const [hStr, mStr] = time24.split(':');
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), Number(hStr) || 0, Number(mStr) || 0, 0, 0);
  return d;
}

export function formatRemainingHHMMSS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatRemainingCompact(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getNextPrayer(timings: Record<PrayerKey, string>, now = new Date()): NextPrayerInfo {
  for (const key of REMINDER_PRAYERS) {
    const target = getPrayerDateToday(timings[key], now);
    if (target.getTime() > now.getTime()) {
      const remainingMs = target.getTime() - now.getTime();
      return {
        key,
        nameAr: PRAYER_LABELS[key].ar,
        nameEn: PRAYER_LABELS[key].en,
        time24: timings[key],
        targetDate: target,
        remainingMs,
        hhmmss: formatRemainingHHMMSS(remainingMs),
        isTomorrow: false,
      };
    }
  }
  const fajrTomorrow = getPrayerDateToday(timings.Fajr, now);
  fajrTomorrow.setDate(fajrTomorrow.getDate() + 1);
  const remainingMs = fajrTomorrow.getTime() - now.getTime();
  return {
    key: 'Fajr',
    nameAr: PRAYER_LABELS.Fajr.ar,
    nameEn: PRAYER_LABELS.Fajr.en,
    time24: timings.Fajr,
    targetDate: fajrTomorrow,
    remainingMs,
    hhmmss: formatRemainingHHMMSS(remainingMs),
    isTomorrow: true,
  };
}

export function formatTime12h(time24: string, lang: 'ar' | 'en'): string {
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time24;
  const period = h >= 12 ? (lang === 'ar' ? 'م' : 'PM') : (lang === 'ar' ? 'ص' : 'AM');
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`;
}

export function wasPrayerAlertFired(dateKey: string, prayer: PrayerKey, offsetMinutes: number): boolean {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    const id = `${dateKey}_${prayer}_${offsetMinutes}`;
    return Array.isArray(list) && list.includes(id);
  } catch {
    return false;
  }
}

export function markPrayerAlertFired(dateKey: string, prayer: PrayerKey, offsetMinutes: number): void {
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    const safeList = Array.isArray(list) ? list.filter((item) => item.startsWith(dateKey)) : [];
    const id = `${dateKey}_${prayer}_${offsetMinutes}`;
    if (!safeList.includes(id)) {
      safeList.push(id);
    }
    localStorage.setItem(FIRED_KEY, JSON.stringify(safeList));
  } catch {
    // ignore storage errors
  }
}

let sharedAudioCtx: AudioContext | null = null;

export function playGentlePrayerChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    const ctx = sharedAudioCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime;
    // Calm soft 3-note chime (Hijaz-inspired gentle intervals)
    const notes = [392.0, 440.0, 523.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.28);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.28);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.28 + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.28 + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.28);
      osc.stop(now + idx * 0.28 + 0.95);
    });
  } catch {
    // audio unavailable or blocked until user gesture
  }
}

let strongAlarmInterval: number | null = null;
let strongAlarmStopTimer: number | null = null;
let alarmCycleCount = 0;

function ensureAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function unlockPrayerAudio(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  try {
    // Tiny silent tick unlocks audio output on mobile Safari/Chrome after user gesture
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.01);
  } catch {
    // ignore
  }
}

export function stopStrongPrayerAlarm(): void {
  if (strongAlarmInterval !== null) {
    window.clearInterval(strongAlarmInterval);
    strongAlarmInterval = null;
  }
  if (strongAlarmStopTimer !== null) {
    window.clearTimeout(strongAlarmStopTimer);
    strongAlarmStopTimer = null;
  }
  alarmCycleCount = 0;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(0);
    }
  } catch {
    // ignore
  }
}

function playStrongAlarmBurst(): void {
  const ctx = ensureAudioContext();
  const escalation = Math.min(4, Math.floor(alarmCycleCount / 3));
  const pitchBoost = 1 + escalation * 0.08;
  alarmCycleCount += 1;

  if (ctx) {
    try {
      const now = ctx.currentTime;
      // Compressor + full-blast master bus for maximum clean loudness
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, now);
      compressor.knee.setValueAtTime(12, now);
      compressor.ratio.setValueAtTime(12, now);
      compressor.attack.setValueAtTime(0.002, now);
      compressor.release.setValueAtTime(0.12, now);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.0, now);
      compressor.connect(master);
      master.connect(ctx.destination);

      // Layer 1: Classic loud twin-bell metallic alarm strikes (rapid hammering pulses)
      const bellFreqs = [880 * pitchBoost, 1174.66 * pitchBoost];
      for (let hit = 0; hit < 6; hit += 1) {
        const startAt = now + hit * 0.13;
        const oscA = ctx.createOscillator();
        const oscB = ctx.createOscillator();
        const bellGain = ctx.createGain();
        oscA.type = 'sawtooth';
        oscB.type = 'square';
        oscA.frequency.setValueAtTime(bellFreqs[hit % 2], startAt);
        oscB.frequency.setValueAtTime(bellFreqs[(hit + 1) % 2] * 1.5, startAt);
        bellGain.gain.setValueAtTime(0.001, startAt);
        bellGain.gain.linearRampToValueAtTime(0.55, startAt + 0.012);
        bellGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.115);
        oscA.connect(bellGain);
        oscB.connect(bellGain);
        bellGain.connect(compressor);
        oscA.start(startAt);
        oscB.start(startAt);
        oscA.stop(startAt + 0.125);
        oscB.stop(startAt + 0.125);
      }

      // Layer 2: Heavy rhythmic door-knock / bass thump hits ("يخبط يخبط جامد")
      const knockTimes = [0.0, 0.24, 0.84, 1.06, 1.24];
      for (const offset of knockTimes) {
        const startAt = now + offset;
        const knockOsc = ctx.createOscillator();
        const knockGain = ctx.createGain();
        knockOsc.type = 'triangle';
        knockOsc.frequency.setValueAtTime(165, startAt);
        knockOsc.frequency.exponentialRampToValueAtTime(46, startAt + 0.11);
        knockGain.gain.setValueAtTime(0.001, startAt);
        knockGain.gain.linearRampToValueAtTime(0.95, startAt + 0.008);
        knockGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.16);
        knockOsc.connect(knockGain);
        knockGain.connect(compressor);
        knockOsc.start(startAt);
        knockOsc.stop(startAt + 0.17);
      }

      // Layer 3: Sharp urgent siren sweep near end of each burst
      const sweepStart = now + 0.86;
      const sweepOsc = ctx.createOscillator();
      const sweepGain = ctx.createGain();
      sweepOsc.type = 'square';
      sweepOsc.frequency.setValueAtTime(620 * pitchBoost, sweepStart);
      sweepOsc.frequency.exponentialRampToValueAtTime(1320 * pitchBoost, sweepStart + 0.42);
      sweepGain.gain.setValueAtTime(0.001, sweepStart);
      sweepGain.gain.linearRampToValueAtTime(0.32, sweepStart + 0.03);
      sweepGain.gain.exponentialRampToValueAtTime(0.001, sweepStart + 0.5);
      sweepOsc.connect(sweepGain);
      sweepGain.connect(compressor);
      sweepOsc.start(sweepStart);
      sweepOsc.stop(sweepStart + 0.52);
    } catch {
      // audio unavailable or blocked until user gesture
    }
  }

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([850, 110, 850, 110, 1100, 130, 600, 90, 600]);
    }
  } catch {
    // ignore
  }
}

export function playStrongPrayerAlarm(durationMs = 600_000): void {
  stopStrongPrayerAlarm();
  alarmCycleCount = 0;
  playStrongAlarmBurst();
  strongAlarmInterval = window.setInterval(() => {
    playStrongAlarmBurst();
  }, 1550);
  strongAlarmStopTimer = window.setTimeout(() => {
    stopStrongPrayerAlarm();
  }, durationMs);
}
