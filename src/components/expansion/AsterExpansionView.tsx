import { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Lock, Sparkles } from 'lucide-react';
import {
  ExpansionSubTab,
  GroupStudyRoom,
  Lang,
  LeaderboardEntry,
  NavTab,
  StudyRoomEntry,
  StudySession,
  Subject,
  UserProfile,
} from '../../types';
import {
  ASTER_UNIVERSE_WORLDS,
  getNextLockedWorld,
  getUnlockedWorldsCount,
} from '../../utils/asterUniverse';
import {
  computeStudyXp,
  getScholarRank,
  SCHOLAR_RANKS,
} from '../../utils/scholarRank';
import { AsterCampusSection } from './AsterCampusSection';
import { BossChallengesSection } from './BossChallengesSection';
import { GuildsSection } from './GuildsSection';
import { HologramClassroomSection } from './HologramClassroomSection';
import { KnowledgeGalaxySection } from './KnowledgeGalaxySection';
import { LearningDnaSection } from './LearningDnaSection';
import { SmartNotesSection } from './SmartNotesSection';
import { StudyPlannerSection } from './StudyPlannerSection';
import { VoiceTutorSection } from './VoiceTutorSection';
import { WorldEventsSection } from './WorldEventsSection';

interface AsterExpansionViewProps {
  lang: Lang;
  activeSubTab: ExpansionSubTab;
  onChangeSubTab: (sub: ExpansionSubTab) => void;
  profile: UserProfile;
  subjects: Subject[];
  sessions: StudySession[];
  weeklyMinutes: number;
  groupRooms: GroupStudyRoom[];
  studyRooms: StudyRoomEntry[];
  leaderboard: LeaderboardEntry[];
  isSignedIn: boolean;
  soundEnabled: boolean;
  onFocusSubject: (subjectId: string) => void;
  onAskTutor?: (prompt: string) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenCommunityRooms: () => void;
}

interface ExpansionGroup {
  id: string;
  emoji: string;
  labelEn: string;
  labelAr: string;
  tabs: {
    id: ExpansionSubTab;
    emoji: string;
    labelEn: string;
    labelAr: string;
  }[];
}

const EXPANSION_GROUPS: ExpansionGroup[] = [
  {
    id: 'progress',
    emoji: '🌌',
    labelEn: 'Galaxy & Tools',
    labelAr: 'المجرة والأدوات',
    tabs: [
      { id: 'galaxy', emoji: '🌌', labelEn: 'Knowledge Galaxy', labelAr: 'مجرة المواد' },
      { id: 'dna', emoji: '🧬', labelEn: 'Learning DNA', labelAr: 'خريطة تطوري' },
      { id: 'notes', emoji: '📒', labelEn: 'Smart Notes', labelAr: 'الملاحظات الذكية' },
      { id: 'planner', emoji: '📅', labelEn: 'Study Planner', labelAr: 'مخطط المذاكرة' },
    ],
  },
  {
    id: 'quests',
    emoji: '⚔️',
    labelEn: 'Challenges',
    labelAr: 'التحديات',
    tabs: [
      { id: 'boss', emoji: '🐉', labelEn: 'Boss Battles', labelAr: 'معارك الأسئلة' },
      { id: 'events', emoji: '🚀', labelEn: 'Weekly Events', labelAr: 'أحداث الأسبوع' },
    ],
  },
  {
    id: 'live',
    emoji: '🏫',
    labelEn: 'Campus & Live',
    labelAr: 'الحرم والتفاعل',
    tabs: [
      { id: 'campus', emoji: '🏫', labelEn: 'Aster Campus', labelAr: 'حرم أستر' },
      { id: 'voice', emoji: '🎙️', labelEn: 'Voice Tutor', labelAr: 'المدرس الصوتي' },
      { id: 'classroom', emoji: '🔮', labelEn: 'Classroom', labelAr: 'الفصل التفاعلي' },
      { id: 'guilds', emoji: '🛡️', labelEn: 'Guilds', labelAr: 'الفرق' },
    ],
  },
];

