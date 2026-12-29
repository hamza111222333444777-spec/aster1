import { useState } from 'react';
import { CheckCircle2, Plus, Trash2, Users } from 'lucide-react';
import { Dictionary } from '../i18n';
import {
  PERSONAL_CHALLENGE_REWARD_STARS,
  getFutureDateString,
} from '../services/studyStore';
import {
  Challenge,
  ChallengeMetric,
  CommunityChallenge,
  CommunityParticipant,
} from '../types';

interface ChallengesViewProps {
  t: Dictionary;
  currentUid: string;
  isSignedIn: boolean;
  challenges: Challenge[];
  communityChallenges: CommunityChallenge[];
  communityParticipants: Record<string, CommunityParticipant[]>;
  onCreateChallenge: (input: {
    title: string;
    metricType: ChallengeMetric;
    targetValue: number;
    dueDate: string;
  }) => void;
  onDeleteChallenge: (challengeId: string) => void;
  onCreateCommunityChallenge: (input: {
    title: string;
    metricType: 'minutes' | 'sessions';
    targetValue: number;
    dueDate: string;
  }) => void;
  onJoinCommunityChallenge: (challengeId: string) => void;
  onDeleteCommunityChallenge: (challengeId: string) => void;
}

export function ChallengesView({
  t,
  currentUid,
  isSignedIn,
  challenges,
  communityChallenges,
  communityParticipants,
  onCreateChallenge,
  onDeleteChallenge,
  onCreateCommunityChallenge,
  onJoinCommunityChallenge,
  onDeleteCommunityChallenge,
}: ChallengesViewProps) {
  const [showPersonalModal, setShowPersonalModal] = useState(false);
  const [title, setTitle] = useState('');
  const [metricType, setMetricType] = useState<ChallengeMetric>('minutes');
  const [targetValue, setTargetValue] = useState('180');
  const [dueDate, setDueDate] = useState(getFutureDateString(7));

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupTitle, setGroupTitle] = useState('');
  const [groupMetric, setGroupMetric] = useState<'minutes' | 'sessions'>(
    'minutes'
  );
  const [groupTarget, setGroupTarget] = useState('1000');
  const [groupDueDate, setGroupDueDate] = useState(getFutureDateString(14));

  const metricLabel = (m: ChallengeMetric) => {
    if (m === 'minutes') return t.minsUnit;
    if (m === 'sessions') return t.metricSessions;
    return t.daysUnit;
  };

  const handlePersonalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onCreateChallenge({
      title: title.trim(),
      metricType,
      targetValue: Math.min(10000, Math.max(1, parseInt(targetValue, 10) || 100)),
      dueDate,
    });
    setTitle('');
    setMetricType('minutes');
    setTargetValue('180');
    setDueDate(getFutureDateString(7));
    setShowPersonalModal(false);
  };

  const handleGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupTitle.trim()) return;
    onCreateCommunityChallenge({
      title: groupTitle.trim(),
      metricType: groupMetric,
      targetValue: Math.min(
        1000000,
        Math.max(1, parseInt(groupTarget, 10) || 500)
      ),
      dueDate: groupDueDate,
    });
    setGroupTitle('');
    setGroupMetric('minutes');
    setGroupTarget('1000');
    setGroupDueDate(getFutureDateString(14));
    setShowGroupModal(false);
  };

  return (
    <section className="space-y-10">
      {/* Shared Community Challenges */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {t.communityChallengesTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t.communityChallengesSubtitle}
            </p>
          </div>
          {isSignedIn && (
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              className="aster-btn-pro inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{t.newCommunityChallengeBtn}</span>
            </button>
          )}
        </div>

        {!isSignedIn ? (
          <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-8 text-center">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.signInToConnectPrompt}
            </p>
          </div>
        ) : communityChallenges.length === 0 ? (
          <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-8 text-center">
            <button
              type="button"
              onClick={() => setShowGroupModal(true)}
              className="aster-btn-pro px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer"
            >
              {t.newCommunityChallengeBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {communityChallenges.map((comm) => {
              const parts = communityParticipants[comm.id] || [];
              const collectiveTotal = parts.reduce(
                (sum, p) =>
                  sum +
                  (comm.metricType === 'minutes'
                    ? p.contributionMinutes
                    : p.contributionSessions),
                0
              );
              const pct = Math.min(
                100,
                Math.round(
                  (collectiveTotal / Math.max(1, comm.targetValue)) * 100
                )
              );
              const hasJoined = parts.some((p) => p.uid === currentUid);
              const isCreator = comm.creatorId === currentUid;

              return (
                <div
                  key={comm.id}
                  className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {comm.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          <span>
                            {t.createdByLabel}: {comm.creatorName}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {parts.length} {t.participantsLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {comm.dueDate}
                          </span>
                        </div>
                      </div>
                      {isCreator && (
                        <button
                          type="button"
                          onClick={() => onDeleteCommunityChallenge(comm.id)}
                          aria-label={`${t.deleteBtn} ${comm.title}`}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {collectiveTotal} / {comm.targetValue}{' '}
                          {metricLabel(comm.metricType)}
                        </span>
                        <span className="font-mono tabular-nums font-medium text-amber-600 dark:text-amber-400">
                          {pct}%
                        </span>
                      </div>
                      <div className="w-full aster-progress bg-slate-200 dark:bg-[#26314b]">
                        <div
                          className="aster-progress-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {parts.length > 0 && (
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {parts
                          .slice(0, 4)
                          .map(
                            (p) =>
                              `${p.displayName} (${
                                comm.metricType === 'minutes'
                                  ? p.contributionMinutes
                                  : p.contributionSessions
                              })`
                          )
                          .join(' · ')}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {hasJoined ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <Users className="w-3.5 h-3.5" />
                        <span>{t.joinedLabel}</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onJoinCommunityChallenge(comm.id)}
                        className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        {t.joinChallengeBtn}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Personal Challenges */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {t.challengesTitle}
          </h2>
          <button
            type="button"
            onClick={() => setShowPersonalModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t.addChallengeBtn}</span>
          </button>
        </div>

        {challenges.length === 0 ? (
          <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-10 text-center space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              {t.noChallengesEmpty}
            </p>
            <button
              type="button"
              onClick={() => setShowPersonalModal(true)}
              className="aster-btn-pro px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer"
            >
              {t.addChallengeBtn}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {challenges.map((chal) => {
              const pct = Math.min(
                100,
                Math.round(
                  (chal.currentValue / Math.max(1, chal.targetValue)) * 100
                )
              );
              const isCompleted = chal.status === 'completed';

              return (
                <div
                  key={chal.id}
                  className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {chal.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                          <span
                            className={
                              isCompleted
                                ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                                : 'text-amber-600 dark:text-amber-400 font-medium'
                            }
                          >
                            {isCompleted ? t.statusCompleted : t.statusActive}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {chal.dueDate}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums font-semibold text-violet-600 dark:text-violet-300">
                            +{chal.rewardStars} {t.starsUnit}
                            {chal.rewardStars >= 20
                              ? ` · +${Math.floor(chal.rewardStars / 20) * 500} XP`
                              : ''}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onDeleteChallenge(chal.id)}
                        aria-label={`${t.deleteBtn} ${chal.title}`}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {chal.currentValue} / {chal.targetValue}{' '}
                          {metricLabel(chal.metricType)}
                        </span>
                        <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                          {pct}%
                        </span>
                      </div>
                      <div className="w-full aster-progress bg-slate-200 dark:bg-[#26314b]">
                        <div
                          className={
                            isCompleted
                              ? 'h-full rounded-full bg-emerald-500 transition-[width] duration-300'
                              : 'aster-progress-fill'
                          }
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-2 border-t border-slate-100 dark:border-slate-800/80">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.statusCompleted}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {t.autoProgressNote}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New Group Community Challenge Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-violet-500/30 bg-white dark:bg-[#121a30] p-6 space-y-5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.newCommunityChallengeBtn}
            </h3>
            <form onSubmit={handleGroupSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.challengeTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={groupTitle}
                  onChange={(e) => setGroupTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {t.metricTypeLabel}
                  </label>
                  <select
                    value={groupMetric}
                    onChange={(e) =>
                      setGroupMetric(e.target.value as 'minutes' | 'sessions')
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="minutes">{t.metricMinutes}</option>
                    <option value="sessions">{t.metricSessions}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {t.targetValueLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000000}
                    value={groupTarget}
                    onChange={(e) => setGroupTarget(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.dueDateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={groupDueDate}
                  onChange={(e) => setGroupDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGroupModal(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {t.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Personal Challenge Modal */}
      {showPersonalModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-violet-500/30 bg-white dark:bg-[#121a30] p-6 space-y-5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.addChallengeBtn}
            </h3>
            <form onSubmit={handlePersonalSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.challengeTitleLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {t.metricTypeLabel}
                  </label>
                  <select
                    value={metricType}
                    onChange={(e) =>
                      setMetricType(e.target.value as ChallengeMetric)
                    }
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  >
                    <option value="minutes">{t.metricMinutes}</option>
                    <option value="sessions">{t.metricSessions}</option>
                    <option value="streak">{t.metricStreak}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {t.targetValueLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={targetValue}
                    onChange={(e) => setTargetValue(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.dueDateLabel}
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center justify-between">
                <span>{t.autoRewardNote}</span>
                <span className="font-mono tabular-nums font-semibold">
                  +{PERSONAL_CHALLENGE_REWARD_STARS} {t.starsUnit} · +500 XP
                </span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPersonalModal(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {t.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
