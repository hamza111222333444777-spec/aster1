import { Lang } from '../types';

export const MAX_STREAK_FREEZES = 3;
export const FREEZE_UNLOCK_DAILY_MINUTES = 25;
export const FREEZE_GUEST_STAR_COST = 30;

export interface DailyMissionDef {
  id: string;
  targetMinutes: number;
  rewardStars: number;
  titleAr: string;
  titleEn: string;
}

const DAILY_MISSION_REWARDS: Array<{ id: string; rewardStars: number }> = [
  { id: 'daily_goal_20a', rewardStars: 20 },
  { id: 'daily_goal_20b', rewardStars: 20 },
];

export interface RetentionState {
  freezesRemaining: number;
  lastFreezeEarnedWeek: string;
  lastFreezeUsedDate: string;
  claimedMissionDates: string[];
  reminderEnabled: boolean;
  reminderTime: string; // HH:MM (24h)
  lastReminderSentDate: string;
}

const DEFAULT_STATE: RetentionState = {
  freezesRemaining: 1, // 1 starter Streak Freeze shield
  lastFreezeEarnedWeek: '',
  lastFreezeUsedDate: '',
  claimedMissionDates: [],
  reminderEnabled: false,
  reminderTime: '20:00',
  lastReminderSentDate: '',
};

function storageKey(uid: string): string {
  return `tahady_retention_v1_${uid || 'guest_local'}`;
}

export function loadRetentionState(uid: string): RetentionState {
  try {
    const raw = localStorage.getItem(storageKey(uid));
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<RetentionState>;
    const freezes =
      typeof parsed.freezesRemaining === 'number' && Number.isFinite(parsed.freezesRemaining)
        ? Math.min(MAX_STREAK_FREEZES, Math.max(0, Math.round(parsed.freezesRemaining)))
        : DEFAULT_STATE.freezesRemaining;
    const claimed = Array.isArray(parsed.claimedMissionDates)
      ? parsed.claimedMissionDates.filter((d): d is string => typeof d === 'string').slice(-30)
      : [];
    const time =
      typeof parsed.reminderTime === 'string' && /^\d{2}:\d{2}$/.test(parsed.reminderTime)
        ? parsed.reminderTime
        : DEFAULT_STATE.reminderTime;
    return {
      freezesRemaining: freezes,
      lastFreezeEarnedWeek:
        typeof parsed.lastFreezeEarnedWeek === 'string' ? parsed.lastFreezeEarnedWeek : '',
      lastFreezeUsedDate:
        typeof parsed.lastFreezeUsedDate === 'string' ? parsed.lastFreezeUsedDate : '',
      claimedMissionDates: claimed,
      reminderEnabled: Boolean(parsed.reminderEnabled),
      reminderTime: time,
      lastReminderSentDate:
        typeof parsed.lastReminderSentDate === 'string' ? parsed.lastReminderSentDate : '',
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

export function saveRetentionState(uid: string, state: RetentionState): void {
  try {
    localStorage.setItem(storageKey(uid), JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function getDailyMissionForDate(
  dateStr: string,
  dailyGoalMinutes: number = 120
): DailyMissionDef {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i++) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  const safeGoal = Math.max(1, Math.round(dailyGoalMinutes || 120));
  const picked = DAILY_MISSION_REWARDS[hash % DAILY_MISSION_REWARDS.length];
  return {
    id: picked.id,
    targetMinutes: safeGoal,
    rewardStars: picked.rewardStars,
    titleAr: `خلّص هدفك اليومي (${safeGoal} دقيقة)`,
    titleEn: `Finish your daily goal (${safeGoal}m)`,
  };
}

export function getMissionTitle(mission: DailyMissionDef, lang: Lang): string {
  return lang === 'ar' ? mission.titleAr : mission.titleEn;
}

/**
 * Checks whether a missed single day should be protected by a Streak Freeze shield.
 * Returns { usedFreeze: boolean, daysGap: number }.
 */
export function shouldUseStreakFreeze(
  lastStudyDate: string,
  studyDate: string,
  freezesRemaining: number
): boolean {
  if (!lastStudyDate || lastStudyDate === studyDate || freezesRemaining <= 0) {
    return false;
  }
  const prev = new Date(`${lastStudyDate}T00:00:00`);
  const curr = new Date(`${studyDate}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  // Protect the streak when the student missed exactly 1 calendar day
  return diffDays === 2;
}
