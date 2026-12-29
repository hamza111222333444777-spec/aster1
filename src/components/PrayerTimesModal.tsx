import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Check,
  Clock3,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Lang } from '../types';
import {
  getActivePushSubscription,
  isIOSDevice,
  isStandalonePWA,
  isWebPushSupported,
  sendTestPrayerPush,
  showStrongLocalSwNotification,
  subscribeToPrayerPush,
  unsubscribeFromPrayerPush,
} from '../utils/prayerPush';
import {
  ALL_DISPLAY_PRAYERS,
  CALCULATION_METHODS,
  CITY_PRESETS,
  fetchTodayPrayerTimes,
  formatTime12h,
  getCachedPrayerTimes,
  getNextPrayer,
  loadPrayerSettings,
  MinutesBeforeOption,
  playStrongPrayerAlarm,
  PRAYER_LABELS,
  PrayerKey,
  PrayerSettings,
  PrayerTimingsData,
  savePrayerSettings,
  stopStrongPrayerAlarm,
} from '../utils/prayerTimes';

interface PrayerTimesModalProps {
  open: boolean;
  lang: Lang;
  uid?: string | null;
  onClose: () => void;
  onToast: (message: string) => void;
}

const MINUTES_OPTIONS: readonly MinutesBeforeOption[] = [0, 5, 10, 15];

