import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Compass,
  Lock,
  Rocket,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { Lang, NavTab, UserProfile } from '../types';
import {
  ASTER_UNIVERSE_WORLDS,
  getNextLockedWorld,
  getUnlockedWorldsCount,
  UniverseWorld,
} from '../utils/asterUniverse';
import { computeStudyXp, XP_PER_20_STARS } from '../utils/scholarRank';
import { playBadgeUnlockSound } from '../utils/sound';

interface AsterUniverseViewProps {
  lang: Lang;
  profile: UserProfile;
  soundEnabled: boolean;
  onNavigate: (tab: NavTab) => void;
}

export function AsterUniverseView({
  lang,
  profile,
  soundEnabled,
  onNavigate,
}: AsterUniverseViewProps) {
  const ar = lang === 'ar';
  const worldsRef = useRef<HTMLDivElement>(null);
  const explorerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  // Unified real XP derived from persisted stars (every 20 stars = 500 XP)
  const studyXp = useMemo(() => computeStudyXp(profile), [profile]);
  const [selectedWorldId, setSelectedWorldId] = useState<string>('starter');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [statusTone, setStatusTone] = useState<'ok' | 'warn'>('ok');
  const [orbitTilt, setOrbitTilt] = useState<{ x: number; y: number }>({ x: 18, y: -12 });

  const handleOrbitPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setOrbitTilt({
      x: Math.max(-24, Math.min(34, 18 - ny * 26)),
      y: Math.max(-32, Math.min(32, nx * 36)),
    });
  };

  const resetOrbitTilt = () => {
    setOrbitTilt({ x: 18, y: -12 });
  };

  // Keep localStorage mirror in sync so external checks stay consistent with real XP
  useEffect(() => {
    try {
      localStorage.setItem('aster_universe_xp', String(studyXp));
    } catch {
      // ignore storage errors
    }
  }, [studyXp]);

  // Listen to custom aster:xp events for immediate UI feedback on XP gains
  useEffect(() => {
    const handleXpEvent = (event: Event) => {
      const custom = event as CustomEvent<{ amount?: number }>;
      const amount = Number(custom.detail?.amount || 0);
      if (!Number.isFinite(amount) || amount <= 0) return;
      const beforeUnlocked = getUnlockedWorldsCount(studyXp);
      const afterUnlocked = getUnlockedWorldsCount(studyXp + amount);
      if (afterUnlocked > beforeUnlocked) {
        const world = ASTER_UNIVERSE_WORLDS[afterUnlocked - 1];
        setStatusTone('ok');
        setStatusMessage(
          ar
            ? `🎉 تم فتح عالم جديد: ${world.nameAr}!`
            : `🎉 NEW WORLD UNLOCKED: ${world.nameEn}!`
        );
      }
    };
    window.addEventListener('aster:xp', handleXpEvent);
    return () => window.removeEventListener('aster:xp', handleXpEvent);
  }, [studyXp, ar]);

  const unlockedCount = getUnlockedWorldsCount(studyXp);
  const nextLockedWorld = getNextLockedWorld(studyXp);
  const progressPct = nextLockedWorld
    ? Math.min(100, Math.round((studyXp / nextLockedWorld.xpRequired) * 100))
    : 100;

  const activeWorld: UniverseWorld =
    ASTER_UNIVERSE_WORLDS.find((w) => w.id === selectedWorldId) ||
    ASTER_UNIVERSE_WORLDS[0];
  const isActiveWorldUnlocked = studyXp >= activeWorld.xpRequired;

  const handleExploreTop = () => {
    worldsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleVisitWorld = (world: UniverseWorld) => {
    if (studyXp < world.xpRequired) {
      const remaining = world.xpRequired - studyXp;
      setStatusTone('warn');
      setStatusMessage(
        ar
          ? `🔒 تحتاج ${remaining.toLocaleString()} XP إضافي لفتح ${world.nameAr}! (كل 20 نجمة = 500 XP، حوالي ${Math.ceil(remaining / XP_PER_20_STARS)} ساعة).`
          : `🔒 You need ${remaining.toLocaleString()} more XP to unlock ${world.nameEn}! (~${Math.ceil(remaining / XP_PER_20_STARS)}h at 500 XP per 20 stars)`
      );
      return;
    }

    setSelectedWorldId(world.id);
    setStatusTone('ok');
    setStatusMessage(
      ar
        ? `🚀 مرحباً بك في ${world.nameAr}!`
        : `🚀 Welcome to ${world.nameEn}!`
    );
    if (soundEnabled) playBadgeUnlockSound();
    cardRefs.current[world.id]?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    });
    window.setTimeout(() => {
      explorerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 220);
  };

  return (
    <section id="page-universe" className="space-y-8 pb-6">
      {/* Header + Energy XP Card */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.2em] text-violet-600 dark:text-[#9d8cff]">
            {ar ? 'مغامرتك التعليمية' : 'YOUR LEARNING ADVENTURE'}
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-[#f5f4ff]">
            ASTER{' '}
            <span className="text-violet-600 dark:text-[#a58cff]">
              {ar ? 'UNIVERSE' : 'UNIVERSE'}
            </span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#a5a9c4]">
            {ar
              ? 'تعلّم. استكشف. افتح عوالم جديدة كلما زادت ساعات تركيزك.'
              : 'Learn. Explore. Unlock your universe.'}
          </p>
        </div>

        <div className="min-w-[210px] rounded-2xl border border-slate-200 dark:border-[#35315e] bg-white/90 dark:bg-[#14172b]/95 p-4 shadow-sm backdrop-blur-md">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-violet-600 dark:text-[#aaa3dc]">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            {ar ? 'طاقتك الحالية' : 'YOUR ENERGY'}
          </span>
          <strong className="block font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white mt-1.5 mb-2">
            {studyXp.toLocaleString()} XP
          </strong>
          <div className="h-2 rounded-full bg-slate-200 dark:bg-[#30314a] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{
                width: `${progressPct}%`,
                background: 'linear-gradient(90deg, var(--aster-accent-1), var(--aster-secondary))',
              }}
            />
          </div>
          <p className="mt-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-[#a5a9c4]">
            {nextLockedWorld
              ? ar
                ? `${Math.max(0, nextLockedWorld.xpRequired - studyXp).toLocaleString()} XP لفتح ${nextLockedWorld.nameAr}`
                : `${Math.max(0, nextLockedWorld.xpRequired - studyXp).toLocaleString()} XP to ${nextLockedWorld.nameEn}`
              : ar
              ? 'اكتملت كل العوالم الـ 5 ✨'
              : 'All 5 worlds unlocked ✨'}
          </p>
        </div>
      </header>

      {/* Cosmic Hero Banner */}
      <div className="au-hero-surface relative rounded-3xl p-7 sm:p-10 overflow-hidden flex items-center min-h-[270px]">
        <div className="relative z-10 max-w-lg space-y-4">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300">
            <Sparkles className="w-3.5 h-3.5" />
            {ar ? '✦ الكون متصل الآن' : '✦ UNIVERSE ONLINE'}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.12] text-white">
            {ar ? (
              <>
                رحلتك الكونية
                <br />
                تبدأ من هنا.
              </>
            ) : (
              <>
                Your journey
                <br />
                starts here.
              </>
            )}
          </h2>
          <p className="text-sm sm:text-base text-white/80 leading-relaxed">
            {ar
              ? 'كل 20 نجمة من المذاكرة أو التحديات تمنحك 500 XP لتفتح عوالم جديدة في كون أستر.'
              : 'Every 20 stars from study sessions or challenges awards 500 XP to unlock new worlds.'}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleExploreTop}
              className="aster-btn-pro inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <span>{ar ? 'استكشف العوالم' : 'EXPLORE WORLD'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('arena')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs sm:text-sm font-bold text-white border border-white/25 bg-white/10 hover:bg-white/20 transition-colors cursor-pointer"
            >
              <Rocket className="w-4 h-4" />
              <span>{ar ? 'ابدأ جلسة مذاكرة' : 'Start Focus Session'}</span>
            </button>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="au-orb-float pointer-events-none select-none absolute end-4 sm:end-12 top-1/2 -translate-y-1/2 text-[110px] sm:text-[175px] opacity-25 sm:opacity-95 leading-none"
        >
          🌌
        </div>
      </div>

      {/* Status Message */}
      {statusMessage && (
        <div
          role="status"
          className={`rounded-2xl border px-4 py-3 text-sm font-bold flex items-center justify-between gap-3 ${
            statusTone === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-[#82f8d7]'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-[#ffd77a]'
          }`}
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer shrink-0"
          >
            {ar ? 'إخفاء' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Worlds Section Header */}
      <div ref={worldsRef} className="space-y-5 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-violet-600 dark:text-[#9d8cff]">
              {ar ? 'اكتشف عوالم جديدة' : 'DISCOVER NEW WORLDS'}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              {ar ? 'كونك الخاص' : 'Your Universe'}
            </h2>
          </div>
          <span className="font-mono text-xs sm:text-sm font-bold tabular-nums px-3.5 py-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300">
            {unlockedCount} / {ASTER_UNIVERSE_WORLDS.length}{' '}
            {ar ? 'مفتوح' : 'UNLOCKED'}
          </span>
        </div>

        {/* Interactive 3D Orbital Galaxy Stage (zero extra bundle bloat) */}
        <div
          onPointerMove={handleOrbitPointerMove}
          onPointerLeave={resetOrbitTilt}
          className="relative rounded-3xl border border-indigo-400/25 bg-[#090d22] p-5 sm:p-8 overflow-hidden min-h-[260px] sm:min-h-[300px] flex flex-col justify-between select-none"
          style={{ perspective: '1000px' }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 22% 24%, rgba(124,92,255,0.28), transparent 44%), radial-gradient(circle at 78% 72%, rgba(34,211,238,0.22), transparent 42%), radial-gradient(circle at 52% 50%, rgba(251,191,36,0.10), transparent 55%)',
            }}
          />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-indigo-200/85">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              {ar ? 'خريطة المجرة ثلاثية الأبعاد (حرّك الماوس أو اضغط على أي كوكب)' : '3D Orbital Galaxy Map (tilt or tap any world)'}
            </span>
            <span className="font-mono tabular-nums text-amber-300">
              ⚡ {studyXp.toLocaleString()} XP
            </span>
          </div>

          <div
            className="relative z-10 flex-1 flex items-center justify-center my-4 transition-transform duration-300 ease-out"
            style={{
              transform: `rotateX(${orbitTilt.x}deg) rotateY(${orbitTilt.y}deg)`,
              transformStyle: 'preserve-3d',
            }}
          >
            {/* Glowing orbital ring */}
            <div
              aria-hidden="true"
              className="pointer-events-none w-[94%] max-w-[680px] h-24 sm:h-28 rounded-full border border-indigo-300/25 shadow-[0_0_50px_rgba(124,92,255,0.22)_inset]"
              style={{ transform: 'rotateX(62deg)' }}
            />

            {/* 5 Interactive 3D Planets */}
            <div className="absolute inset-0 flex items-center justify-between max-w-[700px] mx-auto px-1 sm:px-4">
              {ASTER_UNIVERSE_WORLDS.map((world, idx) => {
                const isUnlocked = studyXp >= world.xpRequired;
                const isSelected = activeWorld.id === world.id;
                const depthZ = idx === 2 ? 36 : idx === 1 || idx === 3 ? 20 : 6;
                const yOffset = idx % 2 === 0 ? -10 : 12;

                return (
                  <button
                    key={`orbit-${world.id}`}
                    type="button"
                    onClick={() => handleVisitWorld(world)}
                    style={{
                      transform: `translate3d(0, ${yOffset}px, ${depthZ}px)`,
                      boxShadow: isUnlocked
                        ? `0 0 28px ${world.glowColor}55`
                        : '0 0 12px rgba(15,23,42,0.7)',
                    }}
                    className={`group relative flex flex-col items-center gap-1.5 cursor-pointer transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 rounded-2xl p-1.5 sm:p-2 ${
                      isSelected ? 'scale-110' : 'hover:scale-105'
                    }`}
                  >
                    <span
                      className={`w-11 h-11 sm:w-14 sm:h-14 rounded-full flex items-center justify-center text-2xl sm:text-3xl border transition-all ${
                        isUnlocked
                          ? 'bg-slate-900/80 border-white/45'
                          : 'bg-slate-900/65 border-white/15 grayscale opacity-70'
                      }`}
                      style={
                        isUnlocked
                          ? { borderColor: world.glowColor }
                          : undefined
                      }
                    >
                      {world.icon}
                    </span>
                    <span className="hidden sm:block text-[10px] font-bold text-white/95 whitespace-nowrap">
                      {ar ? world.nameAr : world.nameEn}
                    </span>
                    <span className="font-mono text-[9px] font-bold tabular-nums text-indigo-200/90">
                      {isUnlocked
                        ? '✓'
                        : world.xpRequired < 1000
                          ? world.xpRequired
                          : `${world.xpRequired / 1000}k`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3">
            <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #34d399, #a78bfa, #fbbf24)',
                }}
              />
            </div>
            <span className="text-[11px] font-mono font-bold tabular-nums text-white/90 whitespace-nowrap">
              {progressPct}%
            </span>
          </div>
        </div>

        {/* 5 Worlds Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {ASTER_UNIVERSE_WORLDS.map((world) => {
            const isUnlocked = studyXp >= world.xpRequired;
            const isSelected = activeWorld.id === world.id && isUnlocked;

            return (
              <article
                key={world.id}
                ref={(el) => {
                  cardRefs.current[world.id] = el;
                }}
                className={`au-world-card rounded-2xl border p-6 flex flex-col justify-between min-h-[255px] bg-white dark:bg-gradient-to-br dark:from-[#1c2140] dark:to-[#12162b] ${
                  isSelected
                    ? 'border-[var(--aster-accent-1)] ring-2 ring-[var(--aster-accent-1)]/35'
                    : 'border-slate-200 dark:border-[#39365c]'
                } ${isUnlocked ? '' : 'au-locked'}`}
              >
                <div
                  aria-hidden="true"
                  className="au-world-glow"
                  style={{ background: world.glowColor }}
                />

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <span className="text-[44px] leading-none select-none">
                      {world.icon}
                    </span>
                    {isUnlocked ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                        <Check className="w-3 h-3" />
                        {ar ? 'مفتوح' : 'UNLOCKED'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-[#ffd77a] border border-amber-500/25">
                        <Lock className="w-3 h-3" />
                        {world.xpRequired.toLocaleString()} XP
                      </span>
                    )}
                  </div>

                  <span className="block text-[10px] font-black uppercase tracking-[0.16em] text-violet-600 dark:text-[#b4a4ff]">
                    {ar ? world.tagAr : world.tagEn}
                  </span>
                  <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                    {ar ? world.nameAr : world.nameEn}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-[#a5a9c4] mt-1.5">
                    {ar ? world.descAr : world.descEn}
                  </p>
                </div>

                <div className="relative z-10 mt-5 space-y-2.5">
                  {world.index > 0 && (
                    <span
                      className={`block text-[11px] font-mono font-semibold tabular-nums ${
                        isUnlocked
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-amber-700 dark:text-[#ffd77a]'
                      }`}
                    >
                      {isUnlocked
                        ? ar
                          ? '✓ عالم مكتشف'
                          : '✓ WORLD UNLOCKED'
                        : ar
                        ? `🔒 يتطلب ${world.xpRequired.toLocaleString()} XP`
                        : `🔒 ${world.xpRequired.toLocaleString()} XP REQUIRED`}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleVisitWorld(world)}
                    className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                      isUnlocked
                        ? 'aster-btn-pro'
                        : 'bg-slate-200 dark:bg-[#393b50] text-slate-700 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-[#464965]'
                    }`}
                  >
                    {isUnlocked ? (
                      <>
                        <span>{ar ? 'استكشف العالم' : 'EXPLORE WORLD'}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{ar ? 'مقفل' : 'LOCKED'}</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Selected World Explorer Panel */}
      {isActiveWorldUnlocked && (
        <div
          ref={explorerRef}
          className={`rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#12172b]/95 bg-gradient-to-br ${activeWorld.accentGradient} p-6 sm:p-8 space-y-5 shadow-sm scroll-mt-24`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 flex items-center justify-center text-4xl shrink-0">
                {activeWorld.icon}
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-300">
                  <Compass className="w-3.5 h-3.5" />
                  <span>{ar ? 'مستكشف العالم' : 'WORLD EXPLORER'}</span>
                </div>
                <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white truncate">
                  {ar ? activeWorld.nameAr : activeWorld.nameEn}
                </h3>
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-300 mt-0.5">
                  {ar
                    ? `المكافأة: ${activeWorld.rewardAr}`
                    : `Reward: ${activeWorld.rewardEn}`}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('arena')}
              className="aster-btn-pro inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer shrink-0"
            >
              <Rocket className="w-3.5 h-3.5" />
              <span>{ar ? 'اجمع XP الآن' : 'Earn XP Now'}</span>
            </button>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
            {ar ? activeWorld.storyAr : activeWorld.storyEn}
          </p>

          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Target className="w-4 h-4 text-violet-500" />
              <span>{ar ? 'مهام هذا العالم' : 'World Missions'}</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(ar ? activeWorld.missionsAr : activeWorld.missionsEn).map((mission, idx) => (
                <li
                  key={idx}
                  className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.04] p-4 text-xs sm:text-sm text-slate-700 dark:text-slate-200 flex items-start gap-2.5"
                >
                  <span className="w-6 h-6 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{mission}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Bottom Next Mission Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-[#3d3967] bg-white dark:bg-gradient-to-r dark:from-[#211c48] dark:to-[#151d39] p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1 min-w-0">
          <span className="block text-[11px] font-extrabold uppercase tracking-[0.2em] text-violet-600 dark:text-[#9d8cff]">
            {ar ? 'مهمتك القادمة' : 'YOUR NEXT MISSION'}
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {nextLockedWorld
              ? ar
                ? `افتح ${nextLockedWorld.nameAr} ${nextLockedWorld.icon}`
                : `Unlock ${nextLockedWorld.nameEn} ${nextLockedWorld.icon}`
              : ar
              ? 'وصلت إلى نواة أستر بنجاح! 👑'
              : 'You conquered Aster Core! 👑'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#a5a9c4]">
            {nextLockedWorld
              ? ar
                ? `استمر في المذاكرة واجمع ${(nextLockedWorld.xpRequired - studyXp).toLocaleString()} XP إضافي لتوسيع كونك.`
                : `Keep studying and collect ${(nextLockedWorld.xpRequired - studyXp).toLocaleString()} more XP to expand your universe.`
              : ar
              ? 'كل العوالم مفتوحة أمامك الآن — استمر في حصد النجوم وتصدّر قائمة أستر.'
              : 'Keep studying and collect XP to stay at the top of the leaderboard.'}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="text-5xl leading-none select-none" aria-hidden="true">
            🚀
          </span>
        </div>
      </div>
    </section>
  );
}
