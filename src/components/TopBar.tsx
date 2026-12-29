import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  BookOpen,
  Bot,
  Coffee,
  Compass,
  Flame,
  Home,
  MessageCircle,
  MessageSquare,
  Moon,
  Orbit,
  Palette,
  Sparkles,
  Sun,
  Swords,
  Target,
  Users,
} from 'lucide-react';
import { Dictionary } from '../i18n';
import { AppNotificationItem, Lang, NavTab, ThemeMode } from '../types';
import { PrayerTopBarButton } from './PrayerReminderControl';

interface TopBarProps {
  t: Dictionary;
  lang: Lang;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenIntelHub?: () => void;
  onOpenPrayerModal?: () => void;
  onPrayerAlert?: (message: string) => void;
  userUid?: string | null;
  isSignedIn: boolean;
  userDisplayName: string;
  avatarEmoji: string;
  onOpenAvatarStudio: () => void;
  notifications: AppNotificationItem[];
  onOpenNotification: (item: AppNotificationItem) => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function TopBar({
  t,
  lang,
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  onOpenIntelHub,
  onOpenPrayerModal,
  onPrayerAlert,
  userUid,
  isSignedIn,
  userDisplayName,
  avatarEmoji,
  onOpenAvatarStudio,
  notifications,
  onOpenNotification,
  onSignIn,
  onSignOut,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'arena', label: t.navArena, icon: Home },
    { id: 'subjects', label: t.navSubjects, icon: BookOpen },
    { id: 'challenges', label: t.navChallenges, icon: Target },
    { id: 'coach', label: t.navCoach, icon: Bot },
    { id: 'universe', label: t.navUniverse, icon: Orbit },
    { id: 'expansion', label: t.navExpansion, icon: Compass },
    { id: 'history', label: t.navHistory, icon: Users },
    { id: 'break', label: t.navBreak, icon: Coffee },
  ];

  const notifIcon = (kind: AppNotificationItem['kind']) => {
    if (kind === 'dm') return <MessageCircle className="w-4 h-4 text-cyan-500 shrink-0" />;
    if (kind === 'friend_challenge') return <Swords className="w-4 h-4 text-violet-500 shrink-0" />;
    if (kind === 'cheer') return <Flame className="w-4 h-4 text-amber-500 shrink-0" />;
    return <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />;
  };

  const avatarInitial = (userDisplayName.trim().charAt(0) || 'A').toUpperCase();
  const ar = lang === 'ar';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-white/[0.07] bg-white/92 dark:bg-[#0f0e21]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Desktop Welcome Header / Mobile Brand Wordmark */}
        <div className="min-w-0 flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSelectTab('arena')}
            className="lg:hidden text-lg font-display font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 rounded"
          >
            {t.brandTitle}
          </button>

          <div className="hidden lg:block min-w-0">
            <div className="text-base font-display font-bold text-slate-900 dark:text-white truncate">
              {ar ? `مرحباً، ${userDisplayName}` : `Welcome back, ${userDisplayName}`}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {ar
                ? 'كل 20 نجمة = 500 XP (60 دقيقة = 20 نجمة)'
                : 'Every 20 stars = 500 XP (60 min = 20 stars)'}
            </p>
          </div>
        </div>

        {/* Right/End Zone: Prayer Reminder + Notifications Bell + Theme Toggle + Avatar + Auth */}
        <div className="flex items-center gap-2 shrink-0">
          {onOpenPrayerModal && onPrayerAlert && (
            <PrayerTopBarButton
              lang={lang}
              uid={userUid}
              onOpenModal={onOpenPrayerModal}
              onTriggerAlert={onPrayerAlert}
            />
          )}
          {isSignedIn && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label={ar ? 'الإشعارات' : 'Notifications'}
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white font-mono text-[10px] font-bold flex items-center justify-center tabular-nums shadow">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-violet-500/30 bg-white dark:bg-[#14172b] shadow-2xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                      {ar ? 'الرسائل والإشعارات' : 'Notifications'}
                    </span>
                    <span className="font-mono text-[11px] text-violet-600 dark:text-violet-300 tabular-nums">
                      {unreadCount} {ar ? 'جديد' : 'new'}
                    </span>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-xs text-center text-slate-500 dark:text-slate-400">
                        {ar
                          ? 'مفيش إشعارات جديدة حاليًا.'
                          : 'No notifications yet.'}
                      </p>
                    ) : (
                      notifications.slice(0, 12).map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            onOpenNotification(item);
                          }}
                          className={`w-full px-4 py-3 flex items-start gap-2.5 text-start transition-colors cursor-pointer ${
                            item.unread
                              ? 'bg-violet-500/5 dark:bg-violet-500/12 hover:bg-violet-500/15'
                              : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                          }`}
                        >
                          <div className="mt-0.5">{notifIcon(item.kind)}</div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                                {item.title}
                              </span>
                              {item.unread && (
                                <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">
                              {item.body}
                            </p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenAvatarStudio}
            aria-label={ar ? 'تخصيص الشخصية والألوان' : 'Avatar & Theme Studio'}
            title={ar ? 'تخصيص الشخصية والألوان' : 'Avatar & Theme Studio'}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? (ar ? 'الوضع الفاتح' : 'Light mode') : (ar ? 'الوضع الداكن' : 'Dark mode')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-amber-500 dark:text-amber-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenAvatarStudio}
            title={ar ? 'تخصيص الشخصية والألوان' : 'Customize avatar & theme'}
            className="hidden sm:grid w-9 h-9 rounded-full aster-level-orb text-white font-display font-bold text-sm place-items-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
          >
            {avatarEmoji || avatarInitial}
          </button>

          {isSignedIn ? (
            <button
              type="button"
              onClick={onSignOut}
              title={userDisplayName}
              className="px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signOutBtn}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="aster-btn-pro px-4 py-2 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.signInBtn}
            </button>
          )}
        </div>
      </div>

      {/* Persistent Top Navigation Strip (Desktop, Tablet & Mobile) */}
      <nav
        aria-label={ar ? 'شريط التنقل العلوي' : 'Top Navigation'}
        className="border-t border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0b1122]/85 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-1.5 flex items-center justify-start lg:justify-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 rounded-xl transition-all cursor-pointer ${
                  isActive
                    ? 'aster-nav-active shadow-md'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.07] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          {onOpenIntelHub && (
            <button
              type="button"
              onClick={onOpenIntelHub}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 rounded-xl border border-cyan-500/35 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/20 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{ar ? 'ذكاء أستر' : 'Intelligence'}</span>
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