export function PrayerTimesModal({
  open,
  lang,
  uid,
  onClose,
  onToast,
}: PrayerTimesModalProps) {
  const ar = lang === 'ar';
  const [settings, setSettings] = useState<PrayerSettings>(() => loadPrayerSettings(uid));
  const [timingsData, setTimingsData] = useState<PrayerTimingsData | null>(() =>
    getCachedPrayerTimes(loadPrayerSettings(uid))
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [customCity, setCustomCity] = useState('');
  const [customCountry, setCustomCountry] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushSupported] = useState(() => isWebPushSupported());
  const [needsIOSInstall] = useState(() => isIOSDevice() && !isStandalonePWA());

  // Sync latest settings and live Web Push state when opened
  useEffect(() => {
    if (!open) return;
    const loaded = loadPrayerSettings(uid);
    setSettings(loaded);
    setCustomCity(loaded.city);
    setCustomCountry(loaded.country);
    setNotifPerm(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
    setTimingsData(getCachedPrayerTimes(loaded));
    void getActivePushSubscription().then((sub) => {
      setPushSubscribed(Boolean(sub));
    });
  }, [open, uid]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Live 1s countdown strictly while modal is open
  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  // Fetch prayer timings whenever settings location/method changes while open
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTodayPrayerTimes(settings)
      .then((data) => {
        if (!cancelled) {
          setTimingsData(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
          setError(
            ar
              ? 'تعذّر جلب مواعيد الصلاة الآن. تأكد من الاتصال بالإنترنت أو اسم المدينة.'
              : 'Could not load prayer times right now. Check your connection or city name.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    open,
    settings.city,
    settings.country,
    settings.method,
    settings.useCoords,
    settings.lat,
    settings.lng,
    ar,
  ]);

  if (!open) return null;

  const updateSettings = (patch: Partial<PrayerSettings>) => {
    const next: PrayerSettings = { ...settings, ...patch };
    setSettings(next);
    savePrayerSettings(uid, next);
  };

  const togglePrayerAlert = (key: PrayerKey) => {
    if (key === 'Sunrise') return;
    const nextEnabledPrayers = {
      ...settings.enabledPrayers,
      [key]: !settings.enabledPrayers[key],
    };
    updateSettings({ enabledPrayers: nextEnabledPrayers });
  };

  const handleForceRefresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const fresh = await fetchTodayPrayerTimes(settings, { forceRefresh: true });
      setTimingsData(fresh);
      onToast(ar ? 'تم تحديث مواعيد الصلاة' : 'Prayer times refreshed');
    } catch {
      setError(
        ar
          ? 'تعذّر تحديث المواعيد حاليًا. حاول مرة تانية.'
          : 'Unable to refresh timings right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePresetCity = (presetId: string) => {
    const preset = CITY_PRESETS.find((c) => c.id === presetId);
    if (!preset) return;
    setCustomOpen(false);
    updateSettings({
      city: preset.city,
      country: preset.country,
      method: preset.defaultMethod,
      useCoords: false,
      lat: null,
      lng: null,
    });
  };

  const handleSaveCustomCity = (e: React.FormEvent) => {
    e.preventDefault();
    const cityTrim = customCity.trim();
    const countryTrim = customCountry.trim();
    if (!cityTrim || !countryTrim) {
      setError(ar ? 'اكتب اسم المدينة والدولة الأول.' : 'Please enter both city and country.');
      return;
    }
    setError(null);
    setCustomOpen(false);
    updateSettings({
      city: cityTrim,
      country: countryTrim,
      useCoords: false,
      lat: null,
      lng: null,
    });
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError(
        ar ? 'المتصفح مش بيدعم تحديد الموقع تلقائيًا.' : 'Geolocation is not supported in this browser.'
      );
      return;
    }
    setGeoLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        updateSettings({
          useCoords: true,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        onToast(ar ? 'تم تحديد موقعك لحساب المواعيد بدقة' : 'Location updated for prayer times');
      },
      () => {
        setGeoLoading(false);
        setError(
          ar
            ? 'ما قدرناش نوصل للموقع. اسمح بالموقع أو اختار المدينة يدويًا.'
            : 'Location access denied. Allow location or select your city manually.'
        );
      },
      { timeout: 10_000 }
    );
  };

  const handleEnableBackgroundPush = async () => {
    setPushBusy(true);
    setError(null);
    const res = await subscribeToPrayerPush(settings, lang);
    setPushBusy(false);
    setNotifPerm(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
    if (res.ok) {
      setPushSubscribed(true);
      onToast(
        ar
          ? 'اتفعّل التنبيه القوي! هيوصلك إشعار الصلاة حتى لو الموقع مقفول تمامًا.'
          : 'Strong background alerts enabled! Alerts will arrive even when Aster is closed.'
      );
      return;
    }
    if (res.reason === 'denied') {
      setError(
        ar
          ? 'المتصفح رافض الإشعارات. افتح إعدادات الموقع في المتصفح واسمح بـ Notifications.'
          : 'Browser notifications are blocked. Allow Notifications in site settings.'
      );
    } else if (res.reason === 'unsupported') {
      setError(
        ar
          ? needsIOSInstall
            ? 'على آيفون، دوس Share وبعدين Add to Home Screen الأول عشان إشعارات الخلفية تشتغل.'
            : 'المتصفح ده مش بيدعم إشعارات الخلفية (Web Push).'
          : needsIOSInstall
            ? 'On iPhone, tap Share then Add to Home Screen first to enable background alerts.'
            : 'This browser does not support background Web Push.'
      );
    } else {
      setError(
        ar
          ? 'تعذّر تفعيل إشعارات الخلفية حاليًا. جرّب مرة تانية.'
          : 'Could not enable background push right now. Please try again.'
      );
    }
  };

  const handleDisableBackgroundPush = async () => {
    setPushBusy(true);
    await unsubscribeFromPrayerPush();
    setPushBusy(false);
    setPushSubscribed(false);
    onToast(ar ? 'تم إيقاف إشعارات الخلفية' : 'Background alerts turned off');
  };

  const handleTestStrongAlert = async () => {
    setError(null);
    playStrongPrayerAlarm(12_000);
    if (pushSubscribed) {
      const pushRes = await sendTestPrayerPush(settings, lang);
      if (pushRes.ok) {
        onToast(
          ar
            ? settings.strongKnock
              ? 'بيرن ويخبط جامد! وهيوصلك خبطتين إشعار متتابعتين (حتى لو قفلت الموقع)'
              : 'تم إرسال تنبيه قوي تجريبي! (شغال حتى لو قفلت الموقع)'
            : settings.strongKnock
              ? 'Ringing hard! 2 back-to-back push knocks sent (works even when closed).'
              : 'Strong test push sent! Works even when Aster is closed.'
        );
        return;
      }
    }
    const localShown = await showStrongLocalSwNotification({
      title: ar ? '🔔🔔 تجربة الرنّة والخبط القوي — أستر' : '🔔🔔 Strong Knock Test — Aster',
      body: ar
        ? 'المنبّه شغال بأقصى قوة! فعّل إشعارات الخلفية فوق عشان يخبط كمان لو الموقع مقفول.'
        : 'Max-volume alarm active! Enable background alerts above for closed-tab knocks.',
      prayerKey: 'Test',
      offsetMinutes: 0,
      knockIndex: 1,
    });
    if (!localShown) {
      onToast(ar ? 'تجربة الرنّة والخبط القوي (دوس إيقاف الصوت لو عايز تسكته)' : 'Testing max-volume wake-up alarm');
    }
  };

  const nextPrayer = timingsData ? getNextPrayer(timingsData.timings, new Date(nowMs)) : null;
  const activePresetId = !settings.useCoords
    ? CITY_PRESETS.find(
        (c) =>
          c.city.toLowerCase() === settings.city.toLowerCase() &&
          c.country.toLowerCase() === settings.country.toLowerCase()
      )?.id || ''
    : '';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'مواعيد الصلاة والتذكير' : 'Prayer Times & Reminders'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-emerald-500/25 bg-white dark:bg-[#0d1424] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#0d1424]/95 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 grid place-items-center shrink-0">
              <Clock3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {ar ? 'مواعيد الصلاة والتذكير' : 'Prayer Times & Reminders'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {timingsData?.hijriDate
                  ? `${timingsData.hijriDate} · ${timingsData.sourceLabel}`
                  : timingsData?.sourceLabel || `${settings.city}, ${settings.country}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleForceRefresh}
              disabled={loading}
              aria-label={ar ? 'تحديث المواعيد' : 'Refresh timings'}
              title={ar ? 'تحديث المواعيد' : 'Refresh timings'}
              className="w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 grid place-items-center cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={ar ? 'إغلاق' : 'Close'}
              className="w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 grid place-items-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Next Prayer Hero Banner */}
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 via-teal-500/8 to-transparent p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {nextPrayer?.isTomorrow
                  ? ar
                    ? 'الصلاة القادمة (غداً)'
                    : 'Next Prayer (Tomorrow)'
                  : ar
                    ? 'الصلاة القادمة'
                    : 'Next Prayer'}
              </div>
              <div className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {nextPrayer
                  ? ar
                    ? nextPrayer.nameAr
                    : nextPrayer.nameEn
                  : loading
                    ? ar
                      ? 'جاري التحميل...'
                      : 'Loading...'
                    : '—'}
              </div>
              {nextPrayer && (
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {ar ? 'موعد الأذان: ' : 'Adhan: '}
                  <span className="font-bold font-mono">
                    {formatTime12h(nextPrayer.time24, lang)}
                  </span>
                </div>
              )}
            </div>
            <div className="text-end">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {ar ? 'الوقت المتبقي' : 'Time Remaining'}
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-emerald-700 dark:text-emerald-300 tabular-nums">
                {nextPrayer ? nextPrayer.hhmmss : '--:--:--'}
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Strong Background Alerts Card (Works even when website is closed!) */}
          <div className={`rounded-2xl border p-4 space-y-3 ${
            pushSubscribed
              ? 'border-emerald-500/45 bg-emerald-500/10 dark:bg-emerald-500/12'
              : 'border-amber-500/40 bg-amber-500/10 dark:bg-amber-500/10'
          }`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl grid place-items-center shrink-0 mt-0.5 ${
                  pushSubscribed
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                }`}>
                  {pushSubscribed ? <ShieldCheck className="w-5 h-5" /> : <BellRing className="w-5 h-5" />}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {pushSubscribed
                      ? ar
                        ? 'التنبيه القوي شغال (حتى لو الموقع مقفول)'
                        : 'Strong Closed-Tab Alerts Active'
                      : ar
                        ? 'فعّل التنبيه القوي (حتى لو الموقع مقفول)'
                        : 'Enable Strong Closed-Tab Alerts'}
                  </h3>
                  <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {ar
                      ? 'يبعتلك إشعار فوري بأولوية عالية + اهتزاز قوي + يفضل ثابت على الشاشة في موعد كل صلاة حتى لو قفلت التبويب أو المتصفح.'
                      : 'Sends a high-priority persistent OS notification with strong vibration even when the browser tab is completely closed.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                {pushSubscribed ? (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleDisableBackgroundPush}
                    className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl border border-slate-300 dark:border-white/20 bg-white/80 dark:bg-white/[0.06] text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-white/10 cursor-pointer disabled:opacity-50"
                  >
                    {pushBusy ? (ar ? 'جاري...' : 'Wait...') : ar ? 'إيقاف الخلفية' : 'Disable'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleEnableBackgroundPush}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer shadow disabled:opacity-50"
                  >
                    {pushBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <BellRing className="w-3.5 h-3.5" />
                    )}
                    <span>{ar ? 'تفعيل التنبيه القوي' : 'Activate Strong Alerts'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleTestStrongAlert}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-800 dark:text-emerald-200 text-xs font-bold cursor-pointer"
                >
                  <span>{ar ? 'جرّب الرنّ والخبط' : 'Test Knock Alarm'}</span>
                </button>
              </div>
            </div>

            {/* Max-strength repeating knock mode toggle */}
            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-black/5 dark:border-white/10">
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {ar
                    ? 'وضع الإيقاظ الأقصى (يرن ويخبط جامد لحد ما تصحى)'
                    : 'Max Wake-Up Mode (Repeated Hard Knocks)'}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-300">
                  {ar
                    ? 'يبعت 5 خبطات إشعار متتابعة كل 45 ثانية لو الموقع مقفول، ويرن بأعلى صوت داخل الموقع لحد ما تدوس «صحيت».'
                    : 'Sends 5 high-priority push knocks every 45s when closed & rings non-stop inside the app until stopped.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.strongKnock}
                onClick={() => updateSettings({ strongKnock: !settings.strongKnock })}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                  settings.strongKnock ? 'bg-amber-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                    settings.strongKnock ? 'end-0.5' : 'start-0.5'
                  }`}
                />
              </button>
            </div>

            {needsIOSInstall && (
              <p className="text-[11px] font-medium text-amber-800 dark:text-amber-200 bg-amber-500/15 rounded-xl px-3 py-2">
                {ar
                  ? 'ملاحظة لمستخدمي آيفون: عشان الإشعارات توصلك والموقع مقفول، دوس زر المشاركة (Share) في Safari واختار "إضافة إلى الشاشة الرئيسية" وبعدين فعّل التنبيه القوي من جوا التطبيق.'
                  : 'iPhone tip: Tap Share in Safari → "Add to Home Screen", then open Aster from your home screen to receive closed-app alerts.'}
              </p>
            )}

            {!pushSupported && !needsIOSInstall && (
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                {ar
                  ? 'متصفحك الحالي لا يدعم Web Push في الخلفية، لكن المنبّه القوي شغال جوه الموقع.'
                  : 'Your browser does not support Web Push in the background, but the strong in-app alarm works while Aster is open.'}
              </p>
            )}
          </div>

          {/* Daily Timings List */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
              <span>{ar ? 'مواقيت اليوم' : "Today's Times"}</span>
              <span className="font-normal text-[11px] text-slate-500 dark:text-slate-400">
                {timingsData?.readableDate || ''}
              </span>
            </div>
            <div className="divide-y divide-slate-200/80 dark:divide-white/[0.06]">
              {ALL_DISPLAY_PRAYERS.map((key) => {
                const isSunrise = key === 'Sunrise';
                const isNext = nextPrayer?.key === key && !nextPrayer.isTomorrow;
                const time24 = timingsData?.timings[key];
                const alertOn = settings.enabledPrayers[key];

                return (
                  <div
                    key={key}
                    className={`px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                      isNext
                        ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isNext
                            ? 'bg-emerald-500'
                            : isSunrise
                              ? 'bg-amber-400/70'
                              : 'bg-slate-300 dark:bg-slate-600'
                        }`}
                      />
                      <span
                        className={`text-sm font-bold ${
                          isNext
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-800 dark:text-slate-100'
                        }`}
                      >
                        {ar ? PRAYER_LABELS[key].ar : PRAYER_LABELS[key].en}
                      </span>
                      {isNext && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                          {ar ? 'القادمة' : 'Next'}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {time24 ? formatTime12h(time24, lang) : '--:--'}
                      </span>
                      {isSunrise ? (
                        <span className="w-8 text-center text-[10px] text-slate-400">—</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => togglePrayerAlert(key)}
                          disabled={!settings.enabled}
                          aria-label={
                            ar
                              ? `تذكير صلاة ${PRAYER_LABELS[key].ar}`
                              : `Toggle ${PRAYER_LABELS[key].en} reminder`
                          }
                          className={`w-8 h-8 rounded-full grid place-items-center transition-colors cursor-pointer disabled:opacity-40 ${
                            alertOn && settings.enabled
                              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/30'
                              : 'bg-slate-200/70 dark:bg-white/[0.06] text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10'
                          }`}
                        >
                          {alertOn && settings.enabled ? (
                            <Bell className="w-3.5 h-3.5" />
                          ) : (
                            <BellOff className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Reminder Preferences */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-4 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {ar ? 'تفعيل تذكير الصلاة' : 'Enable Prayer Reminders'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {ar
                    ? 'بيوصلك تنبيه هادي أثناء وجود التطبيق مفتوح في المتصفح.'
                    : 'Alerts appear gently while Aster stays open in your browser.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.enabled}
                onClick={() => updateSettings({ enabled: !settings.enabled })}
                className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer shrink-0 ${
                  settings.enabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${
                    settings.enabled ? 'end-0.5' : 'start-0.5'
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200/80 dark:border-white/[0.06]">
              {/* Before prayer offset */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                  {ar ? 'التذكير قبل الصلاة بـ' : 'Remind before prayer'}
                </label>
                <div className="flex items-center gap-1.5">
                  {MINUTES_OPTIONS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      disabled={!settings.enabled}
                      onClick={() => updateSettings({ minutesBefore: mins })}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer disabled:opacity-40 ${
                        settings.minutesBefore === mins
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      {mins === 0 ? (ar ? 'بدون' : 'Off') : ar ? `${mins} د` : `${mins}m`}
                    </button>
                  ))}
                </div>
              </div>

              {/* At Adhan toggle */}
              <div className="flex items-center justify-between gap-2 pt-1 sm:pt-5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {ar ? 'تنبيه عند دخول الوقت' : 'Alert at prayer time'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.atTimeAlert}
                  disabled={!settings.enabled}
                  onClick={() => updateSettings({ atTimeAlert: !settings.atTimeAlert })}
                  className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer disabled:opacity-40 shrink-0 ${
                    settings.atTimeAlert ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${
                      settings.atTimeAlert ? 'end-0.5' : 'start-0.5'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                  settings.soundEnabled
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>
                  {settings.soundEnabled
                    ? ar
                      ? 'الصوت شغال'
                      : 'Chime On'
                    : ar
                      ? 'بدون صوت'
                      : 'Chime Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleTestStrongAlert}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <span>{ar ? 'جرّب المنبّه' : 'Test Alarm'}</span>
              </button>

              <button
                type="button"
                onClick={() => stopStrongPrayerAlarm()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <VolumeX className="w-3.5 h-3.5" />
                <span>{ar ? 'إيقاف الصوت' : 'Stop Sound'}</span>
              </button>

              {notifPerm === 'granted' ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                  <Check className="w-3.5 h-3.5" />
                  {pushSubscribed
                    ? ar
                      ? 'إشعارات الخلفية شغالة'
                      : 'Background push active'
                    : ar
                      ? 'إشعارات المتصفح مفعّلة'
                      : 'Browser alerts on'}
                </span>
              ) : notifPerm !== 'unsupported' ? (
                <button
                  type="button"
                  onClick={handleEnableBackgroundPush}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 text-xs font-semibold hover:bg-cyan-500/20 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>
                    {notifPerm === 'denied'
                      ? ar
                        ? 'الإشعارات مرفوضة من المتصفح'
                        : 'Notifications blocked'
                      : ar
                        ? 'تفعيل إشعارات المتصفح'
                        : 'Enable browser alerts'}
                  </span>
                </button>
              ) : null}
            </div>
          </div>

          {/* Location & Calculation Method */}
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-500" />
                <span>{ar ? 'المدينة وطريقة الحساب' : 'City & Calculation Method'}</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={geoLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-500/20 cursor-pointer disabled:opacity-50"
                >
                  {geoLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <MapPin className="w-3.5 h-3.5" />
                  )}
                  <span>{ar ? 'موقعي تلقائيًا' : 'Use My Location'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomCity(settings.city);
                    setCustomCountry(settings.country);
                    setCustomOpen((prev) => !prev);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  {ar ? 'مدينة أخرى' : 'Custom'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  {ar ? 'المدينة' : 'City'}
                </label>
                <select
                  value={activePresetId}
                  onChange={(e) => handlePresetCity(e.target.value)}
                  className="w-full px-3 py-2 text-base sm:text-xs font-semibold rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  <option value="" disabled>
                    {settings.useCoords
                      ? ar
                        ? 'محدد تلقائيًا بالموقع'
                        : 'Using GPS location'
                      : `${settings.city}, ${settings.country}`}
                  </option>
                  {CITY_PRESETS.map((city) => (
                    <option key={city.id} value={city.id}>
                      {ar ? city.labelAr : city.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block mb-1">
                  {ar ? 'طريقة الحساب' : 'Calculation Method'}
                </label>
                <select
                  value={settings.method}
                  onChange={(e) => updateSettings({ method: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-base sm:text-xs font-semibold rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                >
                  {CALCULATION_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {ar ? m.labelAr : m.labelEn}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {customOpen && (
              <form onSubmit={handleSaveCustomCity} className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-2">
                <input
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder={ar ? 'اسم المدينة بالإنجليزي (مثلاً Zagazig)' : 'City (e.g. London)'}
                  className="sm:col-span-5 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1020] text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={customCountry}
                  onChange={(e) => setCustomCountry(e.target.value)}
                  placeholder={ar ? 'الدولة (مثلاً Egypt)' : 'Country (e.g. UK)'}
                  className="sm:col-span-5 px-3 py-2 text-base sm:text-xs rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1020] text-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  {ar ? 'حفظ' : 'Save'}
                </button>
              </form>
            )}

            <p className="text-[10px] text-slate-400 dark:text-slate-500">
              {ar
                ? 'المواقيت حقيقية ومحدّثة يوميًا من خدمة Aladhan.'
                : 'Daily accurate timings provided by Aladhan.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
