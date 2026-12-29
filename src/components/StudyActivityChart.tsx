import { useMemo, useState } from 'react';
import { getLocalDateString } from '../services/studyStore';
import { Lang, StudySession } from '../types';

interface StudyActivityChartProps {
  lang: Lang;
  sessions: StudySession[];
  dailyGoalMinutes: number;
}

const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function StudyActivityChart({
  lang,
  sessions,
  dailyGoalMinutes,
}: StudyActivityChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const ar = lang === 'ar';

  const points = useMemo(() => {
    const out: {
      date: string;
      dayLabel: string;
      minutes: number;
    }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);
      const minutes = sessions
        .filter((s) => s.studyDate === dateStr)
        .reduce((acc, s) => acc + s.durationMinutes, 0);
      out.push({
        date: dateStr,
        dayLabel: ar ? AR_DAYS[d.getDay()] : EN_DAYS[d.getDay()],
        minutes,
      });
    }
    return out;
  }, [sessions, ar]);

  const total7d = useMemo(
    () => points.reduce((acc, p) => acc + p.minutes, 0),
    [points]
  );

  const maxVal = Math.max(
    dailyGoalMinutes > 0 ? dailyGoalMinutes : 60,
    ...points.map((p) => p.minutes),
    60
  );

  const W = 560;
  const H = 200;
  const PAD_L = 34;
  const PAD_R = 16;
  const PAD_T = 18;
  const PAD_B = 28;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const coords = points.map((p, i) => {
    const x = PAD_L + (i / Math.max(1, points.length - 1)) * innerW;
    const y = PAD_T + innerH - (p.minutes / maxVal) * innerH;
    return { ...p, x, y };
  });

  // Smooth cubic bezier line path
  const linePath = coords
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = coords[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(' ');

  const areaPath =
    coords.length > 0
      ? `${linePath} L ${coords[coords.length - 1].x} ${PAD_T + innerH} L ${coords[0].x} ${PAD_T + innerH} Z`
      : '';

  const goalY = PAD_T + innerH - (Math.min(maxVal, dailyGoalMinutes) / maxVal) * innerH;
  const yTicks = [0, Math.round(maxVal / 2), Math.round(maxVal)];

  const hovered = hoveredIdx !== null ? coords[hoveredIdx] : null;

  return (
    <div className="aster-card aster-fade-up border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/82 p-5 sm:p-6 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {ar ? 'نشاط المذاكرة' : 'Study Activity'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar
              ? `آخر 7 أيام · ${total7d} دقيقة مسجلة`
              : `Last 7 days · ${total7d} mins logged`}
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-violet-600 dark:text-cyan-400">
          {ar ? `الهدف: ${dailyGoalMinutes} د/يوم` : `Goal: ${dailyGoalMinutes}m/day`}
        </span>
      </div>

      <div className="relative w-full" dir="ltr">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-48 sm:h-52 overflow-visible"
          role="img"
          aria-label={ar ? 'مخطط نشاط المذاكرة لآخر 7 أيام' : '7-day study activity chart'}
        >
          <defs>
            <linearGradient id="asterAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#9865ff" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#42c8ff" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="asterLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#9865ff" />
              <stop offset="100%" stopColor="#42c8ff" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid */}
          {yTicks.map((val) => {
            const y = PAD_T + innerH - (val / maxVal) * innerH;
            return (
              <g key={val}>
                <line
                  x1={PAD_L}
                  y1={y}
                  x2={W - PAD_R}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-white/10"
                  strokeWidth="1"
                />
                <text
                  x={PAD_L - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Daily Goal Dashed Reference */}
          <line
            x1={PAD_L}
            y1={goalY}
            x2={W - PAD_R}
            y2={goalY}
            stroke="#22d3ee"
            strokeOpacity="0.45"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          {/* Area & Line */}
          {areaPath && <path d={areaPath} fill="url(#asterAreaGrad)" />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="url(#asterLineGrad)"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          )}

          {/* Points & X-axis labels */}
          {coords.map((pt, i) => {
            const isHovered = hoveredIdx === i;
            return (
              <g
                key={pt.date}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(i)}
                className="cursor-pointer"
              >
                <rect
                  x={pt.x - 24}
                  y={PAD_T}
                  width={48}
                  height={innerH + 22}
                  fill="transparent"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 6 : 4}
                  fill={isHovered ? '#22d3ee' : '#9865ff'}
                  stroke="#0f172a"
                  strokeWidth="1.8"
                />
                <text
                  x={pt.x}
                  y={H - 6}
                  textAnchor="middle"
                  className={`text-[10px] font-sans ${
                    isHovered
                      ? 'fill-violet-600 dark:fill-cyan-300 font-semibold'
                      : 'fill-slate-500 dark:fill-slate-400'
                  }`}
                >
                  {pt.dayLabel}
                </text>
              </g>
            );
          })}
        </svg>

        {hovered && (
          <div
            className="pointer-events-none absolute top-1 end-2 rounded-lg border border-violet-500/35 bg-white/95 dark:bg-[#0d1428]/95 px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-900 dark:text-slate-100 shadow-lg"
          >
            {hovered.dayLabel} ({hovered.date.slice(5)}):{' '}
            <span className="font-bold text-violet-600 dark:text-cyan-400">
              {hovered.minutes} {ar ? 'د' : 'm'}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
