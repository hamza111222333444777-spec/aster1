import {
  Award,
  BookOpen,
  Bot,
  Coffee,
  Compass,
  Flame,
  Home,
  MessageCircle,
  Orbit,
  Palette,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { Dictionary } from '../i18n';
import { CommunitySubTab, Lang, NavTab, UserProfile } from '../types';
import { computeStudyXp, getScholarRank } from '../utils/scholarRank';

interface AppSidebarProps {
  t: Dictionary;
  lang: Lang;
  activeTab: NavTab;
  communitySubTab: CommunitySubTab;
  profile: UserProfile;
  unreadCount: number;
  avatarEmoji: string;
  onSelectTab: (tab: NavTab) => void;
  onOpenCommunitySection: (subTab: CommunitySubTab) => void;
  onJumpToAchievements: () => void;
  onOpenAvatarStudio: () => void;
}

export function AppSidebar({
  t,
  lang,
  activeTab,
  communitySubTab,
  profile,
  unreadCount,
  avatarEmoji,
  onSelectTab,
  onOpenCommunitySection,
  onJumpToAchievements,
  onOpenAvatarStudio,
}: AppSidebarProps) {
  const ar = lang === 'ar';
  const rank = getScholarRank(profile.totalMinutes);
  const xp = computeStudyXp(profile);
  const avatarInitial = (profile.displayName.trim().charAt(0) || 'A').toUpperCase();

  const groups: {
    title: string;
    items: {
      id: string;
      label: string;
      subtitle: string;
      icon: typeof Home;
      iconTone: string;
      active: boolean;
      badge?: string | number;
      isNew?: boolean;
      onClick: () => void;
    }[];
  }[] = [
    {
      title: ar ? 'الأساسي' : 'STUDY',
      items: [
        {
          id: 'arena',
          label: t.navArena,
          subtitle: ar ? 'المؤقت والملخص' : 'Overview & timer',
          icon: Home,
          iconTone: 'bg-violet-500/15 text-violet-500 dark:text-violet-300',
          active: activeTab === 'arena',
          onClick: () => onSelectTab('arena'),
        },
        {
          id: 'subjects',
          label: t.navSubjects,
          subtitle: ar ? 'المواد والأهداف' : 'Track subjects',
          icon: BookOpen,
          iconTone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
          active: activeTab === 'subjects',
          onClick: () => onSelectTab('subjects'),
        },
        {
          id: 'challenges',
          label: t.navChallenges,
          subtitle: ar ? 'تحديات خفيفة + XP' : 'Quick goals + XP',
          icon: Target,
          iconTone: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
          active: activeTab === 'challenges',
          onClick: () => onSelectTab('challenges'),
        },
        {
          id: 'coach',
          label: t.navCoach,
          subtitle: ar ? 'شرح واختبارات ذكية' : 'AI study helper',
          icon: Bot,
          iconTone: 'bg-purple-500/15 text-purple-600 dark:text-purple-300',
          active: activeTab === 'coach',
          onClick: () => onSelectTab('coach'),
        },
      ],
    },
    {
      title: ar ? 'العوالم' : 'EXPLORE',
      items: [
        {
          id: 'universe',
          label: t.navUniverse,
          subtitle: ar ? '5 عوالم بالـ XP' : '5 XP worlds',
          icon: Orbit,
          iconTone: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-300',
          active: activeTab === 'universe',
          onClick: () => onSelectTab('universe'),
        },
        {
          id: 'expansion',
          label: t.navExpansion,
          subtitle: ar ? 'المجرة والمعارك والفصل' : 'Galaxy, battles & rooms',
          icon: Compass,
          iconTone: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300',
          active: activeTab === 'expansion',
          isNew: true,
          onClick: () => onSelectTab('expansion'),
        },
      ],
    },
    {
      title: ar ? 'المجتمع والراحة' : 'COMMUNITY',
      items: [
        {
          id: 'history',
          label: ar ? 'المجتمع والسجل' : 'Study Groups',
          subtitle: ar ? 'المتصدرون والسجل' : 'Leaderboard & log',
          icon: Users,
          iconTone: 'bg-pink-500/15 text-pink-600 dark:text-pink-400',
          active: activeTab === 'history' && communitySubTab !== 'messages',
          onClick: () => onSelectTab('history'),
        },
        {
          id: 'messages',
          label: ar ? 'الرسائل' : 'Messages',
          subtitle: ar ? 'التنبيهات والدردشة' : 'Alerts & chats',
          icon: MessageCircle,
          iconTone: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
          active: activeTab === 'history' && communitySubTab === 'messages',
          badge: unreadCount > 0 ? (unreadCount > 9 ? '9+' : unreadCount) : undefined,
          onClick: () => onOpenCommunitySection('messages'),
        },
        {
          id: 'break',
          label: t.navBreak,
          subtitle: ar ? 'راحة وتجديد طاقة' : 'Recharge & reset',
          icon: Coffee,
          iconTone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
          active: activeTab === 'break',
          onClick: () => onSelectTab('break'),
        },
      ],
    },
  ];

  // Keep prop referenced cleanly for compatibility
  void onJumpToAchievements;
  void Award;

  return (
    <aside
      aria-label={ar ? 'القائمة الجانبية' : 'Sidebar Navigation'}
      className="aster-sidebar hidden lg:flex lg:flex-col lg:w-[264px] shrink-0 sticky top-0 h-screen border-e border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0f0e21]/92 backdrop-blur-xl px-4 py-5 z-20"
    >
      {/* Brand Header */}
      <button
        type="button"
        onClick={() => onSelectTab('arena')}
        className="flex items-center gap-3 px-2 mb-5 text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded-xl"
      >
        <span className="w-10 h-10 rounded-xl aster-level-orb text-white flex items-center justify-center shrink-0">
          <Sparkles className="w-5 h-5" strokeWidth={2.2} />
        </span>
        <div className="min-w-0">
          <div className="font-display text-lg font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white truncate">
            {ar ? 'أستر برو' : 'Aster Pro'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
            {ar ? 'منصة المذاكرة الذكية' : 'Smart Study Platform'}
          </div>
        </div>
      </button>

      {/* Organized Navigation Groups */}
      <div className="flex-1 overflow-y-auto space-y-5 pe-0.5">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-2xl text-start transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 ${
                    item.active
                      ? 'aster-nav-active'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        item.active ? 'bg-white/22 text-white' : item.iconTone
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={2.1} />
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-[13px] font-bold leading-tight truncate ${
                          item.active ? 'text-white' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.label}
                      </span>
                      <span
                        className={`block text-[10.5px] leading-tight mt-0.5 truncate ${
                          item.active
                            ? 'text-white/80'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {item.subtitle}
                      </span>
                    </span>
                  </span>

                  {item.badge !== undefined ? (
                    <span
                      className={`font-mono text-[10px] font-bold tabular-nums shrink-0 px-1.5 py-0.5 rounded-full ${
                        item.active
                          ? 'bg-white/25 text-white'
                          : 'bg-rose-500 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : item.isNew && !item.active ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 shrink-0">
                      {ar ? 'جديد' : 'New'}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Bottom Pinned User Profile Card (opens Avatar Studio) */}
      <button
        type="button"
        onClick={onOpenAvatarStudio}
        title={ar ? 'تخصيص الشخصية والألوان' : 'Customize avatar & theme'}
        className="mt-4 w-full text-start rounded-2xl p-3 border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-[var(--aster-accent-1)]/60 transition-all cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full aster-level-orb text-white font-display text-base font-extrabold flex items-center justify-center shrink-0">
            {avatarEmoji || avatarInitial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {profile.displayName}
            </div>
            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
              {ar ? `مستوى ${rank.level}` : `Lv ${rank.level}`} · {xp.toLocaleString()} XP
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold text-amber-500 tabular-nums shrink-0">
            <Flame className="w-3.5 h-3.5" />
            {profile.streakDays}
            <Palette className="w-3.5 h-3.5 text-slate-400" />
          </span>
        </div>
      </button>
    </aside>
  );
}
