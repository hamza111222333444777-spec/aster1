import { useEffect, useState } from 'react';
import {
  Award,
  Bell,
  BellOff,
  CheckSquare,
  Clock,
  Coffee,
  Crown,
  Flame,
  History,
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Target,
  Trash2,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { Dictionary } from '../i18n';
import {
  FocusMode,
  Lang,
  ProgressBackupSummary,
  SessionMicroTask,
  StudySession,
  Subject,
  UserProfile,
} from '../types';
import { AlertPermissionStatus } from '../utils/notifications';
import {
  computeStudyMilestones,
  computeStudyXp,
  formatMilestoneUnit,
  getScholarRank,
  StudyMilestone,
} from '../utils/scholarRank';
import { CompanionId } from '../utils/avatarStudio';
import { playTaskCompleteSound } from '../utils/sound';
import { RetentionState } from '../services/retentionStore';
import { AsterCompanion } from './AsterCompanion';
import { RetentionHub } from './RetentionHub';
import { StudyActivityChart } from './StudyActivityChart';

const MICRO_TASKS_KEY = 'tahady_session_microtasks_v1';

function loadMicroTasks(): SessionMicroTask[] {
  try {
    const raw = localStorage.getItem(MICRO_TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 15) : [];
  } catch {
    return [];
  }
}

interface FocusArenaProps {
  t: Dictionary;
  lang: Lang;
  profile: UserProfile;
  subjects: Subject[];
  sessions: StudySession[];
  todayMinutes: number;
  selectedSubjectId: string;
  onSelectSubjectId: (id: string) => void;
  mode: FocusMode;
  durationMinutes: number;
  secondsLeft: number;
  isRunning: boolean;
  goalNote: string;
  soundEnabled: boolean;
  autoBreakEnabled: boolean;
  sessionsCount: number;
  alertPermission: AlertPermissionStatus;
  lastCompletedSummary: {
    subjectName: string;
    minutes: number;
    starsEarned: number;
    xpEarned?: number;
  } | null;
  onDismissCompletedSummary: () => void;
  onStartFiveMinBreak: () => void;
  onChangeMode: (mode: FocusMode, minutes: number) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onFinishAndLog: () => void;
  onChangeGoalNote: (note: string) => void;
  onToggleSound: () => void;
  onToggleAutoBreak: () => void;
  onEnableAlerts: () => void;
  onUpdateDailyGoal: (minutes: number) => void;
  onGoToSubjects: () => void;
  onResetProgress: () => void;
  backupSummary: ProgressBackupSummary | null;
  onRestoreProgress: () => void;
  isSignedIn: boolean;
  todayStr: string;
  currentWeekId: string;
  weeklyMinutes: number;
  retention: RetentionState;
  onClaimDailyMission: (rewardStars: number) => void;
  onAcquireFreeze: () => void;
  onToggleReminder: () => void;
  onChangeReminderTime: (time: string) => void;
  onTestReminder: () => void;
  companionId: CompanionId;
  onOpenAvatarStudio: () => void;
  onPreviewBadge: (badge: StudyMilestone) => void;
}

export function FocusArena({
  t,
  lang,
  profile,
  subjects,
  sessions,
  todayMinutes,
  selectedSubjectId,
  onSelectSubjectId,
  mode,
  durationMinutes,
  secondsLeft,
  isRunning,
  goalNote,
  soundEnabled,
  autoBreakEnabled,
  sessionsCount,
  alertPermission,
  lastCompletedSummary,
  onDismissCompletedSummary,
  onStartFiveMinBreak,
  onChangeMode,
  onToggleRun,
  onReset,
  onFinishAndLog,
  onChangeGoalNote,
  onToggleSound,
  onToggleAutoBreak,
  onEnableAlerts,
  onUpdateDailyGoal,
  onGoToSubjects,
  onResetProgress,
  backupSummary,
  onRestoreProgress,
  isSignedIn,
  todayStr,
  currentWeekId,
  weeklyMinutes,
  retention,
  onClaimDailyMission,
  onAcquireFreeze,
  onToggleReminder,
  onChangeReminderTime,
  onTestReminder,
  companionId,
  onOpenAvatarStudio,
  onPreviewBadge,
}: FocusArenaProps) {
  const ar = lang === 'ar';
  const [customMins, setCustomMins] = useState('45');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(profile.dailyGoalMinutes));
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [calmFocusMode, setCalmFocusMode] = useState(false);

  // Interactive Session Micro-Tasks State
  const [microTasks, setMicroTasks] = useState<SessionMicroTask[]>(() =>
    loadMicroTasks()
  );
  const [newTaskText, setNewTaskText] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(MICRO_TASKS_KEY, JSON.stringify(microTasks));
    } catch {
      // ignore storage errors
    }
  }, [microTasks]);

  const totalSeconds = Math.max(60, durationMinutes * 60);
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const halfSeconds = Math.floor(totalSeconds / 2);
  const secondsUntilHalfway = Math.max(0, halfSeconds - elapsedSeconds);
  const canFinishAndLog = subjects.length > 0 && elapsedSeconds >= halfSeconds;
  const elapsedFullMinutes = Math.max(1, Math.floor(elapsedSeconds / 60));
  const halfLeftMins = String(Math.floor(secondsUntilHalfway / 60)).padStart(
    2,
    '0'
  );
  const halfLeftSecs = String(secondsUntilHalfway % 60).padStart(2, '0');
  const progressRatio = Math.min(1, elapsedSeconds / totalSeconds);
  const liveElapsedMinutes = isRunning ? Math.floor(elapsedSeconds / 60) : 0;
  const liveTotalMinutes = profile.totalMinutes + liveElapsedMinutes;
  const minsLeftTo60 = 60 - (liveTotalMinutes % 60);
  const showNearSixtyMotivation = minsLeftTo60 <= 15 && minsLeftTo60 >= 1;
  const isHalfway =
    isRunning && elapsedSeconds >= halfSeconds && secondsLeft > 0;
  const minsLeftInSession = Math.max(1, Math.ceil(secondsLeft / 60));

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progressRatio);

  const dailyPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, profile.dailyGoalMinutes)) * 100)
  );

  const scholarRank = getScholarRank(profile.totalMinutes);
  const studyXp = computeStudyXp(profile);
  const milestones = computeStudyMilestones(profile, sessionsCount);
  const unlockedMilestonesCount = milestones.filter((m) => m.unlocked).length;
  const doneTasksCount = microTasks.filter((item) => item.done).length;

  const presets: { id: FocusMode; label: string; mins: number }[] = [
    { id: 'pomodoro', label: t.modePomodoro, mins: 25 },
    { id: 'deep', label: t.modeDeep, mins: 50 },
    { id: 'sprint', label: t.modeSprint, mins: 90 },
    { id: 'sprint', label: t.mode115, mins: 115 },
    { id: 'manual', label: t.modeBreak, mins: 5 },
  ];

  const handleApplyCustom = () => {
    const parsed = parseInt(customMins, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 480) {
      onChangeMode('pomodoro', parsed);
    }
  };

  const handleSaveGoal = () => {
    const parsed = parseInt(goalDraft, 10);
    if (!Number.isNaN(parsed) && parsed >= 15 && parsed <= 720) {
      onUpdateDailyGoal(parsed);
    }
    setEditingGoal(false);
  };

  const handleAddMicroTask = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTaskText.trim().slice(0, 120);
    if (!cleaned) return;
    setMicroTasks((prev) => [
      ...prev.slice(-14),
      {
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: cleaned,
        done: false,
      },
    ]);
    setNewTaskText('');
  };

  const handleToggleMicroTask = (id: string) => {
    setMicroTasks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const nextDone = !item.done;
        if (nextDone && soundEnabled) {
          playTaskCompleteSound();
        }
        return { ...item, done: nextDone };
      })
    );
  };

  const handleDeleteMicroTask = (id: string) => {
    setMicroTasks((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <section className="space-y-6">
      {/* Session Completed Celebration Banner + 5-Min Break Launcher */}
      {lastCompletedSummary && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-4 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
              <Award className="w-4 h-4 shrink-0" />
              <span>{t.sessionCompleteBannerTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                +{lastCompletedSummary.minutes} {t.minsUnit}
                {lastCompletedSummary.starsEarned > 0
                  ? ` (+${lastCompletedSummary.starsEarned} ${t.starsUnit}${
                      lastCompletedSummary.xpEarned
                        ? ` · +${lastCompletedSummary.xpEarned.toLocaleString()} XP`
                        : ''
                    })`
                  : ''}
              </span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {lastCompletedSummary.subjectName} — {t.sessionCompleteBannerDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onStartFiveMinBreak}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Coffee className="w-3.5 h-3.5" />
              <span>{t.takeFiveBreakBtn}</span>
            </button>
            <button
              type="button"
              onClick={onDismissCompletedSummary}
              className="px-3 py-2 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {t.dismissBannerBtn}
            </button>
          </div>
        </div>
      )}

      {/* 1. Signature Lavender-Violet Welcome Hero with Embedded Live Quick Focus Timer */}
      <div className="aster-hero aster-fade-up p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-16 w-72 h-72 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative z-10 space-y-4 max-w-xl">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
              {ar ? `أهلاً ${profile.displayName}! 👋` : `Welcome back, ${profile.displayName}! 👋`}
            </h1>
            <p className="text-sm sm:text-base font-medium text-white/90">
              {ar
                ? 'كل 20 نجمة = 500 XP · كل 60 دقيقة = 20 نجمة ✨'
                : 'Every 20 stars = 500 XP · Every 60 min = 20 stars ✨'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <span className="aster-hero-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white tabular-nums">
              <span aria-hidden="true">🔥</span>
              <span>
                {profile.streakDays} {ar ? 'يوم متتالي' : 'day streak'}
              </span>
            </span>

            <span className="aster-hero-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white tabular-nums">
              <span aria-hidden="true">⭐</span>
              <span>
                {profile.stars} {t.starsUnit}
              </span>
            </span>

            <span className="aster-hero-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-white tabular-nums">
              <span aria-hidden="true">🎯</span>
              <span>
                {ar
                  ? `${todayMinutes}/${profile.dailyGoalMinutes} د (${dailyPct}%)`
                  : `${todayMinutes}/${profile.dailyGoalMinutes}m (${dailyPct}%)`}
              </span>
            </span>

            <AsterCompanion
              lang={lang}
              companionId={companionId}
              isFocusing={isRunning}
              dailyGoalDone={todayMinutes >= Math.max(1, profile.dailyGoalMinutes)}
              dailyPct={dailyPct}
              onOpenStudio={onOpenAvatarStudio}
            />
          </div>

          <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs font-semibold text-white/90 tabular-nums">
            <span>
              {todayMinutes >= Math.max(1, profile.dailyGoalMinutes)
                ? ar
                  ? '✅ هدف اليوم مكتمل — ومستريح نص ساعة!'
                  : '✅ Daily goal done — rest 30m!'
                : ar
                  ? `⏱️ باقي ${Math.max(0, profile.dailyGoalMinutes - todayMinutes)} دقيقة على هدف اليوم`
                  : `⏱️ ${Math.max(0, profile.dailyGoalMinutes - todayMinutes)}m left for daily goal`}
            </span>
          </div>
        </div>

        {/* Embedded Frosted Quick Focus Timer Card (synced live with real timer) */}
        <div className="aster-quick-timer relative z-10 w-full md:w-56 rounded-2xl p-5 text-center space-y-3.5 shrink-0">
          <div className="text-xs font-bold tracking-wide text-white/95 leading-snug">
            {ar ? 'مؤقت التركيز السريع' : 'Quick Focus Timer'}
          </div>

          <div className="font-mono text-4xl font-black tracking-tight tabular-nums text-white drop-shadow-sm">
            {minsDisplay}:{secsDisplay}
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onToggleRun}
              disabled={subjects.length === 0}
              aria-label={isRunning ? t.pauseBtn : t.startBtn}
              title={isRunning ? t.pauseBtn : t.startBtn}
              className="w-10 h-10 rounded-xl bg-white/18 hover:bg-white/28 border border-white/25 text-white flex items-center justify-center transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label={t.resetBtn}
              title={t.resetBtn}
              className="w-10 h-10 rounded-xl bg-white/18 hover:bg-white/28 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={t.soundChime}
              title={t.soundChime}
              className="w-10 h-10 rounded-xl bg-white/18 hover:bg-white/28 border border-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Focus Timer Card (Moved to the top, full width, no leaderboard or quick AI side cards) */}
      <div
        id="aster-focus-timer"
        className={`scroll-mt-24 aster-card aster-fade-up border p-5 sm:p-7 space-y-6 ${
          calmFocusMode
            ? 'bg-gradient-to-b from-white via-violet-50/40 to-white dark:from-[#16132b] dark:via-[#121a30] dark:to-[#0d1428] border-violet-500/35'
            : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/82'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {calmFocusMode
                ? ar
                  ? 'غرفة التركيز الهادئة'
                  : 'Calm Focus Room'
                : t.focusArenaTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {calmFocusMode
                ? ar
                  ? 'خذ نفسًا عميقًا وركز في جلستك بهدوء.'
                  : 'Take a deep breath and focus calmly.'
                : t.heroSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCalmFocusMode((prev) => !prev)}
              aria-pressed={calmFocusMode}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer shrink-0 ${
                calmFocusMode
                  ? 'border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-white'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {calmFocusMode ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="whitespace-nowrap">
                {calmFocusMode
                  ? ar
                    ? 'الوضع العادي'
                    : 'Exit Calm'
                  : ar
                    ? 'غرفة التركيز'
                    : 'Focus Room'}
              </span>
            </button>
            {alertPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={onEnableAlerts}
                aria-label={
                  alertPermission === 'granted' ? t.alertsOnBtn : t.enableAlertsBtn
                }
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  alertPermission === 'granted'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20'
                }`}
              >
                {alertPermission === 'denied' ? (
                  <BellOff className="w-3.5 h-3.5 text-rose-500" />
                ) : (
                  <Bell className="w-3.5 h-3.5" />
                )}
                <span className="whitespace-nowrap">
                  {alertPermission === 'granted' ? t.alertsOnBtn : t.enableAlertsBtn}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleSound}
              aria-label={t.soundChime}
              title={t.soundChime}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span className="whitespace-nowrap">{t.soundChime}</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoBreak}
              aria-pressed={autoBreakEnabled}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors cursor-pointer shrink-0 ${
                autoBreakEnabled
                  ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Coffee className={`w-3.5 h-3.5 ${autoBreakEnabled ? 'text-cyan-500' : 'text-slate-400'}`} />
              <span className="whitespace-nowrap">
                {ar
                  ? autoBreakEnabled
                    ? 'استراحة تلقائية ✓'
                    : 'استراحة تلقائية'
                  : autoBreakEnabled
                    ? 'Auto-Break On'
                    : 'Auto-Break'}
              </span>
            </button>
          </div>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-white/10">
            {presets.map((preset) => {
              const active = mode === preset.id && durationMinutes === preset.mins;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => onChangeMode(preset.id, preset.mins)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              max={480}
              value={customMins}
              onChange={(e) => setCustomMins(e.target.value)}
              aria-label={t.customMinutes}
              className="w-16 px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              type="button"
              onClick={handleApplyCustom}
              className="px-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {t.customMinutes}
            </button>
          </div>
        </div>

        {/* Radial SVG Countdown with Violet -> Cyan gradient */}
        <div className="flex flex-col sm:flex-row items-center gap-7 py-1">
          <div className="relative w-52 h-52 shrink-0 flex items-center justify-center">
            <svg
              viewBox="0 0 216 216"
              className="w-full h-full -rotate-90 drop-shadow-[0_0_24px_rgba(139,92,246,0.22)]"
              role="img"
              aria-label={`${minsDisplay}:${secsDisplay}`}
            >
              <defs>
                <linearGradient id="asterTimerRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#9865ff" />
                  <stop offset="100%" stopColor="#42c8ff" />
                </linearGradient>
              </defs>
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-200 dark:stroke-[#26304a]"
              />
              <circle
                cx="108"
                cy="108"
                r={radius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeOffset}
                stroke="url(#asterTimerRingGrad)"
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-4xl sm:text-5xl font-black tracking-tight tabular-nums text-slate-900 dark:text-white">
                {minsDisplay}:{secsDisplay}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isRunning
                  ? ar
                    ? 'ركز... أنت تقدر!'
                    : 'Focusing...'
                  : `${durationMinutes} ${t.minsUnit}`}
              </span>
            </div>
          </div>

          {/* Subject & Goal Controls */}
          <div className="flex-1 w-full space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="arena-subject-select"
                  className="text-xs font-medium text-slate-600 dark:text-slate-400"
                >
                  {t.selectSubject}
                </label>
                {subjects.length === 0 && (
                  <button
                    type="button"
                    onClick={onGoToSubjects}
                    className="text-xs font-medium text-violet-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    + {t.addSubjectBtn}
                  </button>
                )}
              </div>
              <select
                id="arena-subject-select"
                value={selectedSubjectId}
                onChange={(e) => onSelectSubjectId(e.target.value)}
                disabled={subjects.length === 0}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f20] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {subjects.length === 0 ? (
                  <option value="">{t.noSubjectsEmpty}</option>
                ) : (
                  subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name} — {sub.category}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="arena-goal-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                {t.goalNoteLabel}
              </label>
              <input
                id="arena-goal-input"
                type="text"
                maxLength={200}
                value={goalNote}
                onChange={(e) => onChangeGoalNote(e.target.value)}
                placeholder={t.sessionGoalPlaceholder}
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f20] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onToggleRun}
                  disabled={subjects.length === 0}
                  className="aster-btn-pro inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold rounded-xl disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isRunning ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>{t.pauseBtn}</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>
                        {secondsLeft < totalSeconds ? t.resumeBtn : t.startBtn}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onFinishAndLog}
                  disabled={!canFinishAndLog}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                    canFinishAndLog
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm cursor-pointer'
                      : 'border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {canFinishAndLog ? (
                    <CheckSquare className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>{t.finishAndLogBtn}</span>
                </button>

                <button
                  type="button"
                  onClick={onReset}
                  aria-label={t.resetBtn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.resetBtn}</span>
                </button>
              </div>

              {subjects.length > 0 && (
                <p
                  className={`text-xs flex items-center gap-1.5 tabular-nums ${
                    canFinishAndLog
                      ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {canFinishAndLog ? (
                    <>
                      <CheckSquare className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t.finishHalfwayReadyHint} (+{elapsedFullMinutes}{' '}
                        {t.minsUnit})
                      </span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {t.finishHalfwayLockedLabel}{' '}
                        <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                          {halfLeftMins}:{halfLeftSecs}
                        </span>
                      </span>
                    </>
                  )}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Interactive Session Micro-Tasks Checklist */}
        <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>{t.microTasksHeading}</span>
              {microTasks.length > 0 && (
                <span className="font-mono tabular-nums text-violet-600 dark:text-cyan-400">
                  {doneTasksCount}/{microTasks.length}
                </span>
              )}
            </div>
            {doneTasksCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setMicroTasks((prev) => prev.filter((item) => !item.done))
                }
                className="text-xs font-medium text-slate-500 hover:text-rose-500 transition-colors cursor-pointer"
              >
                {t.microTaskClearDoneBtn}
              </button>
            )}
          </div>

          <form onSubmit={handleAddMicroTask} className="flex items-center gap-2">
            <input
              type="text"
              maxLength={120}
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder={t.microTaskPlaceholder}
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080f20] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              type="submit"
              disabled={!newTaskText.trim()}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.microTaskAddBtn}</span>
            </button>
          </form>

          {microTasks.length > 0 && (
            <div className="divide-y divide-slate-100 dark:divide-white/5 max-h-40 overflow-y-auto">
              {microTasks.map((task) => (
                <div
                  key={task.id}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleMicroTask(task.id)}
                    className="flex items-center gap-2.5 text-start min-w-0 flex-1 cursor-pointer"
                  >
                    {task.done ? (
                      <CheckSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs truncate ${
                        task.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {task.text}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMicroTask(task.id)}
                    aria-label={t.deleteBtn}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {(isHalfway || showNearSixtyMotivation) && (
          <div
            role="status"
            className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 space-y-1.5 text-xs sm:text-sm font-medium text-amber-800 dark:text-amber-200"
          >
            {isHalfway && (
              <div className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  {t.halfwayMotivationPrefix}{' '}
                  <span className="font-mono font-bold tabular-nums">
                    {minsLeftInSession}
                  </span>{' '}
                  {t.halfwayMotivationSuffix}
                </span>
              </div>
            )}
            {showNearSixtyMotivation && (
              <div className="flex items-center gap-2.5">
                <Flame className="w-4 h-4 text-amber-500 shrink-0" />
                <span>
                  {t.nearSixtyBannerPrefix}{' '}
                  <span className="font-mono font-bold tabular-nums">
                    {minsLeftTo60}
                  </span>{' '}
                  {t.nearSixtyBannerSuffix}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Analytics Row (Below Timer): Study Activity Chart + Compact Level Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          <StudyActivityChart
            lang={lang}
            sessions={sessions}
            dailyGoalMinutes={profile.dailyGoalMinutes}
          />
        </div>

        <div className="lg:col-span-4 aster-card aster-fade-up border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/82 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'مستوى تقدمك' : 'Level Progress'}
            </h2>
            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {studyXp.toLocaleString()} XP
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full aster-level-orb text-white font-mono text-lg font-black grid place-items-center shrink-0 tabular-nums">
              {scholarRank.level}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                {ar ? scholarRank.titleAr : scholarRank.titleEn}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {scholarRank.nextMinutes === null
                  ? t.maxRankReached
                  : `${t.nextRankPrefix} ${scholarRank.minutesRemaining} ${t.minsUnit}`}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2 rounded-full overflow-hidden bg-slate-200 dark:bg-[#26314b]">
              <div
                className="aster-progress-fill"
                style={{ width: `${Math.max(scholarRank.progressPct > 0 ? 4 : 0, scholarRank.progressPct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <span>{scholarRank.progressPct}%</span>
              <span>
                {ar ? `${unlockedMilestonesCount}/${milestones.length} شارات` : `${unlockedMilestonesCount}/${milestones.length} badges`}
              </span>
            </div>
          </div>

          {/* Compact Daily Goal Control */}
          <div className="pt-2.5 border-t border-slate-200/80 dark:border-white/10 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                {t.dailyGoalLabel}
              </span>
              {!editingGoal ? (
                <button
                  type="button"
                  onClick={() => {
                    setGoalDraft(String(profile.dailyGoalMinutes));
                    setEditingGoal(true);
                  }}
                  className="text-[11px] font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  {todayMinutes}/{profile.dailyGoalMinutes} {t.minsUnit} ({dailyPct}%)
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={15}
                    max={720}
                    value={goalDraft}
                    onChange={(e) => setGoalDraft(e.target.value)}
                    aria-label={t.editDailyGoal}
                    className="w-16 px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={handleSaveGoal}
                    className="px-2 py-0.5 text-[11px] font-semibold rounded bg-amber-500 text-slate-950 cursor-pointer"
                  >
                    {t.saveBtn}
                  </button>
                </div>
              )}
            </div>
            <div className="h-1.5 rounded-full overflow-hidden bg-slate-200 dark:bg-[#26314b]">
              <div className="aster-progress-fill" style={{ width: `${dailyPct}%` }} />
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {60 - (profile.totalMinutes % 60)} {t.minsToNextTenStars}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Achievements & Badges Grid */}
      <div
        id="aster-achievements"
        className="scroll-mt-24 aster-card aster-fade-up border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/82 p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {t.milestonesTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? `${studyXp.toLocaleString()} نقطة XP · كل 20 نجمة = 500 XP`
                  : `${studyXp.toLocaleString()} XP · Every 20 stars = 500 XP`}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-violet-600 dark:text-cyan-400">
            {unlockedMilestonesCount} / {milestones.length}{' '}
            {ar ? 'إنجازات مفتوحة' : 'unlocked'}
          </span>
        </div>

        {/* Aster Universe Planet Journey */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              {ar ? '🌌 رحلتك في عالم أستر' : '🌌 Aster Universe Journey'}
            </span>
            <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
              {(profile.totalMinutes / 60).toFixed(1)} {ar ? 'ساعة' : 'h'}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {(
              [
                { min: 0, icon: '🌙', ar: 'القمر', en: 'Luna' },
                { min: 60, icon: '🪐', ar: 'أستر-1', en: 'Aster-1' },
                { min: 300, icon: '🔵', ar: 'نيبتون', en: 'Neptune' },
                { min: 900, icon: '🟣', ar: 'نيبولا', en: 'Nebula' },
                { min: 1800, icon: '⭐', ar: 'بولاريس', en: 'Polaris' },
                { min: 3600, icon: '☀️', ar: 'نجم أستر', en: 'Aster Sun' },
              ] as const
            ).map((planet) => {
              const reached = profile.totalMinutes >= planet.min;
              return (
                <div
                  key={planet.min}
                  className={`rounded-xl border px-2 py-2 text-center transition-all ${
                    reached
                      ? 'border-[var(--aster-accent-1)]/50 bg-[var(--aster-accent-2)]/12 dark:bg-[var(--aster-accent-2)]/18'
                      : 'border-slate-200/80 dark:border-white/5 opacity-45 grayscale'
                  }`}
                >
                  <div className="text-lg leading-none" aria-hidden="true">
                    {planet.icon}
                  </div>
                  <div className="mt-1 text-[10px] font-bold text-slate-800 dark:text-slate-200 truncate">
                    {ar ? planet.ar : planet.en}
                  </div>
                  <div className="font-mono text-[9px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {planet.min / 60}h
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
          {milestones.map((m) => {
            const pct = Math.min(
              100,
              Math.round((m.current / Math.max(1, m.target)) * 100)
            );
            const unitLabel = formatMilestoneUnit(m.unit, lang);
            return (
              <div
                key={m.id}
                role={m.unlocked ? 'button' : undefined}
                tabIndex={m.unlocked ? 0 : undefined}
                onClick={m.unlocked ? () => onPreviewBadge(m) : undefined}
                onKeyDown={
                  m.unlocked
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onPreviewBadge(m);
                        }
                      }
                    : undefined
                }
                className={`rounded-2xl border p-4 space-y-2.5 transition-all ${
                  m.unlocked
                    ? 'aster-badge-unlocked border-cyan-500/45 bg-cyan-500/5 dark:bg-cyan-500/10 cursor-pointer hover:scale-[1.02]'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {ar ? m.titleAr : m.titleEn}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {ar ? m.descAr : m.descEn}
                    </p>
                  </div>
                  <Award
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      m.unlocked ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'
                    }`}
                  />
                </div>
                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-[#26314b] overflow-hidden">
                    <div
                      className={
                        m.unlocked
                          ? 'h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-[width] duration-500'
                          : 'aster-progress-fill'
                      }
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    <span>
                      {m.current}/{m.target} {unitLabel}
                    </span>
                    <span
                      className={
                        m.unlocked ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''
                      }
                    >
                      {m.unlocked ? (ar ? 'مفتوحة' : 'Unlocked') : `${pct}%`}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. 4-Column KPI Stat Cards (StudyVerse style — placed at the bottom) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="aster-card aster-fade-up border border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#111626] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <span className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 grid place-items-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              +{todayMinutes}{ar ? 'د' : 'm'}
            </span>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {ar ? 'وقت التركيز' : 'Focus Time'}
            </div>
            <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {(profile.totalMinutes / 60).toFixed(1)}
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 ms-1">
                {ar ? 'س' : 'h'}
              </span>
            </div>
          </div>
        </div>

        <div className="aster-card aster-fade-up border border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#111626] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <span className="w-10 h-10 rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-400 grid place-items-center shrink-0">
              <Zap className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              +1k/h
            </span>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {ar ? 'إجمالي نقاط XP' : 'Total XP'}
            </div>
            <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {studyXp.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="aster-card aster-fade-up border border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#111626] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <span className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 grid place-items-center shrink-0">
              <Target className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {dailyPct}%
            </span>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {ar ? 'الجلسات المكتملة' : 'Sessions'}
            </div>
            <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {sessionsCount}
            </div>
          </div>
        </div>

        <div className="aster-card aster-fade-up border border-slate-200 dark:border-white/[0.07] bg-white dark:bg-[#111626] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-2">
            <span className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 grid place-items-center shrink-0">
              <Crown className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {unlockedMilestonesCount}/{milestones.length}
            </span>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {ar ? 'المستوى' : 'Level'}
            </div>
            <div className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {scholarRank.level}
            </div>
          </div>
        </div>
      </div>

      {/* 6. Compact Daily Mission (incl. 30-min rest message), Streak Freeze, Smart Evening Reminder & Share Card — at the very end */}
      <RetentionHub
        lang={lang}
        isSignedIn={isSignedIn}
        profile={profile}
        todayStr={todayStr}
        currentWeekId={currentWeekId}
        todayMinutes={todayMinutes}
        weeklyMinutes={weeklyMinutes}
        retention={retention}
        alertPermission={alertPermission}
        onClaimDailyMission={onClaimDailyMission}
        onAcquireFreeze={onAcquireFreeze}
        onToggleReminder={onToggleReminder}
        onChangeReminderTime={onChangeReminderTime}
        onTestReminder={onTestReminder}
      />

      {(profile.stars > 0 ||
        profile.totalMinutes > 0 ||
        profile.streakDays > 0 ||
        backupSummary !== null) && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={!backupSummary}
            onClick={onRestoreProgress}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors ${
              backupSummary
                ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 cursor-pointer'
                : 'border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>{t.restoreProgressBtn}</span>
            {backupSummary && (
              <span className="font-mono tabular-nums text-[11px] opacity-90">
                (+{backupSummary.stars} {t.starsUnit} ·{' '}
                {(backupSummary.totalMinutes / 60).toFixed(1)} {t.hoursUnit} ·{' '}
                {backupSummary.streakDays} {t.daysUnit})
              </span>
            )}
          </button>

          {(profile.stars > 0 ||
            profile.totalMinutes > 0 ||
            profile.streakDays > 0) &&
            (!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resetProgressBtn}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmingReset(false);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-rose-600 text-white hover:bg-rose-500 transition-colors cursor-pointer"
                >
                  {t.confirmResetBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-3.5 py-2 text-xs font-medium rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
