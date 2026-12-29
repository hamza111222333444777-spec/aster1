import { Lang, UserProfile } from '../types';

export interface ScholarRankInfo {
  level: number;
  titleAr: string;
  titleEn: string;
  minMinutes: number;
  nextMinutes: number | null;
  progressPct: number;
  minutesRemaining: number;
}

export interface ScholarRankTier {
  level: number;
  minMinutes: number;
  titleAr: string;
  titleEn: string;
}

export const SCHOLAR_RANKS: ScholarRankTier[] = [
  { level: 1, minMinutes: 0, titleAr: 'طالب بداية', titleEn: 'Starter Scholar' },
  { level: 2, minMinutes: 60, titleAr: 'باحث مثابر', titleEn: 'Active Learner' },
  { level: 3, minMinutes: 300, titleAr: 'نجم تركيز', titleEn: 'Focus Explorer' },
  { level: 4, minMinutes: 900, titleAr: 'عميد المذاكرة', titleEn: 'Deep Thinker' },
  { level: 5, minMinutes: 1800, titleAr: 'أستاذ التحدي', titleEn: 'Master Scholar' },
  { level: 6, minMinutes: 3600, titleAr: 'أسطورة أستر', titleEn: 'Aster Legend' },
];

export function getScholarRank(totalMinutes: number): ScholarRankInfo {
  const safe = Math.max(0, Math.round(totalMinutes || 0));
  let idx = 0;
  for (let i = SCHOLAR_RANKS.length - 1; i >= 0; i--) {
    if (safe >= SCHOLAR_RANKS[i].minMinutes) {
      idx = i;
      break;
    }
  }
  const current = SCHOLAR_RANKS[idx];
  const next = idx < SCHOLAR_RANKS.length - 1 ? SCHOLAR_RANKS[idx + 1] : null;
  if (!next) {
    return {
      level: current.level,
      titleAr: current.titleAr,
      titleEn: current.titleEn,
      minMinutes: current.minMinutes,
      nextMinutes: null,
      progressPct: 100,
      minutesRemaining: 0,
    };
  }
  const span = Math.max(1, next.minMinutes - current.minMinutes);
  const doneInTier = safe - current.minMinutes;
  const progressPct = Math.min(100, Math.round((doneInTier / span) * 100));
  return {
    level: current.level,
    titleAr: current.titleAr,
    titleEn: current.titleEn,
    minMinutes: current.minMinutes,
    nextMinutes: next.minMinutes,
    progressPct,
    minutesRemaining: Math.max(0, next.minMinutes - safe),
  };
}

export interface StudyMilestone {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  current: number;
  target: number;
  unit: 'min' | 'days' | 'stars' | 'sessions';
  unlocked: boolean;
}