export function AsterExpansionView({
  lang,
  activeSubTab,
  onChangeSubTab,
  profile,
  subjects,
  sessions,
  weeklyMinutes,
  groupRooms,
  studyRooms,
  leaderboard,
  isSignedIn,
  soundEnabled,
  onFocusSubject,
  onAskTutor,
  onNavigate,
  onOpenCommunityRooms,
}: AsterExpansionViewProps) {
  const ar = lang === 'ar';
  const [levelsOpen, setLevelsOpen] = useState(true);
  const unifiedXp = computeStudyXp(profile);

  const scholarRank = getScholarRank(profile.totalMinutes);
  const unlockedWorlds = getUnlockedWorldsCount(unifiedXp);
  const nextWorld = getNextLockedWorld(unifiedXp);
  const prevWorldXp =
    unlockedWorlds > 0 ? ASTER_UNIVERSE_WORLDS[unlockedWorlds - 1].xpRequired : 0;
  const worldSpan = nextWorld ? Math.max(1, nextWorld.xpRequired - prevWorldXp) : 1;
  const worldProgressPct = nextWorld
    ? Math.min(100, Math.round(((unifiedXp - prevWorldXp) / worldSpan) * 100))
    : 100;

  const activeGroup =
    EXPANSION_GROUPS.find((g) => g.tabs.some((t) => t.id === activeSubTab)) ||
    EXPANSION_GROUPS[0];

  return (
    <section className="space-y-6 pb-8">
      {/* Clean Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {ar ? 'عالم أستر' : 'Aster World'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            {ar
              ? 'مرتّب في 3 أقسام بسيطة · كل 20 نجمة = 500 XP'
              : 'Organized into 3 clean spaces · Every 20 stars = 500 XP'}
          </p>
        </div>

        <div className="font-mono text-xs sm:text-sm font-bold tabular-nums px-4 py-2 rounded-2xl border border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-200">
          ⚡ {unifiedXp.toLocaleString()} XP · {profile.stars.toLocaleString()} ★
        </div>
      </div>

      {/* Restored Aster World Levels & Roadmap Card */}
      <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                {ar ? 'مستويات عالم أستر' : 'Aster World Levels'}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">
                {ar
                  ? `رتبة ${scholarRank.level}/6 · العوالم ${unlockedWorlds}/${ASTER_UNIVERSE_WORLDS.length}`
                  : `Rank ${scholarRank.level}/6 · Worlds ${unlockedWorlds}/${ASTER_UNIVERSE_WORLDS.length}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLevelsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-violet-400 transition-colors cursor-pointer"
          >
            <span>
              {levelsOpen
                ? ar
                  ? 'إخفاء'
                  : 'Hide'
                : ar
                  ? 'عرض المستويات'
                  : 'Show Levels'}
            </span>
            {levelsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {levelsOpen && (
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            {/* 1. Scholar Rank Levels (1–6) */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-3.5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {ar ? 'مستويات الطالب (1 – 6)' : 'Scholar Levels (1–6)'}
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {ar
                      ? `المستوى ${scholarRank.level} · ${scholarRank.titleAr}`
                      : `Level ${scholarRank.level} · ${scholarRank.titleEn}`}
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-violet-600 dark:text-violet-300">
                  {scholarRank.progressPct}%
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400 transition-all duration-500"
                  style={{ width: `${scholarRank.progressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {SCHOLAR_RANKS.map((rank) => {
                  const unlocked = profile.totalMinutes >= rank.minMinutes;
                  const current = rank.level === scholarRank.level;
                  return (
                    <div
                      key={rank.level}
                      className={`rounded-xl px-2 py-1.5 text-center border text-[10px] font-bold transition-colors ${
                        current
                          ? 'border-violet-500/60 bg-violet-500/15 text-violet-700 dark:text-violet-200'
                          : unlocked
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      <div className="font-mono leading-tight">Lv {rank.level}</div>
                      <div className="truncate mt-0.5">
                        {ar ? rank.titleAr : rank.titleEn}
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-auto">
                {scholarRank.nextMinutes !== null
                  ? ar
                    ? `باقي ${scholarRank.minutesRemaining.toLocaleString()} دقيقة للمستوى التالي`
                    : `${scholarRank.minutesRemaining.toLocaleString()} min to next level`
                  : ar
                    ? 'وصلت إلى أعلى رتبة في أستر!'
                    : 'You reached the top scholar rank!'}
              </p>
            </div>

            {/* 2. Aster Universe Worlds (1–5) */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-3.5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    {ar ? 'عوالم كون أستر (1 – 5)' : 'Aster Universe Worlds (1–5)'}
                  </div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white mt-0.5">
                    {ar
                      ? `مفتوح ${unlockedWorlds} من ${ASTER_UNIVERSE_WORLDS.length}`
                      : `${unlockedWorlds} / ${ASTER_UNIVERSE_WORLDS.length} Unlocked`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('universe')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-violet-600 dark:text-violet-300 hover:underline cursor-pointer shrink-0"
                >
                  <span>{ar ? 'الكون' : 'Universe'}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </button>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-violet-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${worldProgressPct}%` }}
                />
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {ASTER_UNIVERSE_WORLDS.map((world) => {
                  const unlocked = unifiedXp >= world.xpRequired;
                  return (
                    <button
                      key={world.id}
                      type="button"
                      onClick={() => onNavigate('universe')}
                      title={`${ar ? world.nameAr : world.nameEn} (${world.xpRequired.toLocaleString()} XP)`}
                      className={`rounded-xl py-2 px-1 flex flex-col items-center justify-center border transition-all cursor-pointer relative ${
                        unlocked
                          ? 'border-violet-500/40 bg-violet-500/12 text-slate-900 dark:text-white'
                          : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.02] text-slate-400 dark:text-slate-500 opacity-75'
                      }`}
                    >
                      {!unlocked && (
                        <Lock className="h-2.5 w-2.5 absolute top-1 end-1 opacity-70" />
                      )}
                      <span className="text-base leading-none">{world.icon}</span>
                      <span className="font-mono text-[9px] font-bold mt-1">
                        {world.xpRequired < 1000
                          ? world.xpRequired
                          : `${world.xpRequired / 1000}k`}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-auto">
                {nextWorld
                  ? ar
                    ? `باقي ${(nextWorld.xpRequired - unifiedXp).toLocaleString()} XP لفتح «${nextWorld.nameAr}»`
                    : `${(nextWorld.xpRequired - unifiedXp).toLocaleString()} XP to unlock ${nextWorld.nameEn}`
                  : ar
                    ? 'فتحت كل عوالم كون أستر الخمسة!'
                    : 'All 5 Aster Universe worlds unlocked!'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Step 1: 3 Calm Top-Level Groups */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {EXPANSION_GROUPS.map((group) => {
          const isActive = group.id === activeGroup.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onChangeSubTab(group.tabs[0].id)}
              className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold border transition-all cursor-pointer ${
                isActive
                  ? 'aster-nav-active border-transparent shadow-lg'
                  : 'border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] text-slate-700 dark:text-slate-200 hover:border-violet-400'
              }`}
            >
              <span className="text-base leading-none">{group.emoji}</span>
              <span className="truncate">{ar ? group.labelAr : group.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Step 2: Clean Compact Sub-Tabs for the Selected Group (2–3 items max) */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 dark:border-white/10 pb-3">
        {activeGroup.tabs.map((tab) => {
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-violet-500/15 text-violet-700 dark:text-violet-200 border border-violet-500/40'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.05] border border-transparent'
              }`}
            >
              <span>{tab.emoji}</span>
              <span>{ar ? tab.labelAr : tab.labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Active Sub-Section */}
      <div key={activeSubTab} className="aster-page-enter">
        {activeSubTab === 'galaxy' && (
          <KnowledgeGalaxySection
            lang={lang}
            subjects={subjects}
            onFocusSubject={onFocusSubject}
            onNavigate={onNavigate}
          />
        )}

        {activeSubTab === 'boss' && (
          <BossChallengesSection
            lang={lang}
            subjects={subjects}
            isSignedIn={isSignedIn}
            soundEnabled={soundEnabled}
          />
        )}

        {activeSubTab === 'voice' && (
          <VoiceTutorSection
            lang={lang}
            subjects={subjects}
            isSignedIn={isSignedIn}
          />
        )}

        {activeSubTab === 'guilds' && (
          <GuildsSection
            lang={lang}
            groupRooms={groupRooms}
            leaderboard={leaderboard}
            onOpenCommunityRooms={onOpenCommunityRooms}
          />
        )}

        {activeSubTab === 'classroom' && (
          <HologramClassroomSection lang={lang} studyRooms={studyRooms} />
        )}

        {activeSubTab === 'dna' && (
          <LearningDnaSection
            lang={lang}
            subjects={subjects}
            sessions={sessions}
            totalMinutes={profile.totalMinutes}
            streakDays={profile.streakDays}
            onFocusSubject={onFocusSubject}
            onAskTutor={onAskTutor}
          />
        )}

        {activeSubTab === 'events' && (
          <WorldEventsSection
            lang={lang}
            weeklyMinutes={weeklyMinutes}
            streakDays={profile.streakDays}
            sessionsCount={sessions.length}
            onNavigate={onNavigate}
          />
        )}

        {activeSubTab === 'notes' && (
          <SmartNotesSection
            lang={lang}
            uid={profile.uid}
            subjects={subjects}
            onAskTutor={onAskTutor}
          />
        )}

        {activeSubTab === 'planner' && (
          <StudyPlannerSection
            lang={lang}
            uid={profile.uid}
            subjects={subjects}
          />
        )}

        {activeSubTab === 'campus' && (
          <AsterCampusSection
            lang={lang}
            uid={profile.uid}
            unifiedXp={unifiedXp}
            stars={profile.stars}
            subjectsCount={subjects.length}
            studyRoomsCount={studyRooms.length}
            onChangeSubTab={onChangeSubTab}
            onNavigate={onNavigate}
          />
        )}
      </div>
    </section>
  );
}
