import { useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCw, Users, Volume2 } from 'lucide-react';
import { Lang, StudyRoomEntry } from '../../types';

interface HologramClassroomSectionProps {
  lang: Lang;
  studyRooms: StudyRoomEntry[];
}

interface Slide {
  badgeAr: string;
  badgeEn: string;
  frontAr: string;
  frontEn: string;
  backAr: string;
  backEn: string;
}

const SLIDES: Slide[] = [
  {
    badgeAr: 'الشريحة 1 · تركيز عميق',
    badgeEn: 'Slide 1 · Deep Focus',
    frontAr: 'قاعدة 25 / 5 في المذاكرة الذكية',
    frontEn: 'The 25 / 5 Smart Study Rule',
    backAr: 'ذاكر بتركيز تام 25 دقيقة بدون هاتف أو إشعارات، ثم خذ راحة 5 دقائق. كل 20 نجمة تحصل عليها في أستر تعطيك 500 XP.',
    backEn: 'Focus deeply for 25 minutes with zero distractions, then rest for 5 minutes. Every 20 stars earned awards 500 XP.',
  },
  {
    badgeAr: 'الشريحة 2 · الذاكرة النشطة',
    badgeEn: 'Slide 2 · Active Recall',
    frontAr: 'كيف تتذكر الدرس بدون نسيان؟',
    frontEn: 'How do you remember without forgetting?',
    backAr: 'أغلق الكتاب وحاول كتابة أو شرح أهم 3 أفكار من الذاكرة، ثم استخدم معارك الأسئلة أو المساعد الذكي لاختبار نفسك فوراً.',
    backEn: 'Close the book and recall the 3 key points from memory, then quiz yourself in Boss Challenges or AI Coach.',
  },
  {
    badgeAr: 'الشريحة 3 · قاعدة فاينمان',
    badgeEn: 'Slide 3 · Feynman Technique',
    frontAr: 'اختبر فهمك في دقيقة واحدة',
    frontEn: 'Test your mastery in 1 minute',
    backAr: 'لو قدرت تشرح الدرس بكلمات بسيطة جداً كأنك تشرحه لصديقك، فأنت فعلاً أتقنته! غير ذلك ارجع للجزء الغامض فقط.',
    backEn: 'If you can explain a topic in simple words to a friend, you truly own it. Otherwise revisit just the fuzzy part.',
  },
];

export function HologramClassroomSection({
  lang,
  studyRooms,
}: HologramClassroomSectionProps) {
  const ar = lang === 'ar';
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const slide = SLIDES[idx];
  const liveFocusing = studyRooms.filter((r) => r.status === 'focusing').length;

  const speakSlide = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const text = flipped
      ? ar
        ? slide.backAr
        : slide.backEn
      : ar
      ? slide.frontAr
      : slide.frontEn;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = ar ? 'ar-EG' : 'en-US';
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="space-y-6">
      <div className="au-hero-surface rounded-3xl p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
            {ar ? '🔮 الفصل الهولوجرافي التفاعلي' : '🔮 HOLOGRAM CLASSROOM'}
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            {ar ? 'عروض تفاعلية وبطاقات فهم سريعة' : 'Interactive slides & concept flashcards'}
          </h2>
        </div>

        <div className="inline-flex items-center gap-2 rounded-2xl bg-white/10 border border-white/20 px-4 py-2.5 text-xs font-bold">
          <Users className="w-4 h-4 text-emerald-300" />
          <span className="font-mono tabular-nums">
            {liveFocusing} {ar ? 'طالب يذاكر الآن' : 'studying live'}
          </span>
        </div>
      </div>

      {/* Interactive Flip Deck */}
      <button
        type="button"
        onClick={() => setFlipped((prev) => !prev)}
        className="w-full min-h-[240px] rounded-3xl border border-violet-400/40 bg-gradient-to-br from-[#1d1c45] via-[#172144] to-[#0f2c44] text-white p-8 flex flex-col items-center justify-center text-center gap-4 shadow-2xl hover:border-cyan-300/60 transition-all cursor-pointer"
      >
        <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-300">
          {ar ? slide.badgeAr : slide.badgeEn}
        </span>
        <p className="font-display text-xl sm:text-2xl font-extrabold max-w-2xl leading-relaxed">
          {flipped
            ? ar
              ? slide.backAr
              : slide.backEn
            : ar
            ? slide.frontAr
            : slide.frontEn}
        </p>
        <span className="inline-flex items-center gap-1.5 text-xs text-white/70">
          <RotateCw className="w-3.5 h-3.5" />
          {flipped
            ? ar
              ? 'اضغط للعودة للعنوان'
              : 'Tap to see front'
            : ar
            ? 'اضغط لقلب البطاقة وعرض الشرح'
            : 'Tap to flip & reveal explanation'}
        </span>
      </button>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => {
            setFlipped(false);
            setIdx((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          {ar ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          <span>{ar ? 'السابق' : 'Previous'}</span>
        </button>

        <button
          type="button"
          onClick={speakSlide}
          className="aster-btn-pro inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>{ar ? 'استمع للشريحة' : 'Read Slide'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFlipped(false);
            setIdx((prev) => (prev + 1) % SLIDES.length);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <span>{ar ? 'التالي' : 'Next'}</span>
          {ar ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
