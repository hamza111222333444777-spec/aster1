import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  Flame,
  HeartHandshake,
  MessageSquare,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { Dictionary } from '../i18n';
import {
  formatWeekRangeLabel,
  getLocalDateString,
  WEEKLY_WINNER_BONUS_STARS,
} from '../services/studyStore';
import { CommunityHubSection } from './CommunityHubSection';
import { computeStudyXp, getScholarRank } from '../utils/scholarRank';
import {
  AdminMessage,
  CheerType,
  CommunitySubTab,
  DirectMessage,
  FocusMode,
  FriendChallenge,
  GroupRoomMember,
  GroupRoomMessage,
  GroupStudyRoom,
  Lang,
  LeaderboardEntry,
  StudyCheer,
  StudyRoomEntry,
  StudySession,
  Subject,
  WeeklyScoreEntry,
  WeeklyWinnerEntry,
} from '../types';

interface HistoryAndLeaderboardViewProps {
  t: Dictionary;
  lang: Lang;
  sessions: StudySession[];
  subjects: Subject[];
  dailyGoalMinutes: number;
  todayMinutes: number;
  totalProfileMinutes: number;
  leaderboard: LeaderboardEntry[];
  studyRooms: StudyRoomEntry[];
  currentWeekId: string;
  weeklyScores: WeeklyScoreEntry[];
  weeklyWinners: WeeklyWinnerEntry[];
  currentUid: string;
  isSignedIn: boolean;
  isAdmin: boolean;
  receivedAdminMessages: AdminMessage[];
  studyCheers: StudyCheer[];
  communitySubTab: CommunitySubTab;
  onChangeCommunitySubTab: (tab: CommunitySubTab) => void;
  groupRooms: GroupStudyRoom[];
  activeGroupRoomId: string;
  onSelectGroupRoom: (roomId: string) => void;
  activeRoomMembers: GroupRoomMember[];
  activeRoomMessages: GroupRoomMessage[];
  onCreateGroupRoom: (input: {
    title: string;
    subjectTag: string;
    targetMinutes: number;
  }) => Promise<void> | void;
  onJoinGroupRoom: (roomId: string) => Promise<void> | void;
  onLeaveGroupRoom: (roomId: string) => Promise<void> | void;
  onArchiveGroupRoom: (roomId: string) => Promise<void> | void;
  onSendGroupRoomMessage: (roomId: string, text: string) => Promise<void> | void;
  onStartFocusingInRoom: () => void;
  directMessages: DirectMessage[];
  selectedDmPeerUid: string;
  onSelectDmPeer: (uid: string) => void;
  onSendDirectMessage: (
    recipientUid: string,
    recipientName: string,
    message: string
  ) => Promise<void> | void;
  onMarkDirectMessageRead: (messageId: string) => Promise<void> | void;
  friendChallenges: FriendChallenge[];
  onCreateFriendChallenge: (input: {
    opponentUid: string;
    opponentName: string;
    title: string;
    metricType: 'minutes' | 'sessions';
    targetValue: number;
    dueDate: string;
  }) => Promise<void> | void;
  onRespondFriendChallenge: (
    challengeId: string,
    decision: 'active' | 'declined'
  ) => Promise<void> | void;
  onDeleteFriendChallenge: (challengeId: string) => Promise<void> | void;
  onDeleteSession: (sessionId: string) => void;
  onRefreshLeaderboard: () => void;
  onOpenAdminCompose: (recipientUid: string) => void;
  onOpenLiveCheckIn: (studentUid: string) => void;
  onMarkAdminMessageRead: (messageId: string) => void;
  onSendCheer: (recipientUid: string, recipientName: string, cheerType: CheerType) => void;
}

