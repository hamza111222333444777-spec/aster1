import { Award, Sparkles, X, Zap } from 'lucide-react';
import { Lang } from '../types';
import { StudyMilestone } from '../utils/scholarRank';

interface BadgeUnlockModalProps {
  badge: StudyMilestone | null;
  lang: Lang;
  onClose: () => void;
}

const BURST_PARTICLES = [
  { tx: '-110px', ty: '-95px', rot: '140deg', color: '#fbbf24' },
  { tx: '105px', ty: '-100px', rot: '-160deg', color: '#38bdf8' },
  { tx: '-75px', ty: '-135px', rot: '220deg', color: '#a78bfa' },
  { tx: '72px', ty: '-130px', rot: '-210deg', color: '#34d399' },
  { tx: '-135px', ty: '-35px', rot: '95deg', color: '#f472b6' },
  { tx: '132px', ty: '-40px', rot: '-105deg', color: '#fbbf24' },
];

export function BadgeUnlockModal({ badge, lang, onClose }: BadgeUnlockModalProps) {
  if (!badge) return null;
  const ar = lang === 'ar';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'تم فتح شارة جديدة' : 'Badge Unlocked'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="animate-aster-modal relative w-full max-w-sm rounded-3xl border border-amber-400/40 bg-white dark:bg-[#13172b] p-7 text-center space-y-4 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={ar ? 'إغلاق' : 'Close'}
          className="absolute top-4 end-4 w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Confetti Particles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          {BURST_PARTICLES.map((p, i) => (
            <span
              key={i}
              className="animate-aster-confetti absolute w-2.5 h-2.5 rounded-sm"
              style={
                {
                  backgroundColor: p.color,
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                  animationDelay: `${i * 0.12}s`,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="relative mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 via-yellow-300 to-orange-500 text-slate-950 flex items-center justify-center shadow-[0_0_40px_rgba(251,191,36,0.55)] animate-aster-trophy">
          <Award className="w-10 h-10" strokeWidth={2.2} />
        </div>

        <div className="space-y-1.5 relative">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-500">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{ar ? 'إنجاز جديد مفتوح!' : 'Badge Unlocked!'}</span>
          </div>
          <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            {ar ? badge.titleAr : badge.titleEn}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar ? badge.descAr : badge.descEn}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="relative aster-btn-pro w-full py-2.5 text-sm font-bold rounded-xl cursor-pointer"
        >
          {ar ? 'عاش يا بطل! ✨' : 'Awesome! ✨'}
        </button>
      </div>
    </div>
  );
}

interface XpBurstOverlayProps {
  burst: { id: number; xp: number; stars: number } | null;
  lang: Lang;
}

export function XpBurstOverlay({ burst, lang }: XpBurstOverlayProps) {
  if (!burst) return null;
  const ar = lang === 'ar';

  return (
    <div
      key={burst.id}
      aria-live="polite"
      className="pointer-events-none fixed bottom-24 left-1/2 z-50 animate-aster-xp-float"
    >
      <div className="aster-btn-pro rounded-full px-5 py-2.5 shadow-2xl border border-white/30 flex items-center gap-2.5 whitespace-nowrap">
        <Zap className="w-4 h-4 text-amber-300 shrink-0" />
        <span className="font-mono text-sm font-extrabold tabular-nums text-white">
          {burst.xp > 0 ? `+${burst.xp.toLocaleString()} XP` : ''}
          {burst.xp > 0 && burst.stars > 0 ? ' · ' : ''}
          {burst.stars > 0 ? `+${burst.stars} ${ar ? 'نجمة' : '★'}` : ''}
        </span>
      </div>
    </div>
  );
}
