import { useEffect, useRef, useState } from 'react';
import { BellOff, BellRing, Check, Clock3, RotateCcw, VolumeX } from 'lucide-react';
import { Lang } from '../types';
import { ackPrayerPush, showStrongLocalSwNotification, syncPrayerPushSettings } from '../utils/prayerPush';
import {
  fetchTodayPrayerTimes,
  formatRemainingCompact,
  formatTime12h,
  getCachedPrayerTimes,
  getLocalDateKey,
  getNextPrayer,
  getPrayerDateToday,
  loadPrayerSettings,
  markPrayerAlertFired,
  playStrongPrayerAlarm,
  PRAYER_LABELS,
  PrayerSettings,
  PrayerTimingsData,
  REMINDER_PRAYERS,
  stopStrongPrayerAlarm,
  subscribePrayerSettings,
  unlockPrayerAudio,
  wasPrayerAlertFired,
} from '../utils/prayerTimes';

interface ActivePrayerAlert {
  title: string;
  body: string;
  prayerKey: string;
  offsetMinutes: number;
  startedAt: number;
}

interface PrayerTopBarButtonProps {
  lang: Lang;
  uid?: string | null;
  onOpenModal: () => void;
  onTriggerAlert: (message: string) => void;
}

export function PrayerTopBarButton({
  lang,
  uid,
  onOpenModal,
  onTriggerAlert,
}: PrayerTopBarButtonProps) {
  const ar = lang === 'ar';
  const [settings, setSettings] = useState<PrayerSettings>(() => loadPrayerSettings(uid));
  const [timingsData, setTimingsData] = useState<PrayerTimingsData | null>(() =>
    getCachedPrayerTimes(loadPrayerSettings(uid))
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeAlert, setActiveAlert] = useState<ActivePrayerAlert | null>(null);
  const [ringSeconds, setRingSeconds] = useState(0);

  const onTriggerAlertRef = useRef(onTriggerAlert);
  const settingsRef = useRef(settings);
  const timingsRef = useRef(timingsData);
  const langRef = useRef(lang);
  const snoozeTimerRef = useRef<number | null>(null);
  const originalTitleRef = useRef<string | null>(null);

  useEffect(() => {
    onTriggerAlertRef.current = onTriggerAlert;
  }, [onTriggerAlert]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    timingsRef.current = timingsData;
  }, [timingsData]);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  // Unlock Web Audio on first user interaction so future prayer alarms ring at full blast
  useEffect(() => {
    const unlockOnce = () => {
      unlockPrayerAudio();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  // Reload settings when signed-in user changes
  useEffect(() => {
    setSettings(loadPrayerSettings(uid));
  }, [uid]);

  // Sync instantly when modal updates settings (and push updated settings to server if subscribed)
  useEffect(() => {
    return subscribePrayerSettings((next) => {
      setSettings(next);
      void syncPrayerPushSettings(next, langRef.current);
    });
  }, []);

  // Keep language synced to server push subscription
  useEffect(() => {
    void syncPrayerPushSettings(settingsRef.current, lang);
  }, [lang]);

  // Flash browser tab title + count elapsed ringing seconds while alarm overlay is active
  useEffect(() => {
    if (!activeAlert) {
      if (originalTitleRef.current !== null) {
        document.title = originalTitleRef.current;
        originalTitleRef.current = null;
      }
      setRingSeconds(0);
      return;
    }

    if (originalTitleRef.current === null) {
      originalTitleRef.current = document.title;
    }
    let flip = false;
    const flashId = window.setInterval(() => {
      flip = !flip;
      document.title = flip
        ? activeAlert.title
        : originalTitleRef.current || 'Aster';
      setRingSeconds(Math.max(0, Math.floor((Date.now() - activeAlert.startedAt) / 1000)));
    }, 650);

    return () => {
      window.clearInterval(flashId);
      if (originalTitleRef.current !== null) {
        document.title = originalTitleRef.current;
        originalTitleRef.current = null;
      }
    };
  }, [activeAlert]);

  // Fetch today's real prayer timings whenever location/method changes
  useEffect(() => {
    const cached = getCachedPrayerTimes(settings);
    if (cached) {
      setTimingsData(cached);
    }
    const controller = new AbortController();
    fetchTodayPrayerTimes(settings, { signal: controller.signal })
      .then((data) => {
        setTimingsData(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [settings.city, settings.country, settings.method, settings.useCoords, settings.lat, settings.lng]);

  // Trigger continuous full-blast wake-up alarm + Service Worker notification + flashing overlay
  const fireStrongAlert = (
    alert: Omit<ActivePrayerAlert, 'startedAt'>,
    soundEnabled: boolean,
    isAdhanTime: boolean
  ) => {
    setActiveAlert({ ...alert, startedAt: Date.now() });
    if (soundEnabled) {
      // Full Adhan runs continuously until manually stopped (10-min safety cap); pre-alert runs 35s
      playStrongPrayerAlarm(isAdhanTime ? 600_000 : 35_000);
    }
    onTriggerAlertRef.current(alert.body);
    void showStrongLocalSwNotification({ ...alert, knockIndex: 1 });
  };

  // Lightweight 1-second local tick strictly inside this small component + alert check
  useEffect(() => {
    const checkAlertsAndDay = () => {
      const now = new Date();
      setNowMs(now.getTime());

      const currentSettings = settingsRef.current;
      const currentData = timingsRef.current;
      const todayKey = getLocalDateKey(now);

      if (currentData && currentData.dateKey !== todayKey) {
        fetchTodayPrayerTimes(currentSettings, { forceRefresh: true })
          .then((fresh) => setTimingsData(fresh))
          .catch(() => {});
        return;
      }

      if (!currentSettings.enabled || !currentData) return;
      const isAr = langRef.current === 'ar';

      for (const prayerKey of REMINDER_PRAYERS) {
        if (!currentSettings.enabledPrayers[prayerKey]) continue;
        const prayerTimeStr = currentData.timings[prayerKey];
        const prayerDate = getPrayerDateToday(prayerTimeStr, now);
        const diffMs = prayerDate.getTime() - now.getTime();
        const prayerLabel = isAr ? PRAYER_LABELS[prayerKey].ar : PRAYER_LABELS[prayerKey].en;

        // Pre-prayer alert
        if (currentSettings.minutesBefore > 0) {
          const offsetMs = currentSettings.minutesBefore * 60_000;
          const deltaFromAlert = offsetMs - diffMs;
          if (deltaFromAlert >= 0 && deltaFromAlert < 60_000) {
            if (!wasPrayerAlertFired(todayKey, prayerKey, currentSettings.minutesBefore)) {
              markPrayerAlertFired(todayKey, prayerKey, currentSettings.minutesBefore);
              fireStrongAlert(
                {
                  title: isAr ? `⏰ اقتربت صلاة ${prayerLabel}` : `⏰ ${prayerLabel} Prayer Soon`,
                  body: isAr
                    ? `باقي ${currentSettings.minutesBefore} دقائق على صلاة ${prayerLabel} (${formatTime12h(prayerTimeStr, 'ar')}). استعد للصلاة!`
                    : `${currentSettings.minutesBefore} minutes until ${prayerLabel} (${formatTime12h(prayerTimeStr, 'en')}). Get ready!`,
                  prayerKey,
                  offsetMinutes: currentSettings.minutesBefore,
                },
                currentSettings.soundEnabled,
                false
              );
            }
          }
        }

        // Exact Adhan time alert
        if (currentSettings.atTimeAlert) {
          const elapsedAfterAdhan = -diffMs;
          if (elapsedAfterAdhan >= 0 && elapsedAfterAdhan < 60_000) {
            if (!wasPrayerAlertFired(todayKey, prayerKey, 0)) {
              markPrayerAlertFired(todayKey, prayerKey, 0);
              fireStrongAlert(
                {
                  title: isAr
                    ? `🔔🔔 اصحَ! حان وقت صلاة ${prayerLabel}`
                    : `🔔🔔 Wake Up! Time for ${prayerLabel}`,
                  body: isAr
                    ? `أذّن الآن موعد صلاة ${prayerLabel} (${formatTime12h(prayerTimeStr, 'ar')}). المنبّه هيفضل يرن ويخبط لحد ما تدوس صحيت!`
                    : `It is now ${prayerLabel} (${formatTime12h(prayerTimeStr, 'en')}). Keeps ringing until you tap stop!`,
                  prayerKey,
                  offsetMinutes: 0,
                },
                currentSettings.soundEnabled,
                true
              );
            }
          }
        }
      }
    };

    checkAlertsAndDay();
    const timer = window.setInterval(checkAlertsAndDay, 1000);
    return () => {
      window.clearInterval(timer);
      if (snoozeTimerRef.current !== null) {
        window.clearTimeout(snoozeTimerRef.current);
      }
      stopStrongPrayerAlarm();
    };
  }, []);

  const dismissAlert = () => {
    stopStrongPrayerAlarm();
    if (snoozeTimerRef.current !== null) {
      window.clearTimeout(snoozeTimerRef.current);
      snoozeTimerRef.current = null;
    }
    setActiveAlert(null);
    void ackPrayerPush();
  };

  const snoozeTwoMinutes = () => {
    if (!activeAlert) return;
    const savedAlert = activeAlert;
    stopStrongPrayerAlarm();
    setActiveAlert(null);
    void ackPrayerPush();
    onTriggerAlertRef.current(
      ar ? 'غفوة 2 دقيقة — هيرن ويخبط تاني بعد دقيقتين!' : 'Snoozed 2 min — will ring hard again!'
    );
    if (snoozeTimerRef.current !== null) {
      window.clearTimeout(snoozeTimerRef.current);
    }
    snoozeTimerRef.current = window.setTimeout(() => {
      snoozeTimerRef.current = null;
      fireStrongAlert(
        {
          title: ar ? `🔔🔔 اصحَ خلاص! ${savedAlert.title}` : `🔔🔔 Wake up now! ${savedAlert.title}`,
          body: savedAlert.body,
          prayerKey: savedAlert.prayerKey,
          offsetMinutes: savedAlert.offsetMinutes,
        },
        settingsRef.current.soundEnabled,
        true
      );
    }, 120_000);
  };

  const ringMMSS = `${String(Math.floor(ringSeconds / 60)).padStart(2, '0')}:${String(ringSeconds % 60).padStart(2, '0')}`;
  const next = timingsData ? getNextPrayer(timingsData.timings, new Date(nowMs)) : null;

  return (
    <>
      <button
        type="button"
        onClick={onOpenModal}
        aria-label={ar ? 'مواعيد الصلاة والتذكير' : 'Prayer times & reminders'}
        title={
          next
            ? ar
              ? `الصلاة القادمة: ${next.nameAr} بعد ${next.hhmmss}`
              : `Next prayer: ${next.nameEn} in ${next.hhmmss}`
            : ar
              ? 'مواعيد الصلاة والتذكير'
              : 'Prayer times & reminders'
        }
        className={`inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          settings.enabled
            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
            : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10'
        }`}
      >
        {settings.enabled ? (
          <Clock3 className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <BellOff className="w-3.5 h-3.5 shrink-0" />
        )}
        {next ? (
          <>
            <span className="hidden sm:inline">{ar ? next.nameAr : next.nameEn}</span>
            <span className="font-mono text-[11px] font-bold tabular-nums">
              {formatRemainingCompact(next.remainingMs)}
            </span>
          </>
        ) : (
          <span className="hidden sm:inline">{ar ? 'الصلاة' : 'Prayer'}</span>
        )}
      </button>

      {/* High-intensity flashing full-screen wake-up prayer alarm overlay */}
      {activeAlert && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-live="assertive"
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/92 backdrop-blur-md"
        >
          <div className="w-full max-w-md rounded-3xl border-4 border-amber-400 bg-gradient-to-b from-[#0f2f23] via-[#0a1d1c] to-[#081018] p-7 text-center shadow-[0_0_120px_rgba(251,191,36,0.55)] space-y-5 animate-pulse">
            <div className="mx-auto w-24 h-24 rounded-full bg-amber-400/20 border-4 border-amber-300 grid place-items-center animate-bounce shadow-[0_0_50px_rgba(251,191,36,0.65)]">
              <BellRing className="w-12 h-12 text-amber-300" />
            </div>

            <div className="space-y-2">
              <div className="font-mono text-xs font-extrabold tracking-widest text-amber-300">
                {ar ? `بيرن ويخبط من ${ringMMSS}` : `RINGING ${ringMMSS}`}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
                {activeAlert.title}
              </h2>
              <p className="text-sm leading-relaxed text-emerald-100/95">
                {activeAlert.body}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={dismissAlert}
                className="w-full inline-flex items-center justify-center gap-2 py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-base cursor-pointer shadow-xl shadow-emerald-600/40"
              >
                <Check className="w-5 h-5" />
                <span>{ar ? 'صحيت خلاص / أوقف الرنّ' : "I'm Awake / Stop Alarm"}</span>
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={snoozeTwoMinutes}
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border border-amber-300/45 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 font-bold text-xs cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{ar ? 'غفوة 2 دقيقة' : 'Snooze 2 min'}</span>
                </button>
                <button
                  type="button"
                  onClick={dismissAlert}
                  className="inline-flex items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border border-white/25 bg-white/10 hover:bg-white/20 text-white font-bold text-xs cursor-pointer"
                >
                  <VolumeX className="w-4 h-4" />
                  <span>{ar ? 'إيقاف الصوت' : 'Silence'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
