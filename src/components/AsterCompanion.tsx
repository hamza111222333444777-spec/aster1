import { Lang } from '../types';
import { COMPANION_OPTIONS, CompanionId } from '../utils/avatarStudio';

interface AsterCompanionProps {
  lang: Lang;
  companionId: CompanionId;
  isFocusing: boolean;
  dailyGoalDone: boolean;
  dailyPct?: number;
  onOpenStudio: () => void;
}

export function AsterCompanion({
  lang,
  companionId,
  isFocusing,
  dailyGoalDone,
  dailyPct = 0,
  onOpenStudio,
}: AsterCompanionProps) {
  const ar = lang === 'ar';
  const meta =
    COMPANION_OPTIONS.find((c) => c.id === companionId) || COMPANION_OPTIONS[0];

  const statusText = dailyGoalDone
    ? ar
      ? 'خلصت هدفك! ارتاح نص ساعة ✨'
      : 'Goal done! Rest 30m ✨'
    : isFocusing
      ? ar
        ? dailyPct >= 75
          ? 'قربت تخلص، كمّل كده'
          : 'مركز معاك، واحدة واحدة'
        : dailyPct >= 75
          ? 'Almost there! Push on 🔥'
          : 'Focusing with you!'
      : dailyPct >= 75
        ? ar
          ? 'باقي خطوة واحدة وتخلص!'
          : 'One last sprint left!'
        : ar
          ? 'جاهز نبدأ جولة جديدة؟'
          : 'Ready for a focus run?';

  return (
    <button
      type="button"
      onClick={onOpenStudio}
      title={ar ? 'تخصيص الرفيق والألوان' : 'Customize companion & colors'}
      className="aster-hero-pill inline-flex items-center gap-2.5 rounded-2xl px-3 py-1.5 text-start hover:bg-white/25 transition-colors cursor-pointer max-w-full"
    >
      <span
        className="w-8 h-8 rounded-full bg-white/22 flex items-center justify-center text-lg leading-none shrink-0 animate-aster-companion"
        aria-hidden="true"
      >
        {meta.emoji}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[11px] font-bold text-white truncate">
          {ar ? meta.nameAr : meta.nameEn}
        </span>
        <span className="block text-[11px] text-white/85 truncate">
          {statusText}
        </span>
      </span>
    </button>
  );
}
