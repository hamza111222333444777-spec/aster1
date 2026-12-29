import { CalendarClock, CheckCircle2, Sparkles } from 'lucide-react';
import { Lang, NavTab } from '../../types';
import { WORLD_EVENTS } from '../../utils/asterExpansion';

interface WorldEventsSectionProps {
  lang: Lang;
  weeklyMinutes: number;
  streakDays: number;
  sessionsCount: number;
  onNavigate: (tab: NavTab) => void;
}

function getDaysLeftInWeek(): number {
  const now = new Date();
  const day = now.getDay(); // 0=Sun..6=Sat
  return Math.max(1, 7 - day);
}

export function WorldEventsSection({
  lang,
  weeklyMinutes,
  streakDays,
  sessionsCount,
  onNavigate,
}: WorldEventsSectionProps) {
  const ar = lang === 'ar';
  const daysLeft = getDaysLeftInWeek();

  return (
    <div className="space-y-6">
      <div className="au-hero-surface rounded-3xl p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-amber-300">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{ar ? 'الأحداث الأسبوعية النشطة' : 'ACTIVE WORLD EVENTS'}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            {ar ? 'كل أسبوع مغامرة جديدة' : 'Fresh seasonal quests every week'}
          </h2>
          <p className="text-xs sm:text-sm text-white/80">
            {ar
              ? 'الأحداث مربوطة تلقائياً بساعات مذاكرتك الحقيقية وسلسلة التزامك.'
              : 'Events track your real weekly minutes, streak days, and logged sessions automatically.'}
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-3 flex items-center gap-2.5">
          <CalendarClock className="w-5 h-5 text-cyan-300" />
          <div>
            <div className="text-[10px] uppercase tracking-wider text-white/70">
              {ar ? 'متبقي هذا الأسبوع' : 'ENDS IN'}
            </div>
            <div className="font-mono text-base font-extrabold tabular-nums">
              {daysLeft} {ar ? 'أيام' : 'days'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {WORLD_EVENTS.map((ev) => {
          const current =
            ev.metric === 'weeklyMinutes'
              ? weeklyMinutes
              : ev.metric === 'streakDays'
              ? streakDays
              : sessionsCount;
          const pct = Math.min(100, Math.round((current / Math.max(1, ev.target)) * 100));
          const done = current >= ev.target;

          return (
            <div
              key={ev.id}
              className={`rounded-3xl border bg-white dark:bg-[#111626] bg-gradient-to-br ${ev.accent} p-6 flex flex-col justify-between gap-4`}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between">
                  <span className="text-4xl leading-none select-none">{ev.icon}</span>
                  {done && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      {ar ? 'مكتمل' : 'Done'}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                  {ar ? ev.titleAr : ev.titleEn}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {ar ? ev.descAr : ev.descEn}
                </p>
                <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-300">
                  {ar ? `الوسام: ${ev.rewardAr}` : `Reward: ${ev.rewardEn}`}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <span>
                    {Math.min(current, ev.target)} / {ev.target}
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      done ? 'bg-emerald-500' : 'bg-gradient-to-r from-violet-500 to-cyan-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('arena')}
                  className="aster-btn-pro w-full py-2 rounded-xl text-xs font-bold cursor-pointer mt-1"
                >
                  {done
                    ? ar
                      ? 'تم الإنجاز — واصل التقدم'
                      : 'Completed — Keep Going'
                    : ar
                    ? 'اذهب للمذاكرة الآن'
                    : 'Study to Progress'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