export function HistoryAndLeaderboardView({
  t,
  lang,
  sessions,
  subjects,
  dailyGoalMinutes,
  todayMinutes,
  totalProfileMinutes,
  leaderboard,
  studyRooms,
  currentWeekId,
  weeklyScores,
  weeklyWinners,
  currentUid,
  isSignedIn,
  isAdmin,
  receivedAdminMessages,
  studyCheers,
  communitySubTab,
  onChangeCommunitySubTab,
  groupRooms,
  activeGroupRoomId,
  onSelectGroupRoom,
  activeRoomMembers,
  activeRoomMessages,
  onCreateGroupRoom,
  onJoinGroupRoom,
  onLeaveGroupRoom,
  onArchiveGroupRoom,
  onSendGroupRoomMessage,
  onStartFocusingInRoom,
  directMessages,
  selectedDmPeerUid,
  onSelectDmPeer,
  onSendDirectMessage,
  onMarkDirectMessageRead,
  friendChallenges,
  onCreateFriendChallenge,
  onRespondFriendChallenge,
  onDeleteFriendChallenge,
  onDeleteSession,
  onRefreshLeaderboard,
  onOpenAdminCompose,
  onOpenLiveCheckIn,
  onMarkAdminMessageRead,
  onSendCheer,
}: HistoryAndLeaderboardViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [modeFilter, setModeFilter] = useState<'all' | FocusMode>('all');
  const [showAllSessions, setShowAllSessions] = useState(false);

  const sortedStudyRooms = useMemo(() => {
    return [...studyRooms].sort((a, b) => {
      if (a.status === 'focusing' && b.status !== 'focusing') return -1;
      if (b.status === 'focusing' && a.status !== 'focusing') return 1;
      return (b.todayMinutes || 0) - (a.todayMinutes || 0);
    });
  }, [studyRooms]);

  const focusingCount = useMemo(
    () => studyRooms.filter((p) => p.status === 'focusing').length,
    [studyRooms]
  );

  const focusingUidSet = useMemo(
    () =>
      new Set(
        studyRooms.filter((p) => p.status === 'focusing').map((p) => p.uid)
      ),
    [studyRooms]
  );

  const weeklyBars = useMemo(() => {
    const days: { date: string; label: string; minutes: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      const dayLabel = dateStr.slice(5);
      const minutes = sessions
        .filter((s) => s.studyDate === dateStr)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      days.push({ date: dateStr, label: dayLabel, minutes });
    }
    return days;
  }, [sessions]);

  const maxMinutes = Math.max(
    dailyGoalMinutes,
    ...weeklyBars.map((d) => d.minutes),
    60
  );

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const todayStr = getLocalDateString(new Date());
    const minDate = (() => {
      if (dateFilter === 'today') return todayStr;
      if (dateFilter === '7d') {
        const d = new Date();
        d.setDate(d.getDate() - 6);
        return getLocalDateString(d);
      }
      if (dateFilter === '30d') {
        const d = new Date();
        d.setDate(d.getDate() - 29);
        return getLocalDateString(d);
      }
      return '';
    })();
    return sessions
      .filter((s) => {
        if (subjectFilter !== 'all' && s.subjectId !== subjectFilter) {
          return false;
        }
        if (modeFilter !== 'all' && s.mode !== modeFilter) {
          return false;
        }
        if (minDate && s.studyDate < minDate) {
          return false;
        }
        if (!q) return true;
        return (
          s.subjectName.toLowerCase().includes(q) ||
          s.goalNote.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.studyDate.localeCompare(a.studyDate));
  }, [sessions, subjectFilter, modeFilter, dateFilter, searchQuery]);

  const modeLabel = (m: FocusMode): string => {
    if (lang === 'ar') {
      if (m === 'pomodoro') return 'بومودورو';
      if (m === 'deep') return 'عميق';
      if (m === 'sprint') return 'سباق';
      return 'استراحة/يدوي';
    }
    if (m === 'pomodoro') return 'Pomodoro';
    if (m === 'deep') return 'Deep';
    if (m === 'sprint') return 'Sprint';
    return 'Break/Manual';
  };

  const visibleSessions = useMemo(
    () => (showAllSessions ? filteredSessions : filteredSessions.slice(0, 15)),
    [filteredSessions, showAllSessions]
  );

  const totalFilteredMinutes = useMemo(
    () => filteredSessions.reduce((acc, s) => acc + s.durationMinutes, 0),
    [filteredSessions]
  );

  return (
    <section className="space-y-8">
      {/* Live Study Hall (Multi-User Real-Time Presence) */}
      <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.liveStudyHallTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.liveStudyHallSubtitle}
            </p>
          </div>
          {isSignedIn && (
            <div className="inline-flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {focusingCount} {t.statusFocusing}
              </span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <span className="inline-flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400">
                <Users className="w-4 h-4" />
                <span>
                  {studyRooms.length} {t.learnersConnectedCount}
                </span>
              </span>
            </div>
          )}
        </div>

        {!isSignedIn ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            {t.noPeersYet}
          </p>
        ) : sortedStudyRooms.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            {t.noPeersYet}
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {sortedStudyRooms.map((peer) => {
              const isMe = peer.uid === currentUid;
              const isFocusing = peer.status === 'focusing';
              const cheersForPeer = studyCheers.filter(
                (c) => c.recipientUid === peer.uid
              );
              const myCheer = cheersForPeer.find(
                (c) => c.senderUid === currentUid
              );
              return (
                <div
                  key={peer.uid}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-2.5 transition-colors ${
                    isFocusing
                      ? 'border-emerald-500/50 bg-emerald-500/5 dark:bg-emerald-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/55'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {peer.displayName}
                        {isMe && (
                          <span className="ms-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                            · {t.youBadge}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 mt-1 truncate">
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {peer.subjectName || t.statusIdle}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                        isFocusing
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isFocusing
                            ? 'bg-emerald-500 animate-pulse'
                            : 'bg-slate-400 dark:bg-slate-500'
                        }`}
                      />
                      {isFocusing ? t.statusFocusing : t.statusIdle}
                    </span>
                  </div>

                  {/* Interactive Live Peer Cheers */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800/70">
                    <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {cheersForPeer.length} {t.cheersTodayCount}
                      {isMe && cheersForPeer.length > 0
                        ? ` (${cheersForPeer
                            .slice(0, 2)
                            .map((c) => c.senderName)
                            .join(', ')})`
                        : ''}
                    </span>

                    {!isMe && (
                      <div className="inline-flex items-center gap-1">
                        {(
                          [
                            {
                              type: 'fire' as CheerType,
                              label: t.cheerFireLabel,
                              icon: Flame,
                            },
                            {
                              type: 'clap' as CheerType,
                              label: t.cheerClapLabel,
                              icon: HeartHandshake,
                            },
                            {
                              type: 'star' as CheerType,
                              label: t.cheerStarLabel,
                              icon: Star,
                            },
                          ] as const
                        ).map(({ type, label, icon: Icon }) => {
                          const selected = myCheer?.cheerType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() =>
                                onSendCheer(peer.uid, peer.displayName, type)
                              }
                              aria-label={`${t.cheerBtnLabel}: ${label}`}
                              title={label}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500/60 hover:text-amber-600 dark:hover:text-amber-400'
                              }`}
                            >
                              <Icon className="w-3 h-3" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <span>
                      {t.todayProgress}: {peer.todayMinutes} {t.minsUnit}
                    </span>
                    <div className="flex items-center gap-2.5">
                      <span>
                        {peer.streakDays} {t.daysUnit}
                      </span>
                      {isAdmin && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenAdminCompose(peer.uid)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 font-sans font-semibold transition-colors cursor-pointer"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{t.adminMessageBtn}</span>
                          </button>
                          {!isMe && (
                            <button
                              type="button"
                              onClick={() => onOpenLiveCheckIn(peer.uid)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25 font-sans font-semibold transition-colors cursor-pointer"
                            >
                              <Camera className="w-3 h-3" />
                              <span>{t.liveCheckInBtn}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Aster Community Hub: Group Study Rooms, Peer Messages & Friend Duels */}
      <div id="aster-community-hub" className="scroll-mt-24">
        <CommunityHubSection
          lang={lang}
          isSignedIn={isSignedIn}
          isAdmin={isAdmin}
          currentUid={currentUid}
          activeSubTab={communitySubTab}
          onChangeSubTab={onChangeCommunitySubTab}
          studyRooms={studyRooms}
          leaderboard={leaderboard}
          groupRooms={groupRooms}
          activeGroupRoomId={activeGroupRoomId}
          onSelectGroupRoom={onSelectGroupRoom}
          activeRoomMembers={activeRoomMembers}
          activeRoomMessages={activeRoomMessages}
          onCreateGroupRoom={onCreateGroupRoom}
          onJoinGroupRoom={onJoinGroupRoom}
          onLeaveGroupRoom={onLeaveGroupRoom}
          onArchiveGroupRoom={onArchiveGroupRoom}
          onSendGroupRoomMessage={onSendGroupRoomMessage}
          onStartFocusingInRoom={onStartFocusingInRoom}
          directMessages={directMessages}
          selectedDmPeerUid={selectedDmPeerUid}
          onSelectDmPeer={onSelectDmPeer}
          onSendDirectMessage={onSendDirectMessage}
          onMarkDirectMessageRead={onMarkDirectMessageRead}
          friendChallenges={friendChallenges}
          onCreateFriendChallenge={onCreateFriendChallenge}
          onRespondFriendChallenge={onRespondFriendChallenge}
          onDeleteFriendChallenge={onDeleteFriendChallenge}
        />
      </div>

      {/* Global Leaderboard */}
      <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.leaderboardTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.leaderboardSubtitle}
            </p>
          </div>

          {isSignedIn && (
            <button
              type="button"
              onClick={onRefreshLeaderboard}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-violet-500/35 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-violet-500/15 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t.joinLeaderboardBtn}</span>
            </button>
          )}
        </div>

        {/* Elevated Olympic Top 3 Leaderboard Podium (2nd - 1st - 3rd) */}
        {leaderboard.length > 0 && (
          <div className="grid grid-cols-3 items-end gap-2.5 sm:gap-4 pt-3 pb-2">
            {[
              { rankIdx: 1, medal: '🥈', heightCls: 'min-h-[168px] sm:min-h-[196px]', boxCls: 'border-slate-400/45 bg-slate-100/80 dark:bg-[#1a243d]/80' },
              { rankIdx: 0, medal: '👑', heightCls: 'min-h-[205px] sm:min-h-[238px]', boxCls: 'border-amber-400/60 bg-gradient-to-b from-amber-500/20 via-amber-500/10 to-white/90 dark:from-[#54401c]/70 dark:to-[#1d2540]' },
              { rankIdx: 2, medal: '🥉', heightCls: 'min-h-[150px] sm:min-h-[176px]', boxCls: 'border-orange-500/40 bg-orange-500/10 dark:bg-[#231f2e]/80' },
            ].map(({ rankIdx, medal, heightCls, boxCls }) => {
              const top = leaderboard[rankIdx];
              if (!top) return <div key={rankIdx} className="hidden sm:block" />;
              const isTopFocusing = focusingUidSet.has(top.uid);
              const isFirst = rankIdx === 0;
              const topRank = getScholarRank(top.totalMinutes);
              const topXp = computeStudyXp({
                uid: top.uid,
                displayName: top.displayName,
                preferredLang: lang,
                dailyGoalMinutes: 120,
                totalMinutes: top.totalMinutes,
                stars: top.stars,
                streakDays: top.streakDays,
                lastStudyDate: '',
              });
              return (
                <div
                  key={top.uid}
                  className={`rounded-2xl border p-3 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 transition-transform hover:-translate-y-1 ${heightCls} ${boxCls}`}
                >
                  <div className={isFirst ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}>
                    {medal}
                  </div>
                  <div className="flex items-center justify-center gap-1.5 max-w-full">
                    {isTopFocusing && (
                      <span
                        className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"
                        title={t.statusFocusing}
                      />
                    )}
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                      {top.displayName}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    Lv.{topRank.level} · {top.stars} ★
                  </div>
                  <div
                    className={`mt-1 font-mono font-extrabold tabular-nums ${
                      isFirst
                        ? 'text-base sm:text-xl text-amber-600 dark:text-[#f7d47a]'
                        : 'text-sm sm:text-base text-violet-600 dark:text-cyan-300'
                    }`}
                  >
                    {topXp.toLocaleString()} XP
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 hidden sm:block">
                    {(top.totalMinutes / 60).toFixed(1)} {t.hoursUnit} · {top.streakDays} {t.daysUnit}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-start border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pe-4">{t.rankCol}</th>
                <th className="py-2.5 pe-4">{t.learnerCol}</th>
                <th className="py-2.5 pe-4 hidden md:table-cell text-end">
                  {lang === 'ar' ? 'المستوى / XP' : 'Level / XP'}
                </th>
                <th className="py-2.5 pe-4 text-end">{t.streakCol}</th>
                <th className="py-2.5 pe-4 text-end">{t.focusTimeCol}</th>
                <th className="py-2.5 text-end">{t.starsCol}</th>
                {isAdmin && <th className="py-2.5 ps-4 text-end">{t.adminMessageBtn}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {leaderboard.map((entry, idx) => {
                const isMe = entry.uid === currentUid;
                const isEntryFocusing = focusingUidSet.has(entry.uid);
                const entryRank = getScholarRank(entry.totalMinutes);
                const entryXp = computeStudyXp({
                  uid: entry.uid,
                  displayName: entry.displayName,
                  preferredLang: lang,
                  dailyGoalMinutes: 120,
                  totalMinutes: entry.totalMinutes,
                  stars: entry.stars,
                  streakDays: entry.streakDays,
                  lastStudyDate: '',
                });
                return (
                  <tr
                    key={entry.uid}
                    className={
                      isMe
                        ? 'bg-amber-500/5 dark:bg-amber-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                    }
                  >
                    <td className="py-3 pe-4 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300">
                      #{idx + 1}
                    </td>
                    <td className="py-3 pe-4 font-medium text-slate-900 dark:text-slate-100">
                      <div className="inline-flex items-center gap-2">
                        {isEntryFocusing && (
                          <span
                            className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0"
                            title={t.statusFocusing}
                          />
                        )}
                        <span>{entry.displayName}</span>
                        {isMe && (
                          <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                            · {t.youBadge}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pe-4 hidden md:table-cell text-end font-mono tabular-nums text-xs text-violet-600 dark:text-cyan-400 whitespace-nowrap">
                      Lv.{entryRank.level} · {entryXp.toLocaleString()} XP
                    </td>
                    <td className="py-3 pe-4 text-end font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {entry.streakDays} {t.daysUnit}
                    </td>
                    <td className="py-3 pe-4 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      <div>
                        {(entry.totalMinutes / 60).toFixed(1)} {t.hoursUnit}
                      </div>
                      {isAdmin && (
                        <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                          {entry.totalMinutes} {t.minsUnit}
                        </div>
                      )}
                    </td>
                    <td className="py-3 text-end font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                      {entry.stars}
                    </td>
                    {isAdmin && (
                      <td className="py-3 ps-4 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenAdminCompose(entry.uid)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <MessageSquare className="w-3 h-3" />
                            <span>{t.adminMessageBtn}</span>
                          </button>
                          {!isMe && (
                            <button
                              type="button"
                              onClick={() => onOpenLiveCheckIn(entry.uid)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <Camera className="w-3 h-3" />
                              <span>{t.liveCheckInBtn}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Received Admin Reminders Archive (Only shown to a student if they received messages) */}
      {isSignedIn && receivedAdminMessages.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131A2A] p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="w-5 h-5 text-amber-500 shrink-0" />
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.coachMessagesInboxTitle}
            </h2>
          </div>
          <div className="space-y-2.5">
            {receivedAdminMessages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                  msg.read
                    ? 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40'
                    : 'border-amber-500/50 bg-amber-500/10'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    {msg.senderName}
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-100 break-words">
                    {msg.message}
                  </p>
                </div>
                {!msg.read && (
                  <button
                    type="button"
                    onClick={() => onMarkAdminMessageRead(msg.id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer shrink-0"
                  >
                    {t.coachMessageDismissBtn}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Champion Standings & Past Winners (+10 Stars) */}
      <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 dark:text-amber-400 shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t.weeklyChampionTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.weeklyChampionSubtitle}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
            <Award className="w-3.5 h-3.5" />
            <span>
              {formatWeekRangeLabel(currentWeekId, lang)} · +{WEEKLY_WINNER_BONUS_STARS}{' '}
              {t.starsUnit}
            </span>
          </div>
        </div>

        {/* This Week's Live Top Studiers */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {t.thisWeekStandingsTitle}
          </h3>
          {weeklyScores.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
              {t.noWeeklyScoresEmpty}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {weeklyScores.slice(0, 6).map((entry, idx) => {
                const isMe = entry.uid === currentUid;
                const isFirst = idx === 0;
                return (
                  <div
                    key={entry.uid}
                    className={`rounded-lg border p-3.5 flex items-center justify-between gap-3 ${
                      isFirst
                        ? 'border-amber-500/50 bg-amber-500/10 dark:bg-amber-500/10'
                        : isMe
                          ? 'border-sky-500/40 bg-sky-500/5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`font-mono tabular-nums text-xs font-bold ${
                          isFirst
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {entry.displayName}
                        {isMe && (
                          <span className="ml-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                            · {t.youBadge}
                          </span>
                        )}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                      {entry.minutes} {t.minsUnit}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Completed Weeks Winners Table */}
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            {t.weeklyWinnersTableTitle}
          </h3>
          {weeklyWinners.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-3">
              {t.noWeeklyWinnersEmpty}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pe-4">{t.weekCol}</th>
                    <th className="py-2.5 pe-4">{t.winnerCol}</th>
                    <th className="py-2.5 pe-4 text-end">{t.weeklyMinutesCol}</th>
                    <th className="py-2.5 pe-4 text-end">{t.weeklyRewardCol}</th>
                    <th className="py-2.5 text-end">{t.weeklyStatusCol}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {weeklyWinners.map((winner) => {
                    const isMe = winner.winnerUid === currentUid;
                    return (
                      <tr
                        key={winner.weekId}
                        className={
                          isMe
                            ? 'bg-amber-500/5 dark:bg-amber-500/10'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                        }
                      >
                        <td className="py-3 pe-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {formatWeekRangeLabel(winner.weekId, lang)}
                        </td>
                        <td className="py-3 pe-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{winner.winnerName}</span>
                            {isMe && (
                              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                                · {t.youBadge}
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="py-3 pe-4 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {winner.minutes} {t.minsUnit}
                        </td>
                        <td className="py-3 pe-4 text-end font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                          +{winner.rewardStars} {t.starsUnit}
                        </td>
                        <td className="py-3 text-end text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              winner.claimed
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }
                          >
                            {winner.claimed ? t.weeklyClaimedLabel : t.weeklyPendingLabel}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Subject Focus Breakdown */}
      {subjects.length > 0 && (
        <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {lang === 'ar' ? 'توزيع دقائق المذاكرة حسب المادة' : 'Subject Focus Breakdown'}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {totalProfileMinutes} {t.minsUnit} {lang === 'ar' ? 'إجمالي' : 'total'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((sub) => {
              const target = Math.max(1, Math.round(sub.targetMinutesPerWeek || 60));
              const done = Math.max(0, Math.round(sub.completedMinutes || 0));
              const pct = Math.min(100, Math.round((done / target) * 100));
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {sub.name}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 shrink-0">
                      {done} / {target} {t.minsUnit} ({pct}%)
                    </span>
                  </div>
                  <div className="aster-progress">
                    <div
                      className="aster-progress-fill"
                      style={{ width: `${Math.max(pct > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7-Day Cadence Bar Chart */}
      <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.weeklyCadenceTitle}
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {t.todayProgress}: {todayMinutes} {t.minsUnit} · {t.dailyGoalLabel}: {dailyGoalMinutes} {t.minsUnit}
          </span>
        </div>

        <div className="relative h-48 pt-6 flex items-end gap-3 sm:gap-5">
          <div
            className="absolute inset-x-0 border-t border-dashed border-cyan-500/60 pointer-events-none"
            style={{
              bottom: `${Math.min(
                92,
                Math.round((dailyGoalMinutes / maxMinutes) * 100)
              )}%`,
            }}
          />
          {weeklyBars.map((bar) => {
            const heightPct = Math.round((bar.minutes / maxMinutes) * 100);
            const metGoal = bar.minutes >= dailyGoalMinutes;
            return (
              <div
                key={bar.date}
                className="flex-1 h-full flex flex-col items-center justify-end gap-2"
              >
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {bar.minutes}
                </span>
                <div className="w-full max-w-[44px] h-28 bg-slate-100 dark:bg-[#26314b] rounded-t-lg flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-t-lg transition-[height] duration-500 ${
                      metGoal
                        ? 'bg-gradient-to-t from-amber-500 to-yellow-300'
                        : 'bg-gradient-to-t from-violet-600 to-cyan-400'
                    }`}
                    style={{ height: `${Math.max(4, heightPct)}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {bar.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Session Ledger */}
      <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.historyTitle}
          </h2>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {filteredSessions.length} {t.sessionsCountLabel} · {totalFilteredMinutes} {t.minsUnit}
            <span className="mx-1.5 opacity-50">|</span>
            {t.totalFocus}: {totalProfileMinutes} {t.minsUnit}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowAllSessions(false);
              }}
              placeholder={t.searchSessionsPlaceholder}
              className="w-full ps-9 pe-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setShowAllSessions(false);
            }}
            aria-label={t.selectSubject}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            <option value="all">{t.allSubjects}</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.name}
              </option>
            ))}
          </select>

          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as 'all' | FocusMode);
              setShowAllSessions(false);
            }}
            aria-label={lang === 'ar' ? 'نوع الجلسة' : 'Session mode'}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            <option value="all">{lang === 'ar' ? 'كل الأنواع' : 'All modes'}</option>
            <option value="pomodoro">{lang === 'ar' ? 'بومودورو' : 'Pomodoro'}</option>
            <option value="deep">{lang === 'ar' ? 'تركيز عميق' : 'Deep Focus'}</option>
            <option value="sprint">{lang === 'ar' ? 'سباق تركيز' : 'Sprint'}</option>
            <option value="manual">{lang === 'ar' ? 'استراحة/يدوي' : 'Break/Manual'}</option>
          </select>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800">
            {(
              [
                { id: 'all', label: lang === 'ar' ? 'الكل' : 'All' },
                { id: 'today', label: lang === 'ar' ? 'اليوم' : 'Today' },
                { id: '7d', label: lang === 'ar' ? '7 أيام' : '7d' },
                { id: '30d', label: lang === 'ar' ? '30 يوم' : '30d' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDateFilter(opt.id);
                  setShowAllSessions(false);
                }}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  dateFilter === opt.id
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSessions.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            {t.noSessionsEmpty}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pe-4">{t.studyDateLabel}</th>
                    <th className="py-2.5 pe-4">{t.selectSubject}</th>
                    <th className="py-2.5 pe-4 hidden sm:table-cell">
                      {lang === 'ar' ? 'النوع' : 'Mode'}
                    </th>
                    <th className="py-2.5 pe-4">{t.goalNoteLabel}</th>
                    <th className="py-2.5 pe-4 text-end">
                      {t.durationMinutesLabel}
                    </th>
                    <th className="py-2.5 pe-4 text-end">{t.starsCol}</th>
                    <th className="py-2.5 text-end" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {visibleSessions.map((ses) => (
                    <tr
                      key={ses.id}
                      className="hover:bg-slate-50 dark:hover:bg-violet-500/5 transition-colors"
                    >
                      <td className="py-3 pe-4 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {ses.studyDate}
                      </td>
                      <td className="py-3 pe-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {ses.subjectName}
                      </td>
                      <td className="py-3 pe-4 hidden sm:table-cell text-xs text-violet-600 dark:text-cyan-400 whitespace-nowrap">
                        {modeLabel(ses.mode)}
                      </td>
                      <td className="py-3 pe-4 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                        {ses.goalNote || '—'}
                      </td>
                      <td className="py-3 pe-4 text-end font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {ses.durationMinutes} {t.minsUnit}
                      </td>
                      <td className="py-3 pe-4 text-end font-mono tabular-nums text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        +{ses.starsEarned}
                      </td>
                      <td className="py-3 text-end">
                        <button
                          type="button"
                          onClick={() => onDeleteSession(ses.id)}
                          aria-label={t.deleteBtn}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredSessions.length > 15 && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllSessions((prev) => !prev)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-violet-500/35 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-violet-500/15 transition-colors cursor-pointer"
                >
                  {showAllSessions
                    ? lang === 'ar'
                      ? 'عرض أحدث 15 جلسة فقط'
                      : 'Show latest 15 sessions'
                    : lang === 'ar'
                      ? `عرض الكل (${filteredSessions.length} جلسة)`
                      : `Show all (${filteredSessions.length} sessions)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
