import { ArrowUpRight, BookOpen, FlaskConical, GraduationCap } from 'lucide-react';
import { ExpansionSubTab, Lang, NavTab } from '../../types';
import { loadSmartNotesCount } from './SmartNotesSection';
import { loadPlannerSummary } from './StudyPlannerSection';

interface AsterCampusSectionProps {
  lang: Lang;
  uid: string;
  unifiedXp: number;
  stars: number;
  subjectsCount: number;
  studyRoomsCount: number;
  onChangeSubTab: (sub: ExpansionSubTab) => void;
  onNavigate: (tab: NavTab) => void;
}

export function AsterCampusSection({
  lang,
  uid,
  unifiedXp,
  stars,
  subjectsCount,
  studyRoomsCount,
  onChangeSubTab,
  onNavigate,
}: AsterCampusSectionProps) {
  const ar = lang === 'ar';
  const notesCount = loadSmartNotesCount(uid);
  const planner = loadPlannerSummary(uid);

  const quickSystems: {
    id: string;
    icon: string;
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    onClick: () => void;
  }[] = [
    {
      id: 'agent',
      icon: '🤖',
      titleAr: 'المدرس الذكي',
      titleEn: 'AI Tutor',
      descAr: 'شرح تفاعلي وبطاقات ذكية',
      descEn: 'Interactive tutor & flashcards',
      onClick: () => onNavigate('coach'),
    },
    {
      id: 'exam',
      icon: '📝',
      titleAr: 'محاكي الامتحانات',
      titleEn: 'Exam Simulator',
      descAr: 'اختبارات ذكية تتكيف مع مستواك',
      descEn: 'Adaptive quizzes for your level',
      onClick: () => onNavigate('coach'),
    },
    {
      id: 'weak',
      icon: '🎯',
      titleAr: 'نقاط الضعف',
      titleEn: 'Weakness Detector',
      descAr: 'تحليل المواد وخطة تقوية',
      descEn: 'Mastery gaps & recovery plan',
      onClick: () => onChangeSubTab('dna'),
    },
    {
      id: 'notes',
      icon: '📒',
      titleAr: 'الملاحظات الذكية',
      titleEn: 'Smart Notes',
      descAr: ar ? `${notesCount} ملاحظة محفوظة` : `${notesCount} saved notes`,
      descEn: `${notesCount} saved notes`,
      onClick: () => onChangeSubTab('notes'),
    },
    {
      id: 'planner',
      icon: '📅',
      titleAr: 'مخطط المذاكرة',
      titleEn: 'Study Planner',
      descAr: ar
        ? `${planner.done}/${planner.total} مهام منجزة`
        : `${planner.done}/${planner.total} tasks done`,
      descEn: `${planner.done}/${planner.total} tasks done`,
      onClick: () => onChangeSubTab('planner'),
    },
    {
      id: 'battle',
      icon: '⚔️',
      titleAr: 'المعارك والتحديات',
      titleEn: 'Boss Battles',
      descAr: 'تحديات أسئلة متدرجة الصعوبة',
      descEn: 'Timed knowledge boss fights',
      onClick: () => onChangeSubTab('boss'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Campus Summary Header */}
      <div className="aster-card rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
              {ar ? '🏫 حرم أستر التعليمي (Aster Campus)' : '🏫 Aster Campus'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {ar
                ? 'مركز موحّد للمكتبة والمعامل والفصول — مرتبط مباشرة بتقدمك الحقيقي (كل 20 نجمة = 500 XP).'
                : 'One hub connecting your Library, Labs, and Classrooms — powered by your real progress (20 stars = 500 XP).'}
            </p>
          </div>
          <div className="font-mono text-xs font-bold tabular-nums px-4 py-2 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
            ⚡ {unifiedXp.toLocaleString()} XP · {stars.toLocaleString()} ★
          </div>
        </div>

        {/* 3 Core Campus Buildings */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onChangeSubTab('notes')}
            className="text-start rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0b1020]/70 hover:border-cyan-400 p-5 flex flex-col gap-2 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                <BookOpen className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-400 transition-colors" />
            </div>
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white mt-1">
              {ar ? 'المكتبة' : 'Library'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? `ملاحظاتك الذكية (${notesCount}) وملخصات ${subjectsCount} مادة.`
                : `Your smart notes (${notesCount}) and summaries across ${subjectsCount} subjects.`}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('coach')}
            className="text-start rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0b1020]/70 hover:border-purple-400 p-5 flex flex-col gap-2 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-300">
                <FlaskConical className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-purple-400 transition-colors" />
            </div>
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white mt-1">
              {ar ? 'المعامل' : 'Labs'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? 'المدرس الذكي، محاكي الامتحانات، والبطاقات التفاعلية للتطبيق العملي.'
                : 'AI Tutor, adaptive exam simulator, and interactive flashcards for practice.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChangeSubTab('classroom')}
            className="text-start rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#0b1020]/70 hover:border-emerald-400 p-5 flex flex-col gap-2 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                <GraduationCap className="w-5 h-5" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-emerald-400 transition-colors" />
            </div>
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white mt-1">
              {ar ? 'الفصول التفاعلية' : 'Classrooms'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? `انضم للفصل التفاعلي وتابع ${studyRoomsCount} طالب حاضرين الآن.`
                : `Enter the Hologram Classroom and join ${studyRoomsCount} active study peers.`}
            </p>
          </button>
        </div>
      </div>

      {/* Quick Systems Grid */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
          {ar ? '✨ مركز أنظمة Aster Pro' : '✨ Aster Pro Systems Hub'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {quickSystems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="aster-card text-start rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 hover:border-cyan-400/70 backdrop-blur-xl p-4 transition-all hover:-translate-y-0.5 cursor-pointer flex items-start gap-3"
            >
              <span className="text-2xl leading-none shrink-0 mt-0.5">{item.icon}</span>
              <div className="min-w-0">
                <div className="font-display text-sm font-extrabold text-slate-900 dark:text-white">
                  {ar ? item.titleAr : item.titleEn}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {ar ? item.descAr : item.descEn}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
