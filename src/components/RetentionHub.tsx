import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Copy,
  Download,
  Flame,
  Gift,
  Share2,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import { Lang, UserProfile } from '../types';
import {
  FREEZE_GUEST_STAR_COST,
  FREEZE_UNLOCK_DAILY_MINUTES,
  MAX_STREAK_FREEZES,
  RetentionState,
  getDailyMissionForDate,
  getMissionTitle,
} from '../services/retentionStore';
import { AlertPermissionStatus } from '../utils/notifications';
import { formatRankLabel, getScholarRank } from '../utils/scholarRank';
import {
  buildShareMessageText,
  buildWhatsAppShareUrl,
  renderShareCardBlob,
} from '../utils/shareCard';

interface RetentionHubProps {
  lang: Lang;
  isSignedIn: boolean;
  profile: UserProfile;
  todayStr: string;
  currentWeekId: string;
  todayMinutes: number;
  weeklyMinutes: number;
  retention: RetentionState;
  alertPermission: AlertPermissionStatus;
  onClaimDailyMission: (rewardStars: number) => void;
  onAcquireFreeze: () => void;
  onToggleReminder: () => void;
  onChangeReminderTime: (time: string) => void;
  onTestReminder: () => void;
}

const COPY = {
  ar: {
    missionTitle: 'مهمة اليوم',
    missionDone: 'خلّصت التحدي اليومي! ومستريح نص ساعة (30 دقيقة راحة)',
    claimBtn: 'استلم المكافأة',
    claimedLabel: 'تم الاستلام ✓',
    freezeTitle: 'درع تجميد الستريك',
    freezeDesc: 'بيحمي الستريك تلقائيًا لو فاتك يوم واحد من غير مذاكرة.',
    freezeCount: 'الدروع المتاحة',
    freezeMax: 'معاك الحد الأقصى',
    freezeClaimFree: `اشحن درع مجاني (بعد ${FREEZE_UNLOCK_DAILY_MINUTES} د النهاردة)`,
    freezeClaimedWeek: 'تم شحن درع الأسبوع ✓',
    freezeBuyGuest: `اشترِ درع بـ ${FREEZE_GUEST_STAR_COST} نجمة`,
    reminderTitle: 'التذكير المسائي الذكي',
    reminderDesc: 'إشعار واحد هادي في اليوم لو لسه ما بدأتش مذاكرة عشان متضيعش الستريك.',
    reminderTimeLabel: 'وقت التذكير',
    reminderOn: 'مفعّل',
    reminderOff: 'متوقف',
    reminderTest: 'جرّب الإشعار دلوقتي',
    reminderBlocked: 'الإشعارات مقفولة من إعدادات المتصفح.',
    shareTitle: 'كارت الإنجاز للواتساب والستوري',
    shareDesc: 'حوّل ساعات مذاكرتك الأسبوعية والستريك لصورة شيك وشاركها مع أصحابك.',
    openShareBtn: 'افتح كارت المشاركة',
    shareModalTitle: 'شارك إنجازك الأسبوعي',
    whatsAppBtn: 'مشاركة على واتساب',
    downloadBtn: 'تحميل صورة (PNG)',
    copyBtn: 'نسخ النص',
    copiedBtn: 'تم النسخ',
    nativeShareBtn: 'مشاركة سريعة',
    closeBtn: 'إغلاق',
    minsUnit: 'د',
    starsUnit: 'نجمة',
    hoursUnit: 'ساعة',
    streakUnit: 'يوم',
    generating: 'جاري تجهيز الصورة…',
  },
  en: {
    missionTitle: "Today's Mission",
    missionDone: 'Daily challenge done! Take a 30-minute rest.',
    claimBtn: 'Claim Reward',
    claimedLabel: 'Claimed ✓',
    freezeTitle: 'Streak Freeze Shield',
    freezeDesc: 'Automatically protects your streak if you miss a single day.',
    freezeCount: 'Shields ready',
    freezeMax: 'Max shields held',
    freezeClaimFree: `Charge free shield (after ${FREEZE_UNLOCK_DAILY_MINUTES}m today)`,
    freezeClaimedWeek: 'Weekly shield charged ✓',
    freezeBuyGuest: `Buy shield for ${FREEZE_GUEST_STAR_COST} stars`,
    reminderTitle: 'Smart Evening Reminder',
    reminderDesc: 'One gentle nudge per day if you have not studied yet, so your streak stays safe.',
    reminderTimeLabel: 'Reminder time',
    reminderOn: 'Enabled',
    reminderOff: 'Off',
    reminderTest: 'Test notification',
    reminderBlocked: 'Notifications are blocked in your browser settings.',
    shareTitle: 'WhatsApp & Story Share Card',
    shareDesc: 'Turn your weekly hours and streak into a crisp shareable image card.',
    openShareBtn: 'Open Share Card',
    shareModalTitle: 'Share Your Progress',
    whatsAppBtn: 'Share on WhatsApp',
    downloadBtn: 'Download PNG',
    copyBtn: 'Copy Text',
    copiedBtn: 'Copied',
    nativeShareBtn: 'Quick Share',
    closeBtn: 'Close',
    minsUnit: 'm',
    starsUnit: 'stars',
    hoursUnit: 'h',
    streakUnit: 'days',
    generating: 'Generating image…',
  },
};

