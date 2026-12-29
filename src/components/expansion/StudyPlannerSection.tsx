import { useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, Circle, Clock, Plus, Trash2 } from 'lucide-react';
import { Lang, Subject } from '../../types';

export interface PlannerTask {
  id: string;
  name: string;
  time: string;
  subjectName?: string;
  done: boolean;
  createdAt: number;
}

interface StudyPlannerSectionProps {
  lang: Lang;
  uid: string;
  subjects: Subject[];
}

export function getPlannerStorageKey(uid: string): string {
  return `aster_study_planner_v1_${uid || 'guest'}`;
}

export function loadPlannerSummary(uid: string): { total: number; done: number } {
  try {
    const raw = localStorage.getItem(getPlannerStorageKey(uid));
    if (!raw) return { total: 0, done: 0 };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { total: 0, done: 0 };
    return {
      total: parsed.length,
      done: parsed.filter((t) => Boolean(t?.done)).length,
    };
  } catch {
    return { total: 0, done: 0 };
  }
}

export function StudyPlannerSection({ lang, uid, subjects }: StudyPlannerSectionProps) {
  const ar = lang === 'ar';
  const storageKey = getPlannerStorageKey(uid);

  const [tasks, setTasks] = useState<PlannerTask[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [subjectName, setSubjectName] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setTasks(Array.isArray(parsed) ? parsed : []);
    } catch {
      setTasks([]);
    }
  }, [storageKey]);

  const persist = (next: PlannerTask[]) => {
    setTasks(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore quota errors gracefully
    }
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    const item: PlannerTask = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: clean,
      time: time || '',
      subjectName: subjectName || undefined,
      done: false,
      createdAt: Date.now(),
    };
    const sorted = [...tasks, item].sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.time && b.time) return a.time.localeCompare(b.time);
      if (a.time) return -1;
      if (b.time) return 1;
      return b.createdAt - a.createdAt;
    });
    persist(sorted);
    setName('');
    setTime('');
  };

  const toggleDone = (id: string) => {
    const next = tasks
      .map((t) => (t.id === id ? { ...t, done: !t.done } : t))
      .sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (a.time && b.time) return a.time.localeCompare(b.time);
        return b.createdAt - a.createdAt;
      });
    persist(next);
  };

  const handleDelete = (id: string) => {
    persist(tasks.filter((t) => t.id !== id));
  };

  const doneCount = tasks.filter((t) => t.done).length;
  const pct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="aster-card rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-cyan-400/20 text-purple-600 dark:text-purple-300 border border-purple-400/25">
              <CalendarClock className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {ar ? 'مخطط المذاكرة اليومي' : 'Smart Study Planner'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'رتّب مهامك وأوقاتها بوضوح لتركيز أعلى.'
                  : 'Schedule your daily study tasks with clear times.'}
              </p>
            </div>
          </div>

          <span className="font-mono text-xs font-bold tabular-nums px-3 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
            {doneCount} / {tasks.length} ({pct}%)
          </span>
        </div>

        <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>

        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={ar ? 'مهمة المذاكرة...' : 'Study task...'}
            className="sm:col-span-5 px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            aria-label={ar ? 'الوقت' : 'Task time'}
            className="sm:col-span-2 px-3 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
          />
          <select
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            className="sm:col-span-3 px-3 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <option value="">{ar ? 'أي مادة' : 'Any subject'}</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!name.trim()}
            className="sm:col-span-2 aster-btn-pro inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            <span>{ar ? 'إضافة' : 'Add'}</span>
          </button>
        </form>
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          {ar
            ? 'لا توجد مهام مجدولة بعد. أضف أول مهمة مذاكرة لهذا اليوم.'
            : 'No scheduled tasks yet. Add your first study block for today.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`aster-card rounded-2xl border px-4 py-3.5 flex items-center justify-between gap-3 transition-all ${
                task.done
                  ? 'border-emerald-500/25 bg-emerald-500/[0.06] opacity-80'
                  : 'border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleDone(task.id)}
                className="flex items-center gap-3 min-w-0 flex-1 text-start cursor-pointer"
              >
                {task.done ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="w-5 h-5 text-slate-400 hover:text-cyan-400 shrink-0" />
                )}
                <div className="min-w-0">
                  <div
                    className={`text-sm font-bold truncate ${
                      task.done
                        ? 'line-through text-slate-500 dark:text-slate-400'
                        : 'text-slate-900 dark:text-white'
                    }`}
                  >
                    {task.name}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {task.time || (ar ? 'بدون وقت' : 'Anytime')}
                    </span>
                    {task.subjectName && (
                      <span className="px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-700 dark:text-violet-200 font-bold text-[10px]">
                        {task.subjectName}
                      </span>
                    )}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleDelete(task.id)}
                aria-label={ar ? 'حذف المهمة' : 'Delete task'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
