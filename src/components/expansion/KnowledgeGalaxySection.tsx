import { useState } from 'react';
import { BookOpen, Bot, Rocket, Sparkles } from 'lucide-react';
import { Lang, NavTab, Subject, SubjectColor } from '../../types';

interface KnowledgeGalaxySectionProps {
  lang: Lang;
  subjects: Subject[];
  onFocusSubject: (subjectId: string) => void;
  onNavigate: (tab: NavTab) => void;
}

const PLANET_PALETTE: Record<SubjectColor, { orb: string; ring: string; emoji: string }> = {
  amber: { orb: 'from-amber-400 to-orange-600', ring: 'border-amber-400/50', emoji: '🌞' },
  sky: { orb: 'from-sky-400 to-blue-600', ring: 'border-sky-400/50', emoji: '🌍' },
  emerald: { orb: 'from-emerald-400 to-teal-600', ring: 'border-emerald-400/50', emoji: '🪐' },
  rose: { orb: 'from-rose-400 to-pink-600', ring: 'border-rose-400/50', emoji: '☄️' },
  indigo: { orb: 'from-violet-400 to-indigo-600', ring: 'border-violet-400/50', emoji: '🔮' },
  slate: { orb: 'from-slate-400 to-slate-600', ring: 'border-slate-400/50', emoji: '🌙' },
};

export function KnowledgeGalaxySection({
  lang,
  subjects,
  onFocusSubject,
  onNavigate,
}: KnowledgeGalaxySectionProps) {
  const ar = lang === 'ar';
  const [selectedId, setSelectedId] = useState<string>(subjects[0]?.id || '');

  const selected = subjects.find((s) => s.id === selectedId) || subjects[0] || null;
  const totalTopicsDone = subjects.reduce((sum, s) => sum + Math.max(0, s.topicsDone || 0), 0);
  const totalTopicsAll = subjects.reduce((sum, s) => sum + Math.max(0, s.topicsTotal || 0), 0);
  const overallMastery =
    totalTopicsAll > 0 ? Math.min(100, Math.round((totalTopicsDone / totalTopicsAll) * 100)) : 0;

  return (
    <div className="space-y-6">
      {/* Galaxy Overview Banner */}
      <div className="au-hero-surface rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-cyan-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{ar ? 'مجرة المعرفة التفاعلية' : 'KNOWLEDGE GALAXY'}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            {ar ? 'كل مادة كوكب مضيء في مجرتك' : 'Every subject is a living planet'}
          </h2>
          <p className="text-xs sm:text-sm text-white/80">
            {ar
              ? 'إنهاء الدروس وساعات المذاكرة يضيء الكوكب ويقربك من الإتقان الكامل.'
              : 'Completing lessons and focus minutes lights up each planet toward 100% mastery.'}
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md px-5 py-4 text-center shrink-0">
          <div className="text-[11px] uppercase tracking-wider text-white/75">
            {ar ? 'إضاءة المجرة' : 'Galaxy Mastery'}
          </div>
          <div className="font-mono text-3xl font-extrabold tabular-nums mt-1">
            {overallMastery}%
          </div>
          <div className="text-[11px] font-mono text-cyan-200 tabular-nums">
            {totalTopicsDone} / {totalTopicsAll} {ar ? 'درس' : 'topics'}
          </div>
        </div>
      </div>

      {subjects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-8 text-center space-y-3">
          <div className="text-5xl">🪐</div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {ar ? 'مجرتك لسه فاضية!' : 'No planets yet!'}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar
              ? 'أضف أول مادة دراسية علشان تظهر ككوكب جديد داخل مجرة المعرفة.'
              : 'Add your first subject to spawn a glowing planet inside Knowledge Galaxy.'}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="aster-btn-pro inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>{ar ? 'إضافة مادة الآن' : 'Add Subjects'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Planet Constellation Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjects.map((subj) => {
              const pal = PLANET_PALETTE[subj.color] || PLANET_PALETTE.indigo;
              const topicPct =
                subj.topicsTotal > 0
                  ? Math.min(100, Math.round((subj.topicsDone / subj.topicsTotal) * 100))
                  : 0;
              const isSelected = selected?.id === subj.id;

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSelectedId(subj.id)}
                  className={`au-world-card text-start rounded-2xl border p-5 bg-white dark:bg-[#111626] space-y-4 cursor-pointer ${
                    isSelected
                      ? `${pal.ring} ring-2 ring-[var(--aster-accent-1)]/40`
                      : 'border-slate-200 dark:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`w-14 h-14 rounded-full bg-gradient-to-br ${pal.orb} flex items-center justify-center text-2xl shadow-lg shrink-0`}
                      style={{ opacity: Math.max(0.45, topicPct / 100 + 0.35) }}
                    >
                      {pal.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {subj.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {subj.category}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-extrabold tabular-nums text-violet-600 dark:text-violet-300 shrink-0">
                      {topicPct}%
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${pal.orb} transition-all duration-500`}
                        style={{ width: `${topicPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      <span>
                        {subj.topicsDone}/{subj.topicsTotal} {ar ? 'درس' : 'topics'}
                      </span>
                      <span>
                        {subj.completedMinutes}/{subj.targetMinutesPerWeek} {ar ? 'د' : 'm'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Planet Inspector */}
          {selected && (
            <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14182b] p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-300">
                  {ar ? 'الكوكب المحدد' : 'SELECTED PLANET'}
                </div>
                <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  {selected.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {ar
                    ? `أنهيت ${selected.topicsDone} من ${selected.topicsTotal} درس وذاكرت ${selected.completedMinutes} دقيقة.`
                    : `${selected.topicsDone} of ${selected.topicsTotal} topics completed · ${selected.completedMinutes} focused minutes.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onFocusSubject(selected.id)}
                  className="aster-btn-pro inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  <Rocket className="w-4 h-4" />
                  <span>{ar ? 'ابدأ مذاكرة الكوكب' : 'Focus This Planet'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('coach')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  <span>{ar ? 'اسأل المساعد الذكي' : 'Ask AI Coach'}</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
