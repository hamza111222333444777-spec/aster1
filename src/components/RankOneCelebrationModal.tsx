import { useEffect, type CSSProperties } from 'react';
import { Award, Sparkles, Trophy, X } from 'lucide-react';
import { Dictionary } from '../i18n';

interface RankOneCelebrationModalProps {
  open: boolean;
  t: Dictionary;
  learnerName: string;
  starsCount: number;
  onClose: () => void;
}

const CONFETTI_PARTICLES: Array<{
  id: number;
  tx: string;
  ty: string;
  rot: string;
  delay: string;
  colorClass: string;
}> = [
  { id: 1, tx: '-140px', ty: '-130px', rot: '-210deg', delay: '0ms', colorClass: 'bg-amber-400' },
  { id: 2, tx: '135px', ty: '-125px', rot: '190deg', delay: '120ms', colorClass: 'bg-emerald-400' },
  { id: 3, tx: '-95px', ty: '-160px', rot: '160deg', delay: '220ms', colorClass: 'bg-sky-400' },
  { id: 4, tx: '90px', ty: '-155px', rot: '-170deg', delay: '80ms', colorClass: 'bg-amber-300' },
  { id: 5, tx: '-160px', ty: '-55px', rot: '240deg', delay: '320ms', colorClass: 'bg-rose-400' },
  { id: 6, tx: '158px', ty: '-45px', rot: '-240deg', delay: '280ms', colorClass: 'bg-indigo-400' },
  { id: 7, tx: '-55px', ty: '-175px', rot: '130deg', delay: '420ms', colorClass: 'bg-amber-500' },
  { id: 8, tx: '50px', ty: '-172px', rot: '-140deg', delay: '360ms', colorClass: 'bg-teal-400' },
  { id: 9, tx: '-120px', ty: '60px', rot: '200deg', delay: '180ms', colorClass: 'bg-amber-400' },
  { id: 10, tx: '125px', ty: '65px', rot: '-200deg', delay: '240ms', colorClass: 'bg-sky-400' },
  { id: 11, tx: '-20px', ty: '-185px', rot: '310deg', delay: '500ms', colorClass: 'bg-emerald-400' },
  { id: 12, tx: '18px', ty: '-180px', rot: '-310deg', delay: '540ms', colorClass: 'bg-rose-400' },
];

export function RankOneCelebrationModal({
  open,
  t,
  learnerName,
  starsCount,
  onClose,
}: RankOneCelebrationModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rank-one-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-amber-400/50 bg-white dark:bg-[#131A2A] p-7 text-center shadow-2xl overflow-visible animate-aster-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Confetti burst layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
        >
          {CONFETTI_PARTICLES.map((p) => (
            <span
              key={p.id}
              className={`absolute w-2.5 h-2.5 rounded-sm ${p.colorClass} animate-aster-confetti`}
              style={
                {
                  '--tx': p.tx,
                  '--ty': p.ty,
                  '--rot': p.rot,
                  animationDelay: p.delay,
                } as CSSProperties
              }
            />
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.cancelBtn}
          className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative z-10 flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-semibold">
            <Award className="w-3.5 h-3.5" />
            <span>{t.rankOneBadge}</span>
          </div>

          <div className="w-20 h-20 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-500 dark:text-amber-400 shadow-inner animate-aster-trophy">
            <Trophy className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              {learnerName}
            </p>
            <h2
              id="rank-one-modal-title"
              className="text-2xl font-bold text-slate-900 dark:text-slate-100 leading-snug"
            >
              {t.rankOneTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.rankOneSubtitle}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-sm font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">
            <Sparkles className="w-4 h-4" />
            <span>
              {starsCount} {t.starsUnit}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-1 w-full py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
          >
            {t.rankOneDismissBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
