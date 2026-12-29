import { Check, Palette, Sparkles, X } from 'lucide-react';
import { Lang } from '../types';
import {
  ACCENT_THEMES,
  AVATAR_OPTIONS,
  COMPANION_OPTIONS,
  StudioPrefs,
} from '../utils/avatarStudio';

interface AvatarStudioModalProps {
  open: boolean;
  lang: Lang;
  displayName: string;
  prefs: StudioPrefs;
  onChangePrefs: (next: StudioPrefs) => void;
  onClose: () => void;
}

export function AvatarStudioModal({
  open,
  lang,
  displayName,
  prefs,
  onChangePrefs,
  onClose,
}: AvatarStudioModalProps) {
  if (!open) return null;
  const ar = lang === 'ar';
  const initial = (displayName.trim().charAt(0) || 'A').toUpperCase();
  const activeCompanion =
    COMPANION_OPTIONS.find((c) => c.id === prefs.companion) || COMPANION_OPTIONS[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'استوديو الشخصية والألوان' : 'Avatar & Theme Studio'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="animate-aster-modal w-full max-w-md rounded-3xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#121629] p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl aster-level-orb text-white grid place-items-center shrink-0">
              <Palette className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {ar ? 'استوديو الشخصية والألوان' : 'Avatar & Theme Studio'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {ar
                  ? 'خصص لون الواجهة وشخصيتك ورفيق المذاكرة'
                  : 'Personalize your accent color, avatar & study buddy'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview */}
        <div className="aster-hero p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-full bg-white/22 border border-white/30 text-white font-display text-xl font-extrabold flex items-center justify-center shrink-0">
              {prefs.avatarEmoji || initial}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">
                {displayName}
              </div>
              <div className="text-[11px] text-white/85 truncate flex items-center gap-1">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>
                  {ar ? `الرفيق: ${activeCompanion.nameAr}` : `Buddy: ${activeCompanion.nameEn}`}
                </span>
              </div>
            </div>
          </div>
          <span className="text-3xl animate-aster-companion" aria-hidden="true">
            {activeCompanion.emoji}
          </span>
        </div>

        {/* 1. Accent Color Theme */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {ar ? 'لون الواجهة' : 'Accent Color'}
          </div>
          <div className="grid grid-cols-5 gap-2">
            {ACCENT_THEMES.map((theme) => {
              const active = prefs.accentTheme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => onChangePrefs({ ...prefs, accentTheme: theme.id })}
                  title={ar ? theme.labelAr : theme.labelEn}
                  aria-label={ar ? theme.labelAr : theme.labelEn}
                  aria-pressed={active}
                  className={`h-11 rounded-xl flex items-center justify-center border-2 transition-transform cursor-pointer ${
                    active
                      ? 'border-slate-900 dark:border-white scale-105 shadow-md'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: theme.swatch }}
                >
                  {active && <Check className="w-4 h-4 text-white drop-shadow" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Character Avatar */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {ar ? 'الشخصية / الرمز' : 'Character Avatar'}
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-9 gap-1.5">
            {AVATAR_OPTIONS.map((opt) => {
              const active = prefs.avatarEmoji === opt.value;
              return (
                <button
                  key={opt.value || 'initial'}
                  type="button"
                  onClick={() => onChangePrefs({ ...prefs, avatarEmoji: opt.value })}
                  title={ar ? opt.labelAr : opt.labelEn}
                  aria-label={ar ? opt.labelAr : opt.labelEn}
                  aria-pressed={active}
                  className={`h-10 rounded-xl border text-base font-bold flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--aster-accent-2)] bg-[var(--aster-accent-2)]/20 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] hover:border-slate-400'
                  }`}
                >
                  {opt.value || initial}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Aster Companion Buddy */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            {ar ? 'رفيق المذاكرة (Aster Companion)' : 'Aster Companion'}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {COMPANION_OPTIONS.map((c) => {
              const active = prefs.companion === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onChangePrefs({ ...prefs, companion: c.id })}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-2 flex items-center gap-2.5 text-start transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--aster-accent-2)] bg-[var(--aster-accent-2)]/15'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:border-slate-400'
                  }`}
                >
                  <span className="text-xl leading-none">{c.emoji}</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    {ar ? c.nameAr : c.nameEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="aster-btn-pro w-full py-2.5 text-sm font-bold rounded-xl cursor-pointer"
        >
          {ar ? 'حفظ وإغلاق' : 'Save & Done'}
        </button>
      </div>
    </div>
  );
}