export function RetentionHub({
  lang,
  isSignedIn,
  profile,
  todayStr,
  currentWeekId,
  todayMinutes,
  weeklyMinutes,
  retention,
  alertPermission,
  onClaimDailyMission,
  onAcquireFreeze,
  onToggleReminder,
  onChangeReminderTime,
  onTestReminder,
}: RetentionHubProps) {
  const c = COPY[lang];
  const dailyGoalMinutes = Math.max(1, Math.round(profile.dailyGoalMinutes || 120));
  const mission = useMemo(
    () => getDailyMissionForDate(todayStr, dailyGoalMinutes),
    [todayStr, dailyGoalMinutes]
  );
  const missionPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, mission.targetMinutes)) * 100)
  );
  const missionComplete = todayMinutes >= dailyGoalMinutes;
  const missionClaimed = retention.claimedMissionDates.includes(todayStr);

  const freezesFull = retention.freezesRemaining >= MAX_STREAK_FREEZES;
  const weeklyFreezeClaimed = retention.lastFreezeEarnedWeek === currentWeekId;
  const canClaimCloudFreeze =
    isSignedIn &&
    !freezesFull &&
    !weeklyFreezeClaimed &&
    todayMinutes >= FREEZE_UNLOCK_DAILY_MINUTES;
  const canBuyGuestFreeze =
    !isSignedIn && !freezesFull && profile.stars >= FREEZE_GUEST_STAR_COST;

  const [shareOpen, setShareOpen] = useState(false);
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [cardPreviewUrl, setCardPreviewUrl] = useState('');
  const [copiedText, setCopiedText] = useState(false);
  const [rendering, setRendering] = useState(false);

  const rankLabel = useMemo(
    () => formatRankLabel(getScholarRank(profile.totalMinutes), lang),
    [profile.totalMinutes, lang]
  );

  const sharePayload = useMemo(
    () => ({
      lang,
      displayName: profile.displayName,
      streakDays: profile.streakDays,
      todayMinutes,
      weeklyMinutes,
      totalMinutes: profile.totalMinutes,
      stars: profile.stars,
      rankLabel,
    }),
    [lang, profile, todayMinutes, weeklyMinutes, rankLabel]
  );

  const shareText = useMemo(
    () => buildShareMessageText(sharePayload),
    [sharePayload]
  );

  const whatsAppUrl = useMemo(
    () => buildWhatsAppShareUrl(shareText),
    [shareText]
  );

  useEffect(() => {
    if (!shareOpen) return;
    let cancelled = false;
    let objectUrl = '';
    setRendering(true);
    renderShareCardBlob(sharePayload)
      .then((blob) => {
        if (cancelled || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setCardBlob(blob);
        setCardPreviewUrl(objectUrl);
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [shareOpen, sharePayload]);

  const handleDownloadPng = () => {
    if (!cardPreviewUrl) return;
    const link = document.createElement('a');
    link.href = cardPreviewUrl;
    link.download = `tahady-aster-${todayStr}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      if (
        cardBlob &&
        typeof File !== 'undefined' &&
        typeof navigator.canShare === 'function'
      ) {
        const file = new File([cardBlob], `tahady-aster-${todayStr}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            text: shareText,
          });
          return;
        }
      }
      await navigator.share({ text: shareText });
    } catch {
      // user cancelled share sheet
    }
  };

  const cardBase =
    'aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-3.5 flex flex-col justify-between gap-2.5';

  return (
    <>
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Card 1: Daily Mission + Streak Freeze (Compact) */}
        <div className={cardBase}>
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <Gift size={15} className="text-amber-500 shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                    {c.missionTitle}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {getMissionTitle(mission, lang)}
                  </p>
                </div>
              </div>
              <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap shrink-0">
                +{mission.rewardStars} ★ (+{Math.floor(mission.rewardStars / 20) * 500} XP)
              </span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>
                  {todayMinutes} / {mission.targetMinutes} {c.minsUnit}
                </span>
                <span>{missionPct}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-200 dark:bg-[#26314b]">
                <div
                  className={
                    missionComplete
                      ? 'h-full rounded-full bg-emerald-500 transition-[width] duration-500'
                      : 'aster-progress-fill'
                  }
                  style={{ width: `${missionPct}%` }}
                />
              </div>
            </div>

            {missionComplete && (
              <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {c.missionDone}
              </p>
            )}

            {missionComplete && !missionClaimed ? (
              <button
                type="button"
                onClick={() => onClaimDailyMission(mission.rewardStars)}
                className="w-full inline-flex items-center justify-center gap-1 rounded-lg bg-amber-500 hover:bg-amber-400 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950 cursor-pointer transition-colors"
              >
                <Sparkles size={12} />
                {c.claimBtn} (+{mission.rewardStars} {c.starsUnit} · +
                {Math.floor(mission.rewardStars / 20) * 500} XP)
              </button>
            ) : missionClaimed ? (
              <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                {c.claimedLabel}
              </p>
            ) : null}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-800 dark:text-slate-200">
                <Shield size={13} className="text-sky-500" />
                {c.freezeTitle}
              </span>
              <span className="font-mono text-[11px] font-bold tabular-nums text-sky-600 dark:text-sky-400">
                {retention.freezesRemaining} / {MAX_STREAK_FREEZES}
              </span>
            </div>
            {freezesFull ? (
              <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                {c.freezeMax}
              </span>
            ) : isSignedIn ? (
              <button
                type="button"
                disabled={!canClaimCloudFreeze}
                onClick={onAcquireFreeze}
                className="w-full rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                {weeklyFreezeClaimed ? c.freezeClaimedWeek : c.freezeClaimFree}
              </button>
            ) : (
              <button
                type="button"
                disabled={!canBuyGuestFreeze}
                onClick={onAcquireFreeze}
                className="w-full rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 disabled:opacity-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 cursor-pointer disabled:cursor-not-allowed transition-colors"
              >
                {c.freezeBuyGuest}
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Smart Evening Reminder (Compact) */}
        <div className={cardBase}>
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                {retention.reminderEnabled ? (
                  <Bell size={15} className="text-amber-500 shrink-0" />
                ) : (
                  <BellOff size={15} className="text-slate-400 shrink-0" />
                )}
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {c.reminderTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onToggleReminder}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer transition-colors shrink-0 ${
                  retention.reminderEnabled
                    ? 'border-amber-500 bg-amber-500 text-slate-950'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {retention.reminderEnabled ? c.reminderOn : c.reminderOff}
              </button>
            </div>
            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {c.reminderDesc}
            </p>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="evening-reminder-time"
                className="text-[11px] font-medium text-slate-600 dark:text-slate-300"
              >
                {c.reminderTimeLabel}
              </label>
              <input
                id="evening-reminder-time"
                type="time"
                value={retention.reminderTime}
                onChange={(e) => onChangeReminderTime(e.target.value)}
                dir="ltr"
                className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1 text-[11px] font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
            {alertPermission === 'denied' && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                {c.reminderBlocked}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onTestReminder}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
          >
            <Bell size={12} />
            {c.reminderTest}
          </button>
        </div>

        {/* Card 3: Share Progress Card (Compact) */}
        <div className={cardBase}>
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Share2 size={15} className="text-emerald-500 shrink-0" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                {c.shareTitle}
              </h3>
            </div>
            <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {c.shareDesc}
            </p>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-2 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-600 dark:text-amber-400">
                <Flame size={12} className="text-orange-500" />
                {profile.streakDays} {c.streakUnit}
              </span>
              <span className="font-mono font-semibold text-slate-700 dark:text-slate-200">
                {(weeklyMinutes / 60).toFixed(1)} {c.hoursUnit}
              </span>
              <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                {profile.stars} ★
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-[11px] font-semibold text-white cursor-pointer transition-colors"
          >
            <Share2 size={12} />
            {c.openShareBtn}
          </button>
        </div>
      </section>

      {/* Share Card Preview Modal */}
      {shareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={c.shareModalTitle}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A2A] p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {c.shareModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                aria-label={c.closeBtn}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-[#0B101B] aspect-square flex items-center justify-center">
              {rendering || !cardPreviewUrl ? (
                <span className="text-xs text-slate-400">{c.generating}</span>
              ) : (
                <img
                  src={cardPreviewUrl}
                  alt={c.shareModalTitle}
                  className="h-full w-full object-contain"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                <Share2 size={15} />
                {c.whatsAppBtn}
              </a>

              <button
                type="button"
                disabled={!cardPreviewUrl}
                onClick={handleDownloadPng}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 px-3 py-2 text-xs font-semibold text-slate-950 cursor-pointer transition-colors"
              >
                <Download size={14} />
                {c.downloadBtn}
              </button>

              <button
                type="button"
                onClick={() => void handleCopyText()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition-colors"
              >
                {copiedText ? (
                  <Check size={14} className="text-emerald-500" />
                ) : (
                  <Copy size={14} />
                )}
                {copiedText ? c.copiedBtn : c.copyBtn}
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={() => void handleNativeShare()}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 px-3 py-2 text-xs font-semibold text-sky-700 dark:text-sky-300 cursor-pointer transition-colors"
                >
                  <Share2 size={14} />
                  {c.nativeShareBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
