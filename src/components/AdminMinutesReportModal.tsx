import { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageSquare,
  Search,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { Dictionary } from '../i18n';
import {
  ADMIN_UID,
  adminUpdateStudentStats,
  extractTimestampLocalDate,
  fetchStudentSessionsForAdmin,
  formatWeekRangeLabel,
  getLocalDateString,
} from '../services/studyStore';
import {
  Lang,
  LeaderboardEntry,
  StudyRoomEntry,
  StudySession,
  WeeklyScoreEntry,
} from '../types';

interface AdminMinutesReportModalProps {
  open: boolean;
  t: Dictionary;
  lang: Lang;
  adminUid: string;
  currentWeekId: string;
  leaderboard: LeaderboardEntry[];
  studyRooms: StudyRoomEntry[];
  weeklyScores: WeeklyScoreEntry[];
  onClose: () => void;
  onOpenCompose: (studentUid: string) => void;
  onOpenLiveCheckIn: (studentUid: string) => void;
  onStarsUpdated?: (message: string) => void;
}

interface MergedLearnerMinutesRow {
  uid: string;
  displayName: string;
  todayMinutes: number;
  lastActiveDate: string;
  isFocusing: boolean;
  activeSubject: string;
  weeklyMinutes: number;
  totalMinutes: number;
  stars: number;
  streakDays: number;
}

function formatHoursMinutes(totalMinutes: number, lang: Lang): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return lang === 'ar' ? `${h} س ${m} د` : `${h}h ${m}m`;
}

