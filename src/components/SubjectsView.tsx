import { useState } from 'react';
import { Minus, Play, Plus, Trash2 } from 'lucide-react';
import { Dictionary } from '../i18n';
import { Subject, SubjectColor } from '../types';

interface SubjectsViewProps {
  t: Dictionary;
  subjects: Subject[];
  onCreateSubject: (input: {
    name: string;
    category: string;
    color: SubjectColor;
    targetMinutesPerWeek: number;
    topicsTotal: number;
  }) => Promise<void> | void;
  onUpdateTopics: (subjectId: string, nextDone: number, total: number) => void;
  onDeleteSubject: (subjectId: string) => void;
  onFocusSubject: (subjectId: string) => void;
}

const SWATCH_MAP: Record<SubjectColor, string> = {
  amber: 'bg-amber-500',
  sky: 'bg-sky-500',
  emerald: 'bg-emerald-500',
  rose: 'bg-rose-500',
  indigo: 'bg-indigo-500',
  slate: 'bg-slate-500',
};

export function SubjectsView({
  t,
  subjects,
  onCreateSubject,
  onUpdateTopics,
  onDeleteSubject,
  onFocusSubject,
}: SubjectsViewProps) {
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState<SubjectColor>('amber');
  const [targetMinutes, setTargetMinutes] = useState('300');
  const [topicsTotal, setTopicsTotal] = useState('12');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onCreateSubject({
        name: name.trim(),
        category: category.trim() || 'General',
        color,
        targetMinutesPerWeek: Math.min(
          5000,
          Math.max(30, parseInt(targetMinutes, 10) || 300)
        ),
        topicsTotal: Math.min(500, Math.max(1, parseInt(topicsTotal, 10) || 10)),
      });
      setName('');
      setCategory('');
      setColor('amber');
      setTargetMinutes('300');
      setTopicsTotal('12');
      setShowModal(false);
    } catch {
      // App displays toast error; keep modal open so user can retry
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {t.subjectsTitle}
        </h2>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="aster-btn-pro inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>{t.addSubjectBtn}</span>
        </button>
      </div>

      {subjects.length === 0 ? (
        <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-10 text-center space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {t.noSubjectsEmpty}
          </p>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="aster-btn-pro px-4 py-2 text-sm font-semibold rounded-lg cursor-pointer"
          >
            {t.addSubjectBtn}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {subjects.map((sub) => {
            const pct = Math.min(
              100,
              Math.round(
                (sub.completedMinutes / Math.max(1, sub.targetMinutesPerWeek)) *
                  100
              )
            );
            const barColor = SWATCH_MAP[sub.color] || 'bg-amber-500';
            return (
              <div
                key={sub.id}
                className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {sub.name}
                      </h3>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span>{sub.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {sub.completedMinutes}/{sub.targetMinutesPerWeek}{' '}
                          {t.minsUnit}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteSubject(sub.id)}
                      aria-label={`${t.deleteBtn} ${sub.name}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Weekly Hours Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{t.weeklyTargetLabel}</span>
                      <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-300">
                        {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-[width] duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Chapter Counter & Focus Launch */}
                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTopics(
                          sub.id,
                          Math.max(0, sub.topicsDone - 1),
                          sub.topicsTotal
                        )
                      }
                      disabled={sub.topicsDone <= 0}
                      aria-label="Decrease completed chapters"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 min-w-[72px] text-center">
                      {sub.topicsDone}/{sub.topicsTotal} {t.chaptersDone}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTopics(
                          sub.id,
                          Math.min(sub.topicsTotal, sub.topicsDone + 1),
                          sub.topicsTotal
                        )
                      }
                      disabled={sub.topicsDone >= sub.topicsTotal}
                      aria-label="Increase completed chapters"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onFocusSubject(sub.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{t.studyNowBtn}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Subject Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-violet-500/30 bg-white dark:bg-[#121a30] p-6 space-y-5">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.addSubjectBtn}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.subjectNameLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  {t.subjectCategoryLabel}
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="STEM / Humanities"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {t.weeklyTargetLabel}
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={5000}
                    value={targetMinutes}
                    onChange={(e) => setTargetMinutes(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    {t.topicsTotalLabel}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={topicsTotal}
                    onChange={(e) => setTopicsTotal(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                  {t.colorLabel}
                </span>
                <div className="flex items-center gap-2.5">
                  {(Object.keys(SWATCH_MAP) as SubjectColor[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      aria-label={c}
                      className={`w-7 h-7 rounded-full ${SWATCH_MAP[c]} cursor-pointer transition-transform ${
                        color === c
                          ? 'ring-2 ring-offset-2 ring-amber-500 dark:ring-offset-[#131A2A] scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  {t.saveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
