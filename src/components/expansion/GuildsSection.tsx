import { ArrowUpRight, Shield, Users } from 'lucide-react';
import { GroupStudyRoom, Lang, LeaderboardEntry } from '../../types';

interface GuildsSectionProps {
  lang: Lang;
  groupRooms: GroupStudyRoom[];
  leaderboard: LeaderboardEntry[];
  onOpenCommunityRooms: () => void;
}

export function GuildsSection({
  lang,
  groupRooms,
  leaderboard,
  onOpenCommunityRooms,
}: GuildsSectionProps) {
  const ar = lang === 'ar';
  const topMinutes = leaderboard.reduce((sum, e) => sum + Math.max(0, e.totalMinutes || 0), 0);

  return (
    <div className="space-y-6">
      <div className="au-hero-surface rounded-3xl p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-emerald-300">
            <Shield className="w-3.5 h-3.5" />
            <span>{ar ? 'الفرق والمنافسات الجماعية' : 'ASTER GUILDS & TEAMS'}</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold">
            {ar ? 'ذاكر مع فريقك وحققوا الأهداف معاً' : 'Study together as a squad'}
          </h2>
          <p className="text-xs sm:text-sm text-white/80">
            {ar
              ? 'الفرق هنا مرتبطة مباشرة بغرف المذاكرة الجماعية الحقيقية ولوحة المتصدرين.'
              : 'Squads connect directly to real live group study rooms and the shared leaderboard.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenCommunityRooms}
          className="aster-btn-pro inline-flex items-center gap-2 px-5 py-3 rounded-xl text-xs font-extrabold cursor-pointer"
        >
          <span>{ar ? 'فتح غرف المذاكرة' : 'Open Study Rooms'}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>

      {/* Live Group Rooms as Guilds */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {ar ? 'الفرق النشطة حالياً' : 'Active Study Guilds'}
        </h3>

        {groupRooms.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-8 text-center space-y-3">
            <div className="text-4xl">🛡️</div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'لا توجد فرق مفتوحة حالياً' : 'No active guilds yet'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? 'افتح قسم المجتمع والغرف علشان تنضم لأول غرفة مذاكرة جماعية.'
                : 'Open Community Study Rooms to create or join a live squad.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupRooms.map((room) => (
              <div
                key={room.id}
                className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center shrink-0">
                    <Shield className="w-5 h-5" />
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 tabular-nums">
                    <Users className="w-3 h-3" />
                    {room.targetMinutes} {ar ? 'د' : 'm'}
                  </span>
                </div>
                <div>
                  <h4 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
                    {room.title}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {room.subjectTag || (ar ? 'مذاكرة عامة' : 'General Study')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenCommunityRooms}
                  className="aster-btn-pro w-full py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {ar ? 'دخول الغرفة' : 'Join Guild Room'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Collective Community Output */}
      <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {ar ? 'مجموع تركيز مجتمع أستر' : 'Collective Aster Focus'}
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
            {topMinutes.toLocaleString()} {ar ? 'دقيقة' : 'min'}
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {ar
            ? 'الرسائل داخل الغرف والكاميرا مقصورة على حساب حمزة للحفاظ على بيئة هادئة وآمنة.'
            : 'Room chat & live camera remain admin-only (Hamza) for a calm, safe space.'}
        </div>
      </div>
    </div>
  );
}