export function AdminMinutesReportModal({
  open,
  t,
  lang,
  adminUid,
  currentWeekId,
  leaderboard,
  studyRooms,
  weeklyScores,
  onClose,
  onOpenCompose,
  onOpenLiveCheckIn,
  onStarsUpdated,
}: AdminMinutesReportModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUid, setExpandedUid] = useState<string | null>(null);
  const [sessionsByUid, setSessionsByUid] = useState<Record<string, StudySession[]>>({});
  const [loadingUid, setLoadingUid] = useState<string | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [editingStatsUid, setEditingStatsUid] = useState<string | null>(null);
  const [starsDraft, setStarsDraft] = useState<string>('0');
  const [todayMinsDraft, setTodayMinsDraft] = useState<string>('0');
  const [weekMinsDraft, setWeekMinsDraft] = useState<string>('0');
  const [totalMinsDraft, setTotalMinsDraft] = useState<string>('0');
  const [savingStats, setSavingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  const todayStr = getLocalDateString();

  const mergedRows = useMemo<MergedLearnerMinutesRow[]>(() => {
    const map = new Map<string, MergedLearnerMinutesRow>();

    for (const lb of leaderboard) {
      map.set(lb.uid, {
        uid: lb.uid,
        displayName: lb.displayName,
        todayMinutes: 0,
        lastActiveDate: extractTimestampLocalDate(lb.updatedAt),
        isFocusing: false,
        activeSubject: '',
        weeklyMinutes: 0,
        totalMinutes: Math.max(0, Math.round(lb.totalMinutes || 0)),
        stars: Math.max(0, Math.round(lb.stars || 0)),
        streakDays: Math.max(0, Math.round(lb.streakDays || 0)),
      });
    }

    for (const room of studyRooms) {
      const roomDate = extractTimestampLocalDate(room.updatedAt);
      const isToday = !roomDate || roomDate === todayStr;
      const existing = map.get(room.uid);
      if (existing) {
        existing.todayMinutes = isToday ? Math.max(0, Math.round(room.todayMinutes || 0)) : 0;
        if (roomDate && (!existing.lastActiveDate || roomDate > existing.lastActiveDate)) {
          existing.lastActiveDate = roomDate;
        }
        existing.isFocusing = room.status === 'focusing';
        existing.activeSubject = room.subjectName || '';
        if (existing.streakDays === 0 && room.streakDays) {
          existing.streakDays = Math.max(0, Math.round(room.streakDays));
        }
        if (!existing.displayName && room.displayName) {
          existing.displayName = room.displayName;
        }
      } else {
        map.set(room.uid, {
          uid: room.uid,
          displayName: room.displayName,
          todayMinutes: isToday ? Math.max(0, Math.round(room.todayMinutes || 0)) : 0,
          lastActiveDate: roomDate,
          isFocusing: room.status === 'focusing',
          activeSubject: room.subjectName || '',
          weeklyMinutes: 0,
          totalMinutes: 0,
          stars: 0,
          streakDays: Math.max(0, Math.round(room.streakDays || 0)),
        });
      }
    }

    for (const wk of weeklyScores) {
      const existing = map.get(wk.uid);
      if (existing) {
        existing.weeklyMinutes = Math.max(0, Math.round(wk.minutes || 0));
      } else {
        map.set(wk.uid, {
          uid: wk.uid,
          displayName: wk.displayName,
          todayMinutes: 0,
          lastActiveDate: extractTimestampLocalDate(wk.updatedAt),
          isFocusing: false,
          activeSubject: '',
          weeklyMinutes: Math.max(0, Math.round(wk.minutes || 0)),
          totalMinutes: Math.max(0, Math.round(wk.minutes || 0)),
          stars: 0,
          streakDays: 0,
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (a.isFocusing !== b.isFocusing) return a.isFocusing ? -1 : 1;
      if (b.todayMinutes !== a.todayMinutes) return b.todayMinutes - a.todayMinutes;
      if (b.weeklyMinutes !== a.weeklyMinutes) return b.weeklyMinutes - a.weeklyMinutes;
      return b.totalMinutes - a.totalMinutes;
    });
  }, [leaderboard, studyRooms, weeklyScores, todayStr]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mergedRows;
    return mergedRows.filter((row) =>
      row.displayName.toLowerCase().includes(q)
    );
  }, [mergedRows, searchQuery]);

  const totalFocusingNow = useMemo(
    () => mergedRows.filter((r) => r.isFocusing).length,
    [mergedRows]
  );

  const totalGroupMinutesToday = useMemo(
    () => mergedRows.reduce((sum, r) => sum + r.todayMinutes, 0),
    [mergedRows]
  );

  const handleToggleSessions = async (studentUid: string) => {
    if (expandedUid === studentUid) {
      setExpandedUid(null);
      return;
    }
    setExpandedUid(studentUid);
    setSessionError(null);
    setLoadingUid(studentUid);
    try {
      const list = await fetchStudentSessionsForAdmin(studentUid);
      setSessionsByUid((prev) => ({
        ...prev,
        [studentUid]: list,
      }));
    } catch {
      setSessionError(t.operationFailedToast);
    } finally {
      setLoadingUid((prev) => (prev === studentUid ? null : prev));
    }
  };

  const handleToggleEditStats = (row: MergedLearnerMinutesRow) => {
    setStatsError(null);
    if (editingStatsUid === row.uid) {
      setEditingStatsUid(null);
      return;
    }
    setEditingStatsUid(row.uid);
    setStarsDraft(String(row.stars));
    setTodayMinsDraft(String(row.todayMinutes));
    setWeekMinsDraft(String(row.weeklyMinutes));
    setTotalMinsDraft(String(row.totalMinutes));
  };

  const handleSaveStats = async (row: MergedLearnerMinutesRow) => {
    if (savingStats) return;
    const parsedStars = parseInt(starsDraft, 10);
    const parsedToday = parseInt(todayMinsDraft, 10);
    const parsedWeek = parseInt(weekMinsDraft, 10);
    const parsedTotal = parseInt(totalMinsDraft, 10);
    if (
      Number.isNaN(parsedStars) ||
      parsedStars < 0 ||
      Number.isNaN(parsedToday) ||
      parsedToday < 0 ||
      Number.isNaN(parsedWeek) ||
      parsedWeek < 0 ||
      Number.isNaN(parsedTotal) ||
      parsedTotal < 0
    ) {
      return;
    }
    setStatsError(null);
    setSavingStats(true);
    try {
      const saved = await adminUpdateStudentStats({
        adminUid,
        studentUid: row.uid,
        displayName: row.displayName,
        currentWeekId,
        nextStars: parsedStars,
        nextTotalMinutes: parsedTotal,
        nextWeeklyMinutes: parsedWeek,
        nextTodayMinutes: parsedToday,
      });
      setEditingStatsUid(null);
      onStarsUpdated?.(
        `${t.adminStarsUpdatedToast}: ${row.displayName} (${saved.stars} ${t.starsUnit} · ${saved.totalMinutes} ${t.minsUnit})`
      );
    } catch {
      setStatsError(t.operationFailedToast);
    } finally {
      setSavingStats(false);
    }
  };

  if (!open || adminUid !== ADMIN_UID) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-minutes-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-amber-500/40 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 shadow-2xl p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{t.adminOnlyBadge}</span>
            </div>
            <h2 id="admin-minutes-title" className="text-lg font-bold flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-amber-500 shrink-0" />
              <span>{t.adminMinutesTitle}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.adminMinutesSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.cancelBtn}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-4 py-3">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {t.adminMinutesKpiStudents}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {mergedRows.length}
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
            <div className="text-xs text-emerald-700 dark:text-emerald-300">
              {t.adminMinutesKpiActiveNow}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
              {totalFocusingNow}
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <div className="text-xs text-amber-700 dark:text-amber-300">
              {t.adminMinutesKpiTodayTotal}
            </div>
            <div className="text-xl font-bold font-mono tabular-nums text-amber-700 dark:text-amber-300 mt-1">
              {totalGroupMinutesToday} {t.minsUnit}
            </div>
          </div>
        </div>

        {/* Search Input + Current Week Label */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.adminMinutesSearchPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {formatWeekRangeLabel(currentWeekId, lang)}
          </span>
        </div>

        {/* Learners Exact Minutes Table */}
        {filteredRows.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.adminMinutesNoMatches}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRows.map((row) => {
              const isExpanded = expandedUid === row.uid;
              const isSelf = row.uid === adminUid;
              const studentSessions = sessionsByUid[row.uid] || [];
              const isLoadingSessions = loadingUid === row.uid;

              return (
                <div
                  key={row.uid}
                  className={`rounded-xl border transition-colors ${
                    row.isFocusing
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                  }`}
                >
                  <div className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {row.displayName}
                        </span>
                        {isSelf && (
                          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                            · {t.youBadge}
                          </span>
                        )}
                        {row.isFocusing ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>
                              {t.statusFocusing}
                              {row.activeSubject ? ` · ${row.activeSubject}` : ''}
                            </span>
                          </span>
                        ) : (
                          row.lastActiveDate && (
                            <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                              {t.adminMinutesLastActiveNote}: {row.lastActiveDate}
                            </span>
                          )
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        <span>
                          {row.streakDays} {t.daysUnit}
                        </span>
                        <span>·</span>
                        <span className="text-amber-600 dark:text-amber-400">
                          {row.stars} {t.starsUnit}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
                      <div className="rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-center">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.adminMinutesTodayCol}
                        </div>
                        <div className="text-sm font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                          {row.todayMinutes} {t.minsUnit}
                        </div>
                      </div>

                      <div className="rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-center">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.adminMinutesWeekCol}
                        </div>
                        <div className="text-sm font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-0.5">
                          {row.weeklyMinutes} {t.minsUnit}
                        </div>
                      </div>

                      <div className="rounded-lg bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-center">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {t.adminMinutesTotalCol}
                        </div>
                        <div className="text-sm font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
                          {row.totalMinutes} {t.minsUnit}
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-400">
                          ({formatHoursMinutes(row.totalMinutes, lang)})
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleSessions(row.uid)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>
                          {isExpanded ? t.adminHideSessionsBtn : t.adminViewSessionsBtn}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleEditStats(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5" />
                        <span>{t.adminEditStarsBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCompose(row.uid);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>{t.adminMessageBtn}</span>
                      </button>

                      {!isSelf && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenLiveCheckIn(row.uid);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 text-xs font-semibold cursor-pointer"
                        >
                          <Camera className="w-3.5 h-3.5" />
                          <span>{t.liveCheckInBtn}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Inline Persistent Stars & Minutes Adjustment Panel */}
                  {editingStatsUid === row.uid && (
                    <div className="border-t border-amber-500/30 bg-amber-500/5 px-4 py-3 space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div className="space-y-1">
                          <label
                            htmlFor={`stars-input-${row.uid}`}
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            {t.adminStarsInputLabel}
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              id={`stars-input-${row.uid}`}
                              type="number"
                              min={0}
                              max={100000000}
                              value={starsDraft}
                              onChange={(e) => setStarsDraft(e.target.value)}
                              className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const base = Math.max(0, parseInt(starsDraft, 10) || 0);
                                setStarsDraft(String(base + 50));
                              }}
                              className="px-2 py-1.5 text-xs font-mono font-semibold rounded-lg border border-amber-500/40 bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15 cursor-pointer shrink-0"
                            >
                              +50
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`today-mins-input-${row.uid}`}
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            {t.adminTodayMinsInputLabel}
                          </label>
                          <input
                            id={`today-mins-input-${row.uid}`}
                            type="number"
                            min={0}
                            max={1440}
                            value={todayMinsDraft}
                            onChange={(e) => setTodayMinsDraft(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`week-mins-input-${row.uid}`}
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            {t.adminWeekMinsInputLabel}
                          </label>
                          <input
                            id={`week-mins-input-${row.uid}`}
                            type="number"
                            min={0}
                            max={100000}
                            value={weekMinsDraft}
                            onChange={(e) => setWeekMinsDraft(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>

                        <div className="space-y-1">
                          <label
                            htmlFor={`total-mins-input-${row.uid}`}
                            className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
                          >
                            {t.adminTotalMinsInputLabel}
                          </label>
                          <input
                            id={`total-mins-input-${row.uid}`}
                            type="number"
                            min={0}
                            max={10000000}
                            value={totalMinsDraft}
                            onChange={(e) => setTotalMinsDraft(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {statsError && (
                          <span className="text-xs text-rose-500 me-auto">{statsError}</span>
                        )}
                        <button
                          type="button"
                          disabled={savingStats}
                          onClick={() => void handleSaveStats(row)}
                          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 cursor-pointer"
                        >
                          {t.adminSaveStarsBtn}
                        </button>
                        <button
                          type="button"
                          disabled={savingStats}
                          onClick={() => setEditingStatsUid(null)}
                          className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {t.cancelBtn}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Expanded Student Sessions Log */}
                  {isExpanded && (
                    <div className="border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-950/40 px-4 py-3 space-y-2.5">
                      <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-amber-500" />
                        <span>
                          {t.adminSessionsForPrefix} {row.displayName}
                        </span>
                      </div>

                      {isLoadingSessions ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                          {t.adminSessionsLoading}
                        </p>
                      ) : sessionError ? (
                        <p className="text-xs text-rose-500 py-2">{sessionError}</p>
                      ) : studentSessions.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                          {t.adminSessionsEmpty}
                        </p>
                      ) : (
                        <div className="overflow-x-auto max-h-56 overflow-y-auto">
                          <table className="w-full text-xs text-start border-collapse">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                                <th className="py-1.5 pe-3">{t.studyDateLabel}</th>
                                <th className="py-1.5 pe-3">{t.selectSubject}</th>
                                <th className="py-1.5 pe-3">{t.goalNoteLabel}</th>
                                <th className="py-1.5 pe-3 text-end">
                                  {t.durationMinutesLabel}
                                </th>
                                <th className="py-1.5 text-end">{t.starsCol}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                              {studentSessions.map((ses) => (
                                <tr key={ses.id}>
                                  <td className="py-2 pe-3 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                                    {ses.studyDate}
                                  </td>
                                  <td className="py-2 pe-3 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                                    {ses.subjectName}
                                  </td>
                                  <td className="py-2 pe-3 text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
                                    {ses.goalNote || '—'}
                                  </td>
                                  <td className="py-2 pe-3 text-end font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                                    {ses.durationMinutes} {t.minsUnit}
                                  </td>
                                  <td className="py-2 text-end font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    +{ses.starsEarned}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
