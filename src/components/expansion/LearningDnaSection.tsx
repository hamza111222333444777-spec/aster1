import { useState } from 'react';
import { Dna, Flame, Play, Sparkles, Target, TrendingUp } from 'lucide-react';
import { Lang, StudySession, Subject } from '../../types';

interface LearningDnaSectionProps {
  lang: Lang;
  subjects: Subject[];
  sessions: StudySession[];
  totalMinutes: number;
  streakDays: number;
  onFocusSubject?: (subjectId: string) => void;
  onAskTutor?: (prompt: string) => void;
}

export function LearningDnaSection({
  lang,
  subjects,
  sessions,
  totalMinutes,
  streakDays,
  onFocusSubject,
  onAskTutor,
}: LearningDnaSectionProps) {
  const ar = lang === 'ar';
  const [weakInput, setWeakInput] = useState('');

  const rankedSubjects = subjects
    .map((s) => {
      const pct =
        s.topicsTotal > 0 ? Math.min(100, Math.round((s.topicsDone / s.topicsTotal) * 100)) : 0;
      const sesMins = sessions
        .filter((ses) => ses.subjectId === s.id)
        .reduce((acc, ses) => acc + ses.durationMinutes, 0);
      return { ...s, pct, totalLoggedMins: Math.max(s.completedMinutes, sesMins) };
    })
    .sort((a, b) => b.pct - a.pct);

  const strongest = rankedSubjects[0] || null;
  const needsFocus =
    rankedSubjects.length > 1 ? rankedSubjects[rankedSubjects.length - 1] : null;

  const modeCounts = sessions.reduce(
    (acc, s) => {
      acc[s.mode] = (acc[s.mode] || 0) + s.durationMinutes;
      return acc;
    },
    {} as Record<string, number>
  );

  const modeLabels: { key: string; ar: string; en: string; color: string }[] = [
    { key: 'pomodoro', ar: 'بومودورو', en: 'Pomodoro', color: 'bg-violet-500' },
    { key: 'deep', ar: 'تركيز عميق', en: 'Deep Work', color: 'bg-cyan-500' },
    { key: 'sprint', ar: 'جلسة سريعة', en: 'Sprint', color: 'bg-emerald-500' },
    { key: 'manual', ar: 'مخصص / يدوي', en: 'Manual', color: 'bg-amber-500' },
  ];

  const totalModeMins = Math.max(
    1,
    Object.values(modeCounts).reduce((a, b) => a + b, 0)
  );

  const avgSessionMins =
    sessions.length > 0 ? Math.round(totalMinutes / sessions.length) : 0;

  return (
    <div className="space-y-6">
      {/* DNA Top Insights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
            <TrendingUp className="w-4 h-4" />
            <span>{ar ? 'أقوى مادة حالياً' : 'Strongest Subject'}</span>
          </div>
          <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white truncate">
            {strongest ? strongest.name : ar ? 'لا يوجد بعد' : 'None yet'}
          </div>
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {strongest ? `${strongest.pct}% ${ar ? 'إتقان' : 'mastery'}` : '—'}
          </div>
          {strongest && onFocusSubject && (
            <button
              type="button"
              onClick={() => onFocusSubject(strongest.id)}
              className="mt-auto pt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer w-fit"
            >
              <Play className="w-3 h-3" />
              <span>{ar ? 'ابدأ جلسة تركيز' : 'Focus Now'}</span>
            </button>
          )}
        </div>

        <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400 font-bold">
            <Target className="w-4 h-4" />
            <span>{ar ? 'تحتاج تركيز أكثر' : 'Needs Focus'}</span>
          </div>
          <div className="font-display text-lg font-extrabold text-slate-900 dark:text-white truncate">
            {needsFocus ? needsFocus.name : ar ? 'أضف أكثر من مادة' : 'Add more subjects'}
          </div>
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {needsFocus ? `${needsFocus.pct}% ${ar ? 'إتقان' : 'mastery'}` : '—'}
          </div>
          {needsFocus && (onAskTutor || onFocusSubject) && (
            <div className="mt-auto pt-1 flex flex-wrap items-center gap-2.5">
              {onAskTutor && (
                <button
                  type="button"
                  onClick={() =>
                    onAskTutor(
                      ar
                        ? `عندي ضعف في مادة ${needsFocus.name} (إتقان ${needsFocus.pct}%). اعملّي خطة سريعة من 3 خطوات لتحسين مستوايا فيها.`
                        : `My mastery in ${needsFocus.name} is ${needsFocus.pct}%. Give me a focused 3-step plan to catch up quickly.`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 dark:text-violet-300 hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{ar ? 'اسأل المدرس الذكي' : 'Ask AI Tutor'}</span>
                </button>
              )}
              {onFocusSubject && (
                <button
                  type="button"
                  onClick={() => onFocusSubject(needsFocus.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <Play className="w-3 h-3" />
                  <span>{ar ? 'ذاكرها' : 'Focus'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs text-violet-600 dark:text-violet-400 font-bold">
            <Dna className="w-4 h-4" />
            <span>{ar ? 'متوسط الجلسة' : 'Avg Session'}</span>
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {avgSessionMins} {ar ? 'د' : 'm'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {sessions.length} {ar ? 'جلسة مسجلة' : 'logged sessions'}
          </div>
        </div>

        <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 flex flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs text-rose-500 font-bold">
            <Flame className="w-4 h-4" />
            <span>{ar ? 'قوة الاستمرارية' : 'Consistency'}</span>
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {streakDays} {ar ? 'يوم' : 'days'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {totalMinutes} {ar ? 'دقيقة إجمالية' : 'total min'}
          </div>
        </div>
      </div>

      {/* Subject Mastery Bars */}
      <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {ar ? 'خريطة إتقان المواد' : 'Subject Mastery Map'}
        </h3>
        {rankedSubjects.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar
              ? 'أضف موادك الدراسية لعرض تحليل نقاط القوة والضعف.'
              : 'Add subjects to visualize your strengths and focus gaps.'}
          </p>
        ) : (
          <div className="space-y-4">
            {rankedSubjects.map((s) => (
              <div key={s.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                  <span className="font-bold text-slate-900 dark:text-white truncate">
                    {s.name}
                  </span>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {s.pct}% · {s.totalLoggedMins} {ar ? 'د' : 'm'}
                    </span>
                    {onAskTutor && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskTutor(
                            ar
                              ? `عايز أرفع إتقاني في مادة ${s.name} (حالياً ${s.pct}%). اشرحلي أهم 3 نقاط أبدأ بيها دلوقتي.`
                              : `Help me improve my mastery in ${s.name} (currently ${s.pct}%). What are the top 3 concepts to review next?`
                          )
                        }
                        title={ar ? 'اسأل المدرس الذكي' : 'Ask AI Tutor'}
                        className="inline-flex items-center gap-1 rounded-lg border border-violet-500/25 bg-violet-500/10 hover:bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-700 dark:text-violet-200 transition-colors cursor-pointer"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        <span>{ar ? 'خطة' : 'Plan'}</span>
                      </button>
                    )}
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      s.pct >= 70
                        ? 'bg-emerald-500'
                        : s.pct >= 35
                        ? 'bg-violet-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${s.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Focus Style Distribution */}
      <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {ar ? 'أسلوب مذاكرتك المفضل' : 'Focus Mode DNA'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {modeLabels.map((m) => {
            const mins = modeCounts[m.key] || 0;
            const pct = sessions.length > 0 ? Math.round((mins / totalModeMins) * 100) : 0;
            return (
              <div
                key={m.key}
                className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-4 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                  <span>{ar ? m.ar : m.en}</span>
                  <span className="font-mono tabular-nums">{pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div className={`h-full ${m.color}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {mins} {ar ? 'دقيقة' : 'min'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Interactive Smart Weakness Detector */}
      <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-6 space-y-3">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <Target className="w-5 h-5 text-cyan-500" />
            <span>{ar ? 'تحليل نقاط الضعف الذكي' : 'Smart Weakness Detector'}</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar
              ? 'اكتب أي مادة أو درس أو مهارة تواجه فيها صعوبة وسيضع لك المدرس الذكي خطة تقوية مباشرة.'
              : 'Enter any topic or skill you find difficult and jump right into a tailored AI Tutor plan.'}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cleaned = weakInput.trim();
            if (!cleaned || !onAskTutor) return;
            onAskTutor(
              ar
                ? `أواجه صعوبة في: ${cleaned}. حلل نقاط الضعف المحتملة واعملّي خطة مراجعة عملية من 3 خطوات + سؤال تدريب سريع.`
                : `I am struggling with: ${cleaned}. Diagnose likely gaps, give me a practical 3-step recovery plan, and ask 1 quick practice question.`
            );
            setWeakInput('');
          }}
          className="space-y-3"
        >
          <textarea
            rows={2}
            value={weakInput}
            onChange={(e) => setWeakInput(e.target.value)}
            placeholder={
              ar
                ? 'مثلاً: JavaScript، التفاضل، قواعد اللغة الإنجليزية...'
                : 'e.g. JavaScript closures, calculus derivatives, English grammar...'
            }
            className="w-full px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-y"
          />
          <button
            type="submit"
            disabled={!weakInput.trim() || !onAskTutor}
            className="aster-btn-pro inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{ar ? 'حلّل مستواي بالذكاء الاصطناعي' : 'Analyze with AI Tutor'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