export function computeStudyMilestones(
  profile: UserProfile,
  sessionsCount: number
): StudyMilestone[] {
  const mins = Math.max(0, Math.round(profile.totalMinutes || 0));
  const streak = Math.max(0, Math.round(profile.streakDays || 0));
  const stars = Math.max(0, Math.round(profile.stars || 0));
  const ses = Math.max(sessionsCount, mins > 0 ? 1 : 0);

  return [
    {
      id: 'first_session',
      titleAr: 'الانطلاقة الأولى',
      titleEn: 'First Focus Block',
      descAr: 'أكمل جلستك الأولى في المؤقت',
      descEn: 'Finish your first tracked focus session',
      current: Math.min(1, ses),
      target: 1,
      unit: 'sessions',
      unlocked: ses >= 1,
    },
    {
      id: 'one_hour',
      titleAr: 'نادي الـ 60 دقيقة',
      titleEn: '60-Minute Club',
      descAr: 'اجمع 60 دقيقة تركيز حقيقي',
      descEn: 'Reach 60 total focused minutes',
      current: Math.min(60, mins),
      target: 60,
      unit: 'min',
      unlocked: mins >= 60,
    },
    {
      id: 'five_hours',
      titleAr: 'ماراثون 5 ساعات',
      titleEn: '5-Hour Deep Run',
      descAr: 'حقق 300 دقيقة مذاكرة موثّقة',
      descEn: 'Accumulate 300 focused minutes',
      current: Math.min(300, mins),
      target: 300,
      unit: 'min',
      unlocked: mins >= 300,
    },
    {
      id: 'streak_3',
      titleAr: 'التزام 3 أيام',
      titleEn: '3-Day Momentum',
      descAr: 'ذاكر 3 أيام متتالية بدون انقطاع',
      descEn: 'Study 3 consecutive days in a row',
      current: Math.min(3, streak),
      target: 3,
      unit: 'days',
      unlocked: streak >= 3,
    },
    {
      id: 'streak_7',
      titleAr: 'أسبوع كامل بلا توقف',
      titleEn: '7-Day Unstoppable',
      descAr: 'حافظ على سلسلة مذاكرة لمدة 7 أيام',
      descEn: 'Maintain a 7-day study streak',
      current: Math.min(7, streak),
      target: 7,
      unit: 'days',
      unlocked: streak >= 7,
    },
    {
      id: 'stars_100',
      titleAr: 'جامع الـ 100 نجمة',
      titleEn: '100-Star Scholar',
      descAr: 'احصل على 100 نجمة أستر من إنجازاتك',
      descEn: 'Earn 100 Aster Stars from study hours',
      current: Math.min(100, stars),
      target: 100,
      unit: 'stars',
      unlocked: stars >= 100,
    },
  ];
}

export function formatRankLabel(rank: ScholarRankInfo, lang: Lang): string {
  return lang === 'ar'
    ? `المستوى ${rank.level} · ${rank.titleAr}`
    : `Level ${rank.level} · ${rank.titleEn}`;
}

export const XP_PER_20_STARS = 500;
export const XP_PER_HOUR = XP_PER_20_STARS;

/**
 * Calculates XP earned when crossing one or more 20-star milestones.
 * Every 20 stars earned (from study hours or challenges) awards 500 XP.
 */
export function calculateXpForStarsGain(
  previousStars: number,
  addedStars: number
): number {
  const safePrev = Math.max(0, Math.round(previousStars || 0));
  const safeAdded = Math.max(0, Math.round(addedStars || 0));
  const prevTiers = Math.floor(safePrev / 20);
  const nextTiers = Math.floor((safePrev + safeAdded) / 20);
  return Math.max(0, nextTiers - prevTiers) * XP_PER_20_STARS;
}

/**
 * Calculates XP earned when crossing one or more 60-minute study milestones.
 * Every completed 60 minutes awards 20 stars = 500 XP.
 */
export function calculateHourlyXpEarned(
  previousTotalMinutes: number,
  addedMinutes: number
): number {
  const safePrev = Math.max(0, Math.round(previousTotalMinutes || 0));
  const safeAdded = Math.max(0, Math.round(addedMinutes || 0));
  const prevHours = Math.floor(safePrev / 60);
  const nextHours = Math.floor((safePrev + safeAdded) / 60);
  return Math.max(0, nextHours - prevHours) * XP_PER_20_STARS;
}

/**
 * Unified Aster Pro XP derived strictly from real persisted stars:
 * every 20 stars awards 500 XP (covering both 60-min study hours and challenges).
 */
export function computeStudyXp(profile: UserProfile): number {
  const stars = Math.max(0, Math.round(profile.stars || 0));
  return Math.floor(stars / 20) * XP_PER_20_STARS;
}

export function formatMilestoneUnit(
  unit: StudyMilestone['unit'],
  lang: Lang
): string {
  if (lang === 'ar') {
    if (unit === 'min') return 'د';
    if (unit === 'days') return 'يوم';
    if (unit === 'stars') return 'نجمة';
    return 'جلسة';
  }
  if (unit === 'min') return 'm';
  if (unit === 'days') return 'd';
  if (unit === 'stars') return '★';
  return 'ses';
}
