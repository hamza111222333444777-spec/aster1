import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Challenge,
  ChallengeMetric,
  CheerType,
  CommunityParticipant,
  FocusMode,
  FriendChallenge,
  Lang,
  LeaderboardEntry,
  LiveCheckInMediaMode,
  ProgressBackupSummary,
  StudyRoomEntry,
  StudySession,
  Subject,
  SubjectColor,
  UserProfile,
  WeeklyScoreEntry,
  WeeklyWinnerEntry,
} from '../types';

const LOCAL_KEY = 'tahady_elmzakra_aster_v2';
const LOCAL_BACKUP_KEY = 'tahady_elmzakra_aster_backup_v1';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getFutureDateString(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return getLocalDateString(d);
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export const STARS_PER_HOUR = 20;
export const WEEKLY_WINNER_BONUS_STARS = 10;
export const PERSONAL_CHALLENGE_REWARD_STARS = 20;
export const ADMIN_UID = 'cjGLIQf5S2SwmpkUO9TYMj5sQHu2';
const DOC_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function isValidDocId(id: unknown): id is string {
  return typeof id === 'string' && DOC_ID_REGEX.test(id);
}

export function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  let out = '';
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if ((code >= 0 && code <= 31 && code !== 10) || code === 127) {
      continue;
    }
    out += value[i];
  }
  return out.trim().slice(0, maxLen);
}

export function isAdminAccount(
  user: {
    uid?: string | null;
    emailVerified?: boolean;
  } | null
): boolean {
  return Boolean(user && user.emailVerified === true && user.uid === ADMIN_UID);
}

export function getWeekStartDateString(dateInput: string | Date = new Date()): string {
  const d =
    typeof dateInput === 'string'
      ? new Date(`${dateInput}T12:00:00`)
      : new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate(), 12);
  if (Number.isNaN(d.getTime())) {
    return getWeekStartDateString(new Date());
  }
  const dayOffsetFromMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dayOffsetFromMonday);
  return getLocalDateString(d);
}

export function getPreviousWeekStartDateString(date: Date = new Date()): string {
  const currentStart = getWeekStartDateString(date);
  const d = new Date(`${currentStart}T12:00:00`);
  d.setDate(d.getDate() - 7);
  return getLocalDateString(d);
}

export function formatWeekRangeLabel(weekId: string, lang: Lang): string {
  const start = new Date(`${weekId}T12:00:00`);
  if (Number.isNaN(start.getTime())) return weekId;
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const fmt = new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
    day: 'numeric',
  });
  return `${fmt.format(start)} – ${fmt.format(end)}`;
}

export function extractTimestampLocalDate(ts: unknown): string {
  if (!ts || typeof ts !== 'object') return '';
  if ('toDate' in ts && typeof (ts as { toDate?: unknown }).toDate === 'function') {
    const d = (ts as { toDate: () => Date }).toDate();
    return Number.isNaN(d.getTime()) ? '' : getLocalDateString(d);
  }
  if ('seconds' in ts && typeof (ts as { seconds?: unknown }).seconds === 'number') {
    const d = new Date((ts as { seconds: number }).seconds * 1000);
    return Number.isNaN(d.getTime()) ? '' : getLocalDateString(d);
  }
  return '';
}

export function sumMinutesForWeek(
  sessions: StudySession[],
  weekId: string
): number {
  return sessions.reduce((sum, ses) => {
    if (getWeekStartDateString(ses.studyDate) === weekId) {
      return sum + Math.max(0, ses.durationMinutes || 0);
    }
    return sum;
  }, 0);
}

export function calculateHourlyStarsEarned(
  previousTotalMinutes: number,
  addedMinutes: number
): number {
  const safePrev = Math.max(0, previousTotalMinutes);
  const safeAdded = Math.max(0, addedMinutes);
  const prevHours = Math.floor(safePrev / 60);
  const nextHours = Math.floor((safePrev + safeAdded) / 60);
  const completedHours = Math.max(0, nextHours - prevHours);
  return Math.min(5000, completedHours * STARS_PER_HOUR);
}

export function computeNextStreak(
  lastStudyDate: string,
  currentStreak: number,
  studyDate: string,
  useFreeze = false
): number {
  if (!lastStudyDate) return 1;
  if (lastStudyDate === studyDate) return Math.max(1, currentStreak);

  const prev = new Date(`${lastStudyDate}T00:00:00`);
  const curr = new Date(`${studyDate}T00:00:00`);
  const diffDays = Math.round(
    (curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays === 1) return currentStreak + 1;
  if (diffDays === 2 && useFreeze && currentStreak > 0) return currentStreak + 1;
  if (diffDays > 1) return 1;
  return Math.max(1, currentStreak);
}

export async function claimDailyMissionCloudBonus(
  uid: string,
  profile: UserProfile,
  rewardStars: number
): Promise<number> {
  const safeReward = Math.min(50, Math.max(1, Math.round(rewardStars)));
  const userRef = doc(db, 'users', uid);
  const lbRef = doc(db, 'leaderboard', uid);

  try {
    return await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      const uData = userSnap.exists()
        ? (userSnap.data() as Partial<UserProfile>)
        : null;
      const baseStars = uData
        ? Math.max(0, Math.round(Number(uData.stars) || 0))
        : Math.max(0, Math.round(profile.stars || 0));
      const safeName =
        sanitizeText(uData?.displayName || profile.displayName, 80) ||
        'Aster Scholar';
      const safeMinutes = uData
        ? Math.min(10000000, Math.max(0, Math.round(Number(uData.totalMinutes) || 0)))
        : Math.min(10000000, Math.max(0, Math.round(profile.totalMinutes || 0)));
      const safeStreak = uData
        ? Math.min(36500, Math.max(0, Math.round(Number(uData.streakDays) || 0)))
        : Math.min(36500, Math.max(0, Math.round(profile.streakDays || 0)));

      const nextStars = Math.min(100000000, baseStars + safeReward);
      tx.update(userRef, {
        stars: nextStars,
        updatedAt: serverTimestamp(),
      });
      tx.set(lbRef, {
        uid,
        displayName: safeName,
        totalMinutes: safeMinutes,
        stars: nextStars,
        streakDays: safeStreak,
        updatedAt: serverTimestamp(),
      });
      return nextStars;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export interface LocalWorkspaceState {
  profile: UserProfile;
  subjects: Subject[];
  sessions: StudySession[];
  challenges: Challenge[];
}

export function createStarterLocalState(lang: Lang = 'en'): LocalWorkspaceState {
  return {
    profile: {
      uid: 'guest_local',
      displayName: lang === 'ar' ? 'طالب أستر' : 'Aster Scholar',
      dailyGoalMinutes: 120,
      totalMinutes: 0,
      stars: 0,
      streakDays: 0,
      lastStudyDate: '',
      preferredLang: lang,
    },
    subjects: [
      {
        id: 'sub_physics_1',
        ownerId: 'guest_local',
        name: lang === 'ar' ? 'الفيزياء الحديثة' : 'Modern Physics',
        category: lang === 'ar' ? 'علمي' : 'STEM',
        color: 'sky',
        targetMinutesPerWeek: 300,
        completedMinutes: 0,
        topicsDone: 0,
        topicsTotal: 12,
      },
      {
        id: 'sub_math_1',
        ownerId: 'guest_local',
        name: lang === 'ar' ? 'التفاضل والتكامل' : 'Calculus & Algebra',
        category: lang === 'ar' ? 'رياضيات' : 'Mathematics',
        color: 'amber',
        targetMinutesPerWeek: 360,
        completedMinutes: 0,
        topicsDone: 0,
        topicsTotal: 14,
      },
      {
        id: 'sub_cs_1',
        ownerId: 'guest_local',
        name: lang === 'ar' ? 'هياكل البيانات' : 'Algorithms & CS',
        category: lang === 'ar' ? 'برمجة' : 'Computing',
        color: 'emerald',
        targetMinutesPerWeek: 240,
        completedMinutes: 0,
        topicsDone: 0,
        topicsTotal: 10,
      },
    ],
    sessions: [],
    challenges: [
      {
        id: 'chal_starter_1',
        ownerId: 'guest_local',
        title:
          lang === 'ar'
            ? 'تحدي 120 دقيقة تركيز'
            : '120-Minute Focus Sprint',
        metricType: 'minutes',
        targetValue: 120,
        currentValue: 0,
        rewardStars: PERSONAL_CHALLENGE_REWARD_STARS,
        status: 'active',
        dueDate: getFutureDateString(5),
      },
      {
        id: 'chal_starter_2',
        ownerId: 'guest_local',
        title:
          lang === 'ar' ? 'سلسلة 3 أيام متتالية' : '3-Day Study Streak',
        metricType: 'streak',
        targetValue: 3,
        currentValue: 0,
        rewardStars: PERSONAL_CHALLENGE_REWARD_STARS,
        status: 'active',
        dueDate: getFutureDateString(7),
      },
    ],
  };
}

export function loadLocalWorkspace(lang: Lang = 'en'): LocalWorkspaceState {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) {
      const initial = createStarterLocalState(lang);
      localStorage.setItem(LOCAL_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return createStarterLocalState(lang);
    }
    const fallback = createStarterLocalState(lang);
    const obj = parsed as Partial<LocalWorkspaceState>;
    const rawProfile =
      obj.profile && typeof obj.profile === 'object' ? obj.profile : fallback.profile;
    return {
      profile: {
        uid: 'guest_local',
        displayName:
          sanitizeText(rawProfile.displayName, 80) || fallback.profile.displayName,
        dailyGoalMinutes: Math.min(
          720,
          Math.max(15, Math.round(Number(rawProfile.dailyGoalMinutes) || 120))
        ),
        totalMinutes: Math.min(
          10000000,
          Math.max(0, Math.round(Number(rawProfile.totalMinutes) || 0))
        ),
        stars: Math.min(
          100000000,
          Math.max(0, Math.round(Number(rawProfile.stars) || 0))
        ),
        streakDays: Math.min(
          36500,
          Math.max(0, Math.round(Number(rawProfile.streakDays) || 0))
        ),
        lastStudyDate:
          typeof rawProfile.lastStudyDate === 'string' &&
          /^$|^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(rawProfile.lastStudyDate)
            ? rawProfile.lastStudyDate
            : '',
        preferredLang: rawProfile.preferredLang === 'ar' ? 'ar' : 'en',
      },
      subjects: Array.isArray(obj.subjects) ? obj.subjects : fallback.subjects,
      sessions: Array.isArray(obj.sessions) ? obj.sessions : [],
      challenges: Array.isArray(obj.challenges) ? obj.challenges : fallback.challenges,
    };
  } catch {
    return createStarterLocalState(lang);
  }
}

export function saveLocalWorkspace(state: LocalWorkspaceState): void {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalProgressBackup(state: LocalWorkspaceState): void {
  try {
    localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalProgressBackup(
  lang: Lang
): LocalWorkspaceState | null {
  try {
    const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return null;
    }
    const obj = parsed as Partial<LocalWorkspaceState>;
    const rawProfile =
      obj.profile && typeof obj.profile === 'object' ? obj.profile : null;
    if (!rawProfile) return null;
    const stars = Math.min(
      100000000,
      Math.max(0, Math.round(Number(rawProfile.stars) || 0))
    );
    const totalMinutes = Math.min(
      10000000,
      Math.max(0, Math.round(Number(rawProfile.totalMinutes) || 0))
    );
    const streakDays = Math.min(
      36500,
      Math.max(0, Math.round(Number(rawProfile.streakDays) || 0))
    );
    if (stars === 0 && totalMinutes === 0 && streakDays === 0) return null;
    const fallback = createStarterLocalState(lang);
    return {
      profile: {
        uid: 'guest_local',
        displayName:
          sanitizeText(rawProfile.displayName, 80) ||
          fallback.profile.displayName,
        dailyGoalMinutes: Math.min(
          720,
          Math.max(15, Math.round(Number(rawProfile.dailyGoalMinutes) || 120))
        ),
        totalMinutes,
        stars,
        streakDays,
        lastStudyDate:
          typeof rawProfile.lastStudyDate === 'string' &&
          /^$|^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(rawProfile.lastStudyDate)
            ? rawProfile.lastStudyDate
            : '',
        preferredLang: rawProfile.preferredLang === 'ar' ? 'ar' : 'en',
      },
      subjects: Array.isArray(obj.subjects) ? obj.subjects : fallback.subjects,
      sessions: Array.isArray(obj.sessions) ? obj.sessions : [],
      challenges: Array.isArray(obj.challenges)
        ? obj.challenges
        : fallback.challenges,
    };
  } catch {
    return null;
  }
}

export function clearLocalProgressBackup(): void {
  try {
    localStorage.removeItem(LOCAL_BACKUP_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function toBackupSummary(
  state: LocalWorkspaceState | null
): ProgressBackupSummary | null {
  if (!state) return null;
  return {
    stars: state.profile.stars,
    totalMinutes: state.profile.totalMinutes,
    streakDays: state.profile.streakDays,
  };
}

// --- Firestore Cloud Operations ---

export async function ensureCloudUserAndDefaults(
  uid: string,
  displayName: string,
  preferredLang: Lang,
  customNameOverride?: string
): Promise<UserProfile> {
  const userRef = doc(db, 'users', uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const chosenName = (
    customNameOverride?.trim() ||
    displayName?.trim() ||
    'Aster Scholar'
  ).slice(0, 80);

  if (!snap.exists()) {
    const newProfile: UserProfile = {
      uid,
      displayName: chosenName,
      dailyGoalMinutes: 120,
      totalMinutes: 0,
      stars: 0,
      streakDays: 0,
      lastStudyDate: '',
      preferredLang,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(userRef, newProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }

    try {
      const batch = writeBatch(db);
      const sub1 = doc(db, 'users', uid, 'subjects', generateSafeId('sub'));
      const sub2 = doc(db, 'users', uid, 'subjects', generateSafeId('sub'));
      batch.set(sub1, {
        ownerId: uid,
        name: preferredLang === 'ar' ? 'الفيزياء الحديثة' : 'Modern Physics',
        category: preferredLang === 'ar' ? 'علمي' : 'Science',
        color: 'sky',
        targetMinutesPerWeek: 300,
        completedMinutes: 0,
        topicsDone: 0,
        topicsTotal: 10,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(sub2, {
        ownerId: uid,
        name: preferredLang === 'ar' ? 'الرياضيات' : 'Mathematics',
        category: preferredLang === 'ar' ? 'أساسي' : 'Core',
        color: 'amber',
        targetMinutesPerWeek: 360,
        completedMinutes: 0,
        topicsDone: 0,
        topicsTotal: 12,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const chal1 = doc(db, 'users', uid, 'challenges', generateSafeId('chal'));
      batch.set(chal1, {
        ownerId: uid,
        title:
          preferredLang === 'ar'
            ? 'تحدي 120 دقيقة مذاكرة'
            : '120-Minute Focus Challenge',
        metricType: 'minutes',
        targetValue: 120,
        currentValue: 0,
        rewardStars: PERSONAL_CHALLENGE_REWARD_STARS,
        status: 'active',
        dueDate: getFutureDateString(7),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'leaderboard', uid), {
        uid,
        displayName: chosenName,
        totalMinutes: 0,
        stars: 0,
        streakDays: 0,
        updatedAt: serverTimestamp(),
      });

      batch.set(doc(db, 'studyRooms', uid), {
        uid,
        displayName: chosenName,
        subjectName: '',
        status: 'idle',
        todayMinutes: 0,
        streakDays: 0,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `users/${uid}/subjects`
      );
    }

    // Seed one starter community challenge if none exist globally
    try {
      const existingComm = await getDocs(
        query(collection(db, 'communityChallenges'), limit(1))
      );
      if (existingComm.empty) {
        const commId = 'comm_aster_weekly_1';
        const commRef = doc(db, 'communityChallenges', commId);
        await setDoc(commRef, {
          creatorId: uid,
          creatorName: chosenName,
          title:
            preferredLang === 'ar'
              ? 'تحدي أستر الجماعي: 1000 دقيقة تركيز معاً'
              : 'Aster Group Sprint: 1,000 Collective Focus Minutes',
          metricType: 'minutes',
          targetValue: 1000,
          dueDate: getFutureDateString(14),
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'communityChallenges', commId, 'participants', uid), {
          uid,
          displayName: chosenName,
          contributionMinutes: 0,
          contributionSessions: 0,
          updatedAt: serverTimestamp(),
        });
      }
    } catch {
      // Non-fatal if already created concurrently by another learner
    }

    return newProfile;
  }

  const rawProfile = snap.data() as Partial<UserProfile>;
  const existingProfile: UserProfile = {
    uid,
    displayName: (rawProfile.displayName || chosenName).trim().slice(0, 80) || 'Aster Scholar',
    dailyGoalMinutes: rawProfile.dailyGoalMinutes ?? 120,
    totalMinutes: rawProfile.totalMinutes ?? 0,
    stars: rawProfile.stars ?? 0,
    streakDays: rawProfile.streakDays ?? 0,
    lastStudyDate: rawProfile.lastStudyDate ?? '',
    preferredLang: rawProfile.preferredLang === 'ar' ? 'ar' : 'en',
  };

  // If user typed a fresh name in onboarding before connecting, sync it everywhere
  if (
    customNameOverride &&
    customNameOverride.trim() &&
    customNameOverride.trim() !== existingProfile.displayName
  ) {
    const trimmed = customNameOverride.trim().slice(0, 80);
    await updateCloudDisplayName(uid, { ...existingProfile, displayName: trimmed });
    return { ...existingProfile, displayName: trimmed };
  }

  // Ensure studyRooms presence doc exists for returning users without wiping todayMinutes
  try {
    const roomRef = doc(db, 'studyRooms', uid);
    const roomSnap = await getDoc(roomRef);
    const todayStr = getLocalDateString();
    let preservedTodayMinutes = 0;
    if (roomSnap.exists()) {
      const roomData = roomSnap.data() as Partial<StudyRoomEntry>;
      const roomDate = extractTimestampLocalDate(roomData.updatedAt);
      if (!roomDate || roomDate === todayStr) {
        preservedTodayMinutes = Math.min(
          1440,
          Math.max(0, Math.round(Number(roomData.todayMinutes) || 0))
        );
        if (
          roomData.displayName === existingProfile.displayName &&
          roomData.status === 'idle' &&
          Math.round(Number(roomData.streakDays) || 0) === existingProfile.streakDays
        ) {
          return existingProfile;
        }
        await updateDoc(roomRef, {
          displayName: existingProfile.displayName,
          subjectName: '',
          status: 'idle',
          streakDays: existingProfile.streakDays,
          updatedAt: serverTimestamp(),
        });
        return existingProfile;
      }
    }
    await setDoc(roomRef, {
      uid,
      displayName: existingProfile.displayName,
      subjectName: '',
      status: 'idle',
      todayMinutes: preservedTodayMinutes,
      streakDays: existingProfile.streakDays,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal presence touch
  }

  return existingProfile;
}

export async function updateCloudDisplayName(
  uid: string,
  profile: UserProfile
): Promise<void> {
  const safeName = profile.displayName.trim().slice(0, 80) || 'Aster Scholar';
  let safeMinutes = Math.min(10000000, Math.max(0, Math.round(profile.totalMinutes || 0)));
  let safeStars = Math.min(100000000, Math.max(0, Math.round(profile.stars || 0)));
  let safeStreak = Math.min(36500, Math.max(0, Math.round(profile.streakDays || 0)));
  let preservedTodayMinutes = 0;

  try {
    const [userSnap, roomSnap] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'studyRooms', uid)),
    ]);
    if (userSnap.exists()) {
      const u = userSnap.data() as Partial<UserProfile>;
      safeMinutes = Math.min(10000000, Math.max(0, Math.round(Number(u.totalMinutes) || 0)));
      safeStars = Math.min(100000000, Math.max(0, Math.round(Number(u.stars) || 0)));
      safeStreak = Math.min(36500, Math.max(0, Math.round(Number(u.streakDays) || 0)));
    }
    if (roomSnap.exists()) {
      const r = roomSnap.data() as Partial<StudyRoomEntry>;
      const roomDate = extractTimestampLocalDate(r.updatedAt);
      if (!roomDate || roomDate === getLocalDateString()) {
        preservedTodayMinutes = Math.min(
          1440,
          Math.max(0, Math.round(Number(r.todayMinutes) || 0))
        );
      }
    }
  } catch {
    // Fallback to in-memory profile
  }

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', uid), {
    displayName: safeName,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'leaderboard', uid), {
    uid,
    displayName: safeName,
    totalMinutes: safeMinutes,
    stars: safeStars,
    streakDays: safeStreak,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'studyRooms', uid), {
    uid,
    displayName: safeName,
    subjectName: '',
    status: 'idle',
    todayMinutes: preservedTodayMinutes,
    streakDays: safeStreak,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updateStudyRoomPresence(
  uid: string,
  entry: {
    displayName: string;
    subjectName: string;
    status: 'focusing' | 'idle';
    todayMinutes: number;
    streakDays: number;
  }
): Promise<void> {
  const roomRef = doc(db, 'studyRooms', uid);
  const safeName = entry.displayName.trim().slice(0, 80) || 'Scholar';
  const safeSubject = entry.subjectName.trim().slice(0, 80);
  const todayStr = getLocalDateString();
  try {
    const roomSnap = await getDoc(roomRef);
    if (roomSnap.exists()) {
      const roomData = roomSnap.data() as Partial<StudyRoomEntry>;
      const roomDate = extractTimestampLocalDate(roomData.updatedAt);
      if (!roomDate || roomDate === todayStr) {
        if (
          roomData.displayName === safeName &&
          (roomData.subjectName || '') === safeSubject &&
          roomData.status === entry.status
        ) {
          return;
        }
        // Only update presence metadata so Firestore's todayMinutes and streakDays are never overwritten
        await updateDoc(roomRef, {
          displayName: safeName,
          subjectName: safeSubject,
          status: entry.status,
          updatedAt: serverTimestamp(),
        });
        return;
      }
    }

    let safeStreak = Math.min(36500, Math.max(0, Math.round(entry.streakDays)));
    try {
      const userSnap = await getDoc(doc(db, 'users', uid));
      if (userSnap.exists()) {
        const u = userSnap.data() as Partial<UserProfile>;
        safeStreak = Math.min(
          36500,
          Math.max(0, Math.round(Number(u.streakDays) || 0))
        );
      }
    } catch {
      // Keep fallback streak if user read fails
    }

    await setDoc(roomRef, {
      uid,
      displayName: safeName,
      subjectName: safeSubject,
      status: entry.status,
      todayMinutes: roomSnap.exists()
        ? 0
        : Math.min(1440, Math.max(0, Math.round(entry.todayMinutes))),
      streakDays: safeStreak,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyRooms/${uid}`);
  }
}

export async function updateCloudProfilePreferences(
  uid: string,
  updates: Partial<
    Pick<UserProfile, 'displayName' | 'dailyGoalMinutes' | 'preferredLang'>
  >
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  const sanitized: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    sanitized.displayName = updates.displayName.trim().slice(0, 80) || 'Scholar';
  }
  if (updates.dailyGoalMinutes !== undefined) {
    sanitized.dailyGoalMinutes = Math.min(
      720,
      Math.max(15, Math.round(updates.dailyGoalMinutes))
    );
  }
  if (updates.preferredLang !== undefined) {
    sanitized.preferredLang = updates.preferredLang;
  }
  try {
    await updateDoc(userRef, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function createCloudSubject(
  uid: string,
  input: {
    name: string;
    category: string;
    color: SubjectColor;
    targetMinutesPerWeek: number;
    topicsTotal: number;
  }
): Promise<void> {
  const id = generateSafeId('sub');
  const ref = doc(db, 'users', uid, 'subjects', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      name: input.name.trim().slice(0, 80),
      category: input.category.trim().slice(0, 50) || 'General',
      color: input.color,
      targetMinutesPerWeek: Math.min(
        5000,
        Math.max(30, Math.round(input.targetMinutesPerWeek))
      ),
      completedMinutes: 0,
      topicsDone: 0,
      topicsTotal: Math.min(500, Math.max(1, Math.round(input.topicsTotal))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `users/${uid}/subjects/${id}`
    );
  }
}

export async function updateCloudSubjectProgress(
  uid: string,
  subjectId: string,
  topicsDone: number,
  topicsTotal: number
): Promise<void> {
  const safeDone = Math.min(topicsTotal, Math.max(0, Math.round(topicsDone)));
  const ref = doc(db, 'users', uid, 'subjects', subjectId);
  try {
    await updateDoc(ref, {
      topicsDone: safeDone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `users/${uid}/subjects/${subjectId}`
    );
  }
}

export async function deleteCloudSubject(
  uid: string,
  subjectId: string
): Promise<void> {
  const ref = doc(db, 'users', uid, 'subjects', subjectId);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `users/${uid}/subjects/${subjectId}`
    );
  }
}

export async function createCloudChallenge(
  uid: string,
  input: {
    title: string;
    metricType: ChallengeMetric;
    targetValue: number;
    dueDate: string;
  }
): Promise<void> {
  const id = generateSafeId('chal');
  const ref = doc(db, 'users', uid, 'challenges', id);
  try {
    await setDoc(ref, {
      ownerId: uid,
      title: input.title.trim().slice(0, 100),
      metricType: input.metricType,
      targetValue: Math.min(10000, Math.max(1, Math.round(input.targetValue))),
      currentValue: 0,
      rewardStars: PERSONAL_CHALLENGE_REWARD_STARS,
      status: 'active',
      dueDate: input.dueDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `users/${uid}/challenges/${id}`
    );
  }
}

export async function deleteCloudChallenge(
  uid: string,
  challengeId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'challenges', challengeId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `users/${uid}/challenges/${challengeId}`
    );
  }
}

export async function createCommunityChallenge(
  uid: string,
  creatorName: string,
  input: {
    title: string;
    metricType: 'minutes' | 'sessions';
    targetValue: number;
    dueDate: string;
  }
): Promise<void> {
  const id = generateSafeId('comm');
  const safeCreator = creatorName.trim().slice(0, 80) || 'Scholar';
  try {
    await setDoc(doc(db, 'communityChallenges', id), {
      creatorId: uid,
      creatorName: safeCreator,
      title: input.title.trim().slice(0, 100),
      metricType: input.metricType,
      targetValue: Math.min(1000000, Math.max(1, Math.round(input.targetValue))),
      dueDate: input.dueDate,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'communityChallenges', id, 'participants', uid), {
      uid,
      displayName: safeCreator,
      contributionMinutes: 0,
      contributionSessions: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `communityChallenges/${id}`
    );
  }
}

export async function joinCommunityChallenge(
  challengeId: string,
  uid: string,
  displayName: string
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'communityChallenges', challengeId, 'participants', uid),
      {
        uid,
        displayName: displayName.trim().slice(0, 80) || 'Scholar',
        contributionMinutes: 0,
        contributionSessions: 0,
        updatedAt: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `communityChallenges/${challengeId}/participants/${uid}`
    );
  }
}

export async function deleteCommunityChallenge(
  challengeId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'communityChallenges', challengeId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `communityChallenges/${challengeId}`
    );
  }
}

export async function fetchCommunityParticipants(
  challengeId: string
): Promise<CommunityParticipant[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'communityChallenges', challengeId, 'participants'),
        limit(50)
      )
    );
    return snap.docs.map((d) => d.data() as CommunityParticipant);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `communityChallenges/${challengeId}/participants`
    );
  }
}

export async function logCloudStudySession(params: {
  uid: string;
  profile: UserProfile;
  subject: Subject;
  durationMinutes: number;
  mode: FocusMode;
  goalNote: string;
  studyDate: string;
  todayMinutesBefore: number;
  weekMinutesBefore?: number;
  activeChallenges: Challenge[];
  joinedCommunityParticipants: Record<string, CommunityParticipant | undefined>;
  freezesRemaining?: number;
}): Promise<{
  starsEarned: number;
  nextTotalMinutes: number;
  conqueredChallenges: string[];
  usedFreeze: boolean;
}> {
  const {
    uid,
    profile,
    subject,
    durationMinutes,
    mode,
    goalNote,
    studyDate,
    todayMinutesBefore,
    weekMinutesBefore = 0,
    activeChallenges,
    joinedCommunityParticipants,
    freezesRemaining = 0,
  } = params;

  const safeDuration = Math.min(480, Math.max(1, Math.round(durationMinutes)));
  const sessionWeekId = getWeekStartDateString(studyDate);
  const userRef = doc(db, 'users', uid);
  const lbRef = doc(db, 'leaderboard', uid);
  const roomRef = doc(db, 'studyRooms', uid);
  const weeklyRef = doc(db, 'weeklyScores', `${sessionWeekId}_${uid}`);
  const subjectRef = doc(db, 'users', uid, 'subjects', subject.id);

  let serverUserMinutes = Math.max(0, Math.round(profile.totalMinutes || 0));
  let serverUserStars = Math.max(0, Math.round(profile.stars || 0));
  let serverUserStreak = Math.max(0, Math.round(profile.streakDays || 0));
  let serverLastDate = profile.lastStudyDate || '';
  let serverDisplayName =
    (profile.displayName || 'Aster Scholar').trim().slice(0, 80) ||
    'Aster Scholar';
  let hasRoomSnap = false;
  let serverRoomToday = 0;
  let hasWeeklySnap = false;
  let serverWeeklyMinutes = 0;
  let serverSubjectMinutes = Math.max(
    0,
    Math.round(subject.completedMinutes || 0)
  );

  try {
    const [uSnap, roomSnap, weeklySnap, subjectSnap] = await Promise.all([
      getDoc(userRef),
      getDoc(roomRef),
      getDoc(weeklyRef),
      getDoc(subjectRef),
    ]);
    if (uSnap.exists()) {
      const u = uSnap.data() as Partial<UserProfile>;
      serverUserMinutes = Math.max(0, Math.round(Number(u.totalMinutes) || 0));
      serverUserStars = Math.max(0, Math.round(Number(u.stars) || 0));
      serverUserStreak = Math.max(0, Math.round(Number(u.streakDays) || 0));
      serverLastDate =
        typeof u.lastStudyDate === 'string' ? u.lastStudyDate : '';
      serverDisplayName =
        sanitizeText(u.displayName || serverDisplayName, 80) || 'Aster Scholar';
    }
    if (roomSnap.exists()) {
      hasRoomSnap = true;
      const rm = roomSnap.data() as Partial<StudyRoomEntry>;
      const rmDate = extractTimestampLocalDate(rm.updatedAt);
      if (!rmDate || rmDate === studyDate) {
        serverRoomToday = Math.max(0, Math.round(Number(rm.todayMinutes) || 0));
      } else {
        serverRoomToday = 0;
      }
    }
    if (weeklySnap.exists()) {
      hasWeeklySnap = true;
      const wk = weeklySnap.data() as Partial<WeeklyScoreEntry>;
      serverWeeklyMinutes = Math.max(0, Math.round(Number(wk.minutes) || 0));
    }
    if (subjectSnap.exists()) {
      const s = subjectSnap.data() as Partial<Subject>;
      serverSubjectMinutes = Math.max(
        0,
        Math.round(Number(s.completedMinutes) || 0)
      );
    }
  } catch {
    // Fall back cleanly to in-memory snapshots if read fails offline
  }

  // Always trust Firestore documents directly (up OR down, including 0)
  const safePrevMinutes = serverUserMinutes;
  const safeTodayBefore = hasRoomSnap
    ? serverRoomToday
    : Math.max(0, Math.round(todayMinutesBefore || 0));
  const safeSubjectName =
    (subject.name || 'Study').trim().slice(0, 80) || 'Study';

  const sessionStars = calculateHourlyStarsEarned(
    safePrevMinutes,
    safeDuration
  );
  const canFreezeGap = (() => {
    if (!serverLastDate || serverLastDate === studyDate || freezesRemaining <= 0 || serverUserStreak <= 0) {
      return false;
    }
    const prev = new Date(`${serverLastDate}T00:00:00`);
    const curr = new Date(`${studyDate}T00:00:00`);
    return Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)) === 2;
  })();

  const newStreak = computeNextStreak(
    serverLastDate,
    serverUserStreak,
    studyDate,
    canFreezeGap
  );

  let challengeBonusStars = 0;
  const conqueredChallenges: string[] = [];

  const batch = writeBatch(db);
  const sessionId = generateSafeId('ses');
  const sessionRef = doc(db, 'users', uid, 'sessions', sessionId);

  batch.set(sessionRef, {
    ownerId: uid,
    subjectId: subject.id,
    subjectName: safeSubjectName,
    goalNote: goalNote.trim().slice(0, 200),
    durationMinutes: safeDuration,
    mode,
    starsEarned: sessionStars,
    studyDate,
    createdAt: serverTimestamp(),
  });

  batch.update(subjectRef, {
    completedMinutes: Math.min(1000000, serverSubjectMinutes + safeDuration),
    updatedAt: serverTimestamp(),
  });

  for (const chal of activeChallenges) {
    if (chal.status !== 'active') continue;
    const baseVal = Math.max(0, Math.round(chal.currentValue || 0));
    let nextValue = baseVal;
    if (chal.metricType === 'minutes') {
      nextValue = baseVal + safeDuration;
    } else if (chal.metricType === 'sessions') {
      nextValue = baseVal + 1;
    } else if (chal.metricType === 'streak') {
      nextValue = Math.max(baseVal, newStreak);
    }

    if (nextValue !== baseVal) {
      const clamped = Math.min(100000, nextValue);
      const isDone = clamped >= chal.targetValue;
      if (isDone) {
        challengeBonusStars += chal.rewardStars || 0;
        conqueredChallenges.push(chal.title);
      }
      batch.update(doc(db, 'users', uid, 'challenges', chal.id), {
        currentValue: clamped,
        status: isDone ? 'completed' : 'active',
        updatedAt: serverTimestamp(),
      });
    }
  }

  const safePrevStars = serverUserStars;

  const newTotalMinutes = Math.min(10000000, safePrevMinutes + safeDuration);
  const newTotalStars = Math.min(
    100000000,
    safePrevStars + sessionStars + challengeBonusStars
  );
  const latestDate =
    !serverLastDate || studyDate >= serverLastDate
      ? studyDate
      : serverLastDate;

  batch.update(userRef, {
    totalMinutes: newTotalMinutes,
    stars: newTotalStars,
    streakDays: newStreak,
    lastStudyDate: latestDate,
    updatedAt: serverTimestamp(),
  });

  batch.set(lbRef, {
    uid,
    displayName: serverDisplayName,
    totalMinutes: newTotalMinutes,
    stars: newTotalStars,
    streakDays: newStreak,
    updatedAt: serverTimestamp(),
  });

  batch.set(roomRef, {
    uid,
    displayName: serverDisplayName,
    subjectName: safeSubjectName,
    status: 'idle',
    todayMinutes: Math.min(1440, safeTodayBefore + safeDuration),
    streakDays: newStreak,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `users/${uid}/sessions/${sessionId}`
    );
  }

  // Update joined community challenge contributions separately so a deleted
  // community challenge never blocks saving the user's personal study session.
  const participantUpdates = Object.entries(joinedCommunityParticipants)
    .filter(([, part]) => Boolean(part))
    .map(([commId, part]) =>
      setDoc(doc(db, 'communityChallenges', commId, 'participants', uid), {
        uid,
        displayName: serverDisplayName,
        contributionMinutes: Math.min(
          1000000,
          Math.max(0, Math.round(part!.contributionMinutes || 0)) + safeDuration
        ),
        contributionSessions: Math.min(
          100000,
          Math.max(0, Math.round(part!.contributionSessions || 0)) + 1
        ),
        updatedAt: serverTimestamp(),
      }).catch(() => {
        // Ignore if challenge was deleted concurrently
      })
    );

  if (participantUpdates.length > 0) {
    await Promise.allSettled(participantUpdates);
  }

  // Update weekly scoreboard directly from Firestore's exact stored minutes
  const safeWeekBefore = hasWeeklySnap
    ? serverWeeklyMinutes
    : Math.max(0, Math.round(weekMinutesBefore || 0));
  await syncWeeklyScore({
    uid,
    displayName: serverDisplayName,
    weekId: sessionWeekId,
    minutes: safeWeekBefore + safeDuration,
    mode: 'exact',
  }).catch(() => {});

  return {
    starsEarned: sessionStars,
    nextTotalMinutes: newTotalMinutes,
    conqueredChallenges,
    usedFreeze: canFreezeGap,
  };
}

export async function deleteCloudSession(
  uid: string,
  sessionId: string
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'users', uid, 'sessions', sessionId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `users/${uid}/sessions/${sessionId}`
    );
  }
}

export async function fetchStudentSessionsForAdmin(
  studentUid: string
): Promise<StudySession[]> {
  if (!isValidDocId(studentUid)) {
    throw new Error('Invalid learner ID');
  }
  try {
    const q = query(
      collection(db, 'users', studentUid, 'sessions'),
      where('ownerId', '==', studentUid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StudySession, 'id'>),
      }))
      .sort((a, b) => {
        const dateCmp = (b.studyDate || '').localeCompare(a.studyDate || '');
        if (dateCmp !== 0) return dateCmp;
        const getMs = (ts: unknown) =>
          ts && typeof ts === 'object' && 'toMillis' in ts
            ? (ts as { toMillis: () => number }).toMillis()
            : 0;
        return getMs(b.createdAt) - getMs(a.createdAt);
      });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `users/${studentUid}/sessions`
    );
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const q = query(collection(db, 'leaderboard'), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as LeaderboardEntry)
      .sort((a, b) => b.stars - a.stars);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leaderboard');
  }
}

export async function fetchStudyRooms(): Promise<StudyRoomEntry[]> {
  try {
    const q = query(collection(db, 'studyRooms'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as StudyRoomEntry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'studyRooms');
  }
}

export async function syncCloudLeaderboard(profile: UserProfile): Promise<void> {
  try {
    let safeName = profile.displayName.trim().slice(0, 80) || 'Aster Scholar';
    let safeMinutes = Math.min(10000000, Math.max(0, Math.round(profile.totalMinutes || 0)));
    let safeStars = Math.min(100000000, Math.max(0, Math.round(profile.stars || 0)));
    let safeStreak = Math.min(36500, Math.max(0, Math.round(profile.streakDays || 0)));

    const userSnap = await getDoc(doc(db, 'users', profile.uid));
    if (userSnap.exists()) {
      const u = userSnap.data() as Partial<UserProfile>;
      safeName = sanitizeText(u.displayName || safeName, 80) || 'Aster Scholar';
      safeMinutes = Math.min(10000000, Math.max(0, Math.round(Number(u.totalMinutes) || 0)));
      safeStars = Math.min(100000000, Math.max(0, Math.round(Number(u.stars) || 0)));
      safeStreak = Math.min(36500, Math.max(0, Math.round(Number(u.streakDays) || 0)));
    }

    await setDoc(doc(db, 'leaderboard', profile.uid), {
      uid: profile.uid,
      displayName: safeName,
      totalMinutes: safeMinutes,
      stars: safeStars,
      streakDays: safeStreak,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `leaderboard/${profile.uid}`
    );
  }
}

function fitJsonArrayWithinLimit<T>(items: T[], maxChars: number): string {
  const accepted: T[] = [];
  for (const item of items) {
    const candidate = JSON.stringify([...accepted, item]);
    if (candidate.length > maxChars) break;
    accepted.push(item);
  }
  return JSON.stringify(accepted);
}

export async function resetCloudProgress(params: {
  uid: string;
  profile: UserProfile;
  subjects: Subject[];
  sessions: StudySession[];
  challenges: Challenge[];
  todayMinutesBefore?: number;
  weekMinutesBefore?: number;
}): Promise<void> {
  const {
    uid,
    profile,
    subjects,
    sessions,
    challenges,
    todayMinutesBefore = 0,
    weekMinutesBefore = 0,
  } = params;
  const currentWeekId = getWeekStartDateString();
  const userRef = doc(db, 'users', uid);
  const weeklyRef = doc(db, 'weeklyScores', `${currentWeekId}_${uid}`);

  let serverMinutes = Math.max(0, Math.round(profile.totalMinutes || 0));
  let serverStars = Math.max(0, Math.round(profile.stars || 0));
  let serverStreak = Math.max(0, Math.round(profile.streakDays || 0));
  let serverLastDate = profile.lastStudyDate || '';
  let serverWeeklyMins = Math.max(0, Math.round(weekMinutesBefore || 0));

  try {
    const [uSnap, wSnap] = await Promise.all([getDoc(userRef), getDoc(weeklyRef)]);
    if (uSnap.exists()) {
      const d = uSnap.data() as Partial<UserProfile>;
      serverMinutes = Math.max(0, Math.round(Number(d.totalMinutes) || 0));
      serverStars = Math.max(0, Math.round(Number(d.stars) || 0));
      serverStreak = Math.max(0, Math.round(Number(d.streakDays) || 0));
      serverLastDate = typeof d.lastStudyDate === 'string' ? d.lastStudyDate : '';
    }
    if (wSnap.exists()) {
      const wd = wSnap.data() as Partial<WeeklyScoreEntry>;
      serverWeeklyMins = Math.min(
        serverWeeklyMins,
        Math.max(0, Math.round(Number(wd.minutes) || 0))
      );
    } else {
      serverWeeklyMins = 0;
    }
  } catch {
    // Fall back to in-memory snapshot values
  }

  const batch = writeBatch(db);

  if (serverMinutes > 0 || serverStars > 0 || serverStreak > 0) {
    const subjectsJson = fitJsonArrayWithinLimit(
      subjects.map((s) => ({
        id: s.id,
        completedMinutes: Math.min(1000000, Math.max(0, Math.round(s.completedMinutes || 0))),
      })),
      7800
    );
    const sessionsJson = fitJsonArrayWithinLimit(
      sessions.slice(0, 50).map((ses) => ({
        id: ses.id,
        subjectId: ses.subjectId,
        subjectName: (ses.subjectName || 'Study').slice(0, 80),
        goalNote: (ses.goalNote || '').slice(0, 200),
        durationMinutes: Math.min(480, Math.max(1, Math.round(ses.durationMinutes || 1))),
        mode: ses.mode,
        starsEarned: Math.max(0, Math.round(ses.starsEarned || 0)),
        studyDate: ses.studyDate,
      })),
      30000
    );
    const challengesJson = fitJsonArrayWithinLimit(
      challenges
        .filter((c) => c.status !== 'completed')
        .map((c) => ({
          id: c.id,
          currentValue: Math.min(100000, Math.max(0, Math.round(c.currentValue || 0))),
        })),
      7800
    );

    batch.set(doc(db, 'users', uid, 'backups', 'latest'), {
      ownerId: uid,
      totalMinutes: serverMinutes,
      stars: serverStars,
      streakDays: serverStreak,
      lastStudyDate: serverLastDate,
      weekId: currentWeekId,
      weeklyMinutes: Math.min(100000, Math.max(0, serverWeeklyMins)),
      todayMinutes: Math.min(1440, Math.max(0, Math.round(todayMinutesBefore || 0))),
      subjectsJson,
      sessionsJson,
      challengesJson,
      createdAt: serverTimestamp(),
    });
  }

  batch.update(userRef, {
    totalMinutes: 0,
    stars: 0,
    streakDays: 0,
    lastStudyDate: '',
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'leaderboard', uid), {
    uid,
    displayName: profile.displayName.slice(0, 80),
    totalMinutes: 0,
    stars: 0,
    streakDays: 0,
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'studyRooms', uid), {
    uid,
    displayName: profile.displayName.slice(0, 80),
    subjectName: '',
    status: 'idle',
    todayMinutes: 0,
    streakDays: 0,
    updatedAt: serverTimestamp(),
  });

  batch.set(weeklyRef, {
    uid,
    displayName: profile.displayName.slice(0, 80) || 'Aster Scholar',
    weekId: currentWeekId,
    minutes: 0,
    updatedAt: serverTimestamp(),
  });

  for (const sub of subjects) {
    batch.update(doc(db, 'users', uid, 'subjects', sub.id), {
      completedMinutes: 0,
      updatedAt: serverTimestamp(),
    });
  }

  for (const ses of sessions) {
    batch.delete(doc(db, 'users', uid, 'sessions', ses.id));
  }

  for (const chal of challenges) {
    if (chal.status !== 'completed') {
      batch.update(doc(db, 'users', uid, 'challenges', chal.id), {
        currentValue: 0,
        status: 'active',
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function restoreCloudProgress(params: {
  uid: string;
  profile: UserProfile;
  subjects: Subject[];
  challenges: Challenge[];
  todayMinutesNow?: number;
}): Promise<ProgressBackupSummary> {
  const { uid, profile, subjects, challenges, todayMinutesNow = 0 } = params;
  const userRef = doc(db, 'users', uid);
  const backupRef = doc(db, 'users', uid, 'backups', 'latest');

  try {
    const [backupSnap, userSnap] = await Promise.all([
      getDoc(backupRef),
      getDoc(userRef),
    ]);
    if (!backupSnap.exists()) {
      throw new Error('No cloud progress backup found');
    }
    const b = backupSnap.data() as {
      totalMinutes?: number;
      stars?: number;
      streakDays?: number;
      lastStudyDate?: string;
      weekId?: string;
      weeklyMinutes?: number;
      todayMinutes?: number;
      subjectsJson?: string;
      sessionsJson?: string;
      challengesJson?: string;
    };
    const uData = userSnap.exists()
      ? (userSnap.data() as Partial<UserProfile>)
      : profile;

    const currentMinutes = Math.max(0, Math.round(Number(uData.totalMinutes) || 0));
    const currentStars = Math.max(0, Math.round(Number(uData.stars) || 0));
    const currentStreak = Math.max(0, Math.round(Number(uData.streakDays) || 0));
    const currentLastDate =
      typeof uData.lastStudyDate === 'string' ? uData.lastStudyDate : '';

    const backupMinutes = Math.max(0, Math.round(Number(b.totalMinutes) || 0));
    const backupStars = Math.max(0, Math.round(Number(b.stars) || 0));
    const backupStreak = Math.max(0, Math.round(Number(b.streakDays) || 0));
    const backupLastDate =
      typeof b.lastStudyDate === 'string' &&
      /^$|^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(b.lastStudyDate)
        ? b.lastStudyDate
        : '';

    const nextTotalMinutes = Math.min(10000000, currentMinutes + backupMinutes);
    const nextStars = Math.min(100000000, currentStars + backupStars);
    const nextStreak = Math.min(36500, currentStreak + backupStreak);
    const nextLastDate =
      !currentLastDate || backupLastDate > currentLastDate
        ? backupLastDate
        : currentLastDate;

    const safeName =
      sanitizeText(uData.displayName || profile.displayName, 80) ||
      'Aster Scholar';

    const batch = writeBatch(db);
    batch.update(userRef, {
      totalMinutes: nextTotalMinutes,
      stars: nextStars,
      streakDays: nextStreak,
      lastStudyDate: nextLastDate,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'leaderboard', uid), {
      uid,
      displayName: safeName,
      totalMinutes: nextTotalMinutes,
      stars: nextStars,
      streakDays: nextStreak,
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'studyRooms', uid), {
      uid,
      displayName: safeName,
      subjectName: '',
      status: 'idle',
      todayMinutes: Math.min(
        1440,
        Math.max(0, Math.round(todayMinutesNow) + Math.round(Number(b.todayMinutes) || 0))
      ),
      streakDays: nextStreak,
      updatedAt: serverTimestamp(),
    });

    const weekId =
      typeof b.weekId === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(b.weekId)
        ? b.weekId
        : '';
    const backupWeeklyMins = Math.max(0, Math.round(Number(b.weeklyMinutes) || 0));
    if (weekId && backupWeeklyMins > 0) {
      const weeklyRef = doc(db, 'weeklyScores', `${weekId}_${uid}`);
      const weeklySnap = await getDoc(weeklyRef);
      if (weeklySnap.exists()) {
        const curW = Math.max(
          0,
          Math.round(Number((weeklySnap.data() as Partial<WeeklyScoreEntry>).minutes) || 0)
        );
        batch.update(weeklyRef, {
          displayName: safeName,
          minutes: Math.min(100000, curW + backupWeeklyMins),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(weeklyRef, {
          uid,
          displayName: safeName,
          weekId,
          minutes: Math.min(100000, backupWeeklyMins),
          updatedAt: serverTimestamp(),
        });
      }
    }

    const subjectById = new Map(subjects.map((s) => [s.id, s]));
    if (typeof b.subjectsJson === 'string' && b.subjectsJson.length > 0) {
      try {
        const parsedSubs = JSON.parse(b.subjectsJson) as unknown;
        if (Array.isArray(parsedSubs)) {
          for (const item of parsedSubs) {
            if (!item || typeof item !== 'object') continue;
            const rec = item as { id?: unknown; completedMinutes?: unknown };
            if (typeof rec.id !== 'string' || !subjectById.has(rec.id)) continue;
            const existingSub = subjectById.get(rec.id)!;
            const addMins = Math.max(0, Math.round(Number(rec.completedMinutes) || 0));
            batch.update(doc(db, 'users', uid, 'subjects', rec.id), {
              completedMinutes: Math.min(1000000, existingSub.completedMinutes + addMins),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch {
        // Ignore malformed subjects snapshot
      }
    }

    const challengeById = new Map(challenges.map((c) => [c.id, c]));
    if (typeof b.challengesJson === 'string' && b.challengesJson.length > 0) {
      try {
        const parsedChals = JSON.parse(b.challengesJson) as unknown;
        if (Array.isArray(parsedChals)) {
          for (const item of parsedChals) {
            if (!item || typeof item !== 'object') continue;
            const rec = item as { id?: unknown; currentValue?: unknown };
            if (typeof rec.id !== 'string' || !challengeById.has(rec.id)) continue;
            const existingChal = challengeById.get(rec.id)!;
            if (existingChal.status === 'completed') continue;
            const prevVal = Math.max(0, Math.round(Number(rec.currentValue) || 0));
            batch.update(doc(db, 'users', uid, 'challenges', rec.id), {
              currentValue: Math.min(
                100000,
                Math.max(existingChal.currentValue, prevVal)
              ),
              status: 'active',
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch {
        // Ignore malformed challenges snapshot
      }
    }

    if (typeof b.sessionsJson === 'string' && b.sessionsJson.length > 0) {
      try {
        const parsedSes = JSON.parse(b.sessionsJson) as unknown;
        if (Array.isArray(parsedSes)) {
          for (const item of parsedSes.slice(0, 50)) {
            if (!item || typeof item !== 'object') continue;
            const ses = item as Partial<StudySession>;
            if (typeof ses.subjectId !== 'string' || !subjectById.has(ses.subjectId)) {
              continue;
            }
            const dur = Math.min(480, Math.max(1, Math.round(Number(ses.durationMinutes) || 1)));
            const rawStars = Math.max(0, Math.round(Number(ses.starsEarned) || 0));
            const validStars =
              rawStars <= 180 &&
              rawStars % 20 === 0 &&
              (rawStars === 0 || rawStars * 3 <= dur + 59)
                ? rawStars
                : 0;
            const modeVal: FocusMode =
              ses.mode === 'pomodoro' ||
              ses.mode === 'deep' ||
              ses.mode === 'sprint' ||
              ses.mode === 'manual'
                ? ses.mode
                : 'pomodoro';
            const studyDateVal =
              typeof ses.studyDate === 'string' &&
              /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(ses.studyDate)
                ? ses.studyDate
                : getLocalDateString();
            const sesId =
              typeof ses.id === 'string' && isValidDocId(ses.id)
                ? ses.id
                : generateSafeId('ses');
            batch.set(doc(db, 'users', uid, 'sessions', sesId), {
              ownerId: uid,
              subjectId: ses.subjectId,
              subjectName:
                sanitizeText(ses.subjectName, 80) ||
                subjectById.get(ses.subjectId)?.name ||
                'Study',
              goalNote: sanitizeText(ses.goalNote, 200),
              durationMinutes: dur,
              mode: modeVal,
              starsEarned: validStars,
              studyDate: studyDateVal,
              createdAt: serverTimestamp(),
            });
          }
        }
      } catch {
        // Ignore malformed sessions snapshot
      }
    }

    batch.delete(backupRef);
    await batch.commit();

    return {
      stars: backupStars,
      totalMinutes: backupMinutes,
      streakDays: backupStreak,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function syncWeeklyScore(params: {
  uid: string;
  displayName: string;
  weekId: string;
  minutes: number;
  mode?: 'exact' | 'onlyIfMissing';
}): Promise<void> {
  const safeName = params.displayName.trim().slice(0, 80) || 'Aster Scholar';
  const safeMinutes = Math.min(100000, Math.max(0, Math.round(params.minutes)));
  const mode = params.mode ?? 'exact';
  const entryId = `${params.weekId}_${params.uid}`;
  const weeklyRef = doc(db, 'weeklyScores', entryId);
  try {
    const existingSnap = await getDoc(weeklyRef);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data() as Partial<WeeklyScoreEntry>;
      if (mode === 'onlyIfMissing') {
        if (existingData.displayName !== safeName) {
          await updateDoc(weeklyRef, {
            displayName: safeName,
            updatedAt: serverTimestamp(),
          });
        }
        return;
      }
      const existingMinutes = Math.max(
        0,
        Math.round(Number(existingData.minutes) || 0)
      );
      if (existingMinutes === safeMinutes && existingData.displayName === safeName) {
        return;
      }
      await updateDoc(weeklyRef, {
        displayName: safeName,
        minutes: safeMinutes,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(weeklyRef, {
      uid: params.uid,
      displayName: safeName,
      weekId: params.weekId,
      minutes: safeMinutes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `weeklyScores/${entryId}`
    );
  }
}

export async function finalizePreviousWeekWinnerIfNeeded(
  previousWeekId: string
): Promise<WeeklyWinnerEntry | null> {
  const winnerRef = doc(db, 'weeklyWinners', previousWeekId);
  try {
    const existing = await getDoc(winnerRef);
    if (existing.exists()) {
      return existing.data() as WeeklyWinnerEntry;
    }

    const scoresSnap = await getDocs(
      query(
        collection(db, 'weeklyScores'),
        where('weekId', '==', previousWeekId),
        limit(50)
      )
    );
    const contenders = scoresSnap.docs
      .map((d) => d.data() as WeeklyScoreEntry)
      .filter((entry) => entry.minutes > 0)
      .sort(
        (a, b) =>
          b.minutes - a.minutes || a.uid.localeCompare(b.uid)
      );

    if (contenders.length === 0) {
      return null;
    }

    const champion = contenders[0];
    const winnerPayload: WeeklyWinnerEntry = {
      weekId: previousWeekId,
      winnerUid: champion.uid,
      winnerName: champion.displayName.trim().slice(0, 80) || 'Aster Scholar',
      minutes: Math.min(100000, Math.max(1, Math.round(champion.minutes))),
      rewardStars: WEEKLY_WINNER_BONUS_STARS,
      claimed: false,
    };

    try {
      await setDoc(winnerRef, {
        ...winnerPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return winnerPayload;
    } catch {
      const refetch = await getDoc(winnerRef);
      return refetch.exists() ? (refetch.data() as WeeklyWinnerEntry) : null;
    }
  } catch {
    return null;
  }
}

export async function claimWeeklyWinnerReward(
  uid: string,
  profile: UserProfile,
  weekId: string
): Promise<boolean> {
  const winnerRef = doc(db, 'weeklyWinners', weekId);
  const userRef = doc(db, 'users', uid);
  const lbRef = doc(db, 'leaderboard', uid);

  try {
    return await runTransaction(db, async (tx) => {
      const [snap, userSnap] = await Promise.all([
        tx.get(winnerRef),
        tx.get(userRef),
      ]);
      if (!snap.exists()) return false;
      const winner = snap.data() as WeeklyWinnerEntry;
      if (winner.winnerUid !== uid || winner.claimed) {
        return false;
      }

      const uData = userSnap.exists()
        ? (userSnap.data() as Partial<UserProfile>)
        : null;
      const baseStars = uData
        ? Math.max(0, Math.round(Number(uData.stars) || 0))
        : Math.max(0, Math.round(profile.stars || 0));
      const safeName =
        sanitizeText(uData?.displayName || profile.displayName, 80) ||
        'Aster Scholar';
      const safeMinutes = uData
        ? Math.min(10000000, Math.max(0, Math.round(Number(uData.totalMinutes) || 0)))
        : Math.min(10000000, Math.max(0, Math.round(profile.totalMinutes || 0)));
      const safeStreak = uData
        ? Math.min(36500, Math.max(0, Math.round(Number(uData.streakDays) || 0)))
        : Math.min(36500, Math.max(0, Math.round(profile.streakDays || 0)));

      const newStars = Math.min(100000000, baseStars + WEEKLY_WINNER_BONUS_STARS);

      tx.update(winnerRef, {
        claimed: true,
        updatedAt: serverTimestamp(),
      });
      tx.update(userRef, {
        stars: newStars,
        updatedAt: serverTimestamp(),
      });
      tx.set(lbRef, {
        uid,
        displayName: safeName,
        totalMinutes: safeMinutes,
        stars: newStars,
        streakDays: safeStreak,
        updatedAt: serverTimestamp(),
      });
      return true;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `weeklyWinners/${weekId}`);
  }
}

export async function sendAdminMessage(params: {
  senderUid: string;
  senderName: string;
  recipientUid: string;
  recipientName: string;
  message: string;
}): Promise<void> {
  if (params.senderUid !== ADMIN_UID || !isValidDocId(params.recipientUid)) {
    throw new Error('Unauthorized sender or invalid recipient UID');
  }
  const id = generateSafeId('msg');
  const safeSenderName = sanitizeText(params.senderName, 80) || 'Admin';
  const safeRecipientName =
    sanitizeText(params.recipientName, 80) || 'Aster Scholar';
  const cleanMessage = sanitizeText(params.message, 400);
  if (!cleanMessage) return;

  try {
    await setDoc(doc(db, 'adminMessages', id), {
      senderUid: params.senderUid,
      senderName: safeSenderName,
      recipientUid: params.recipientUid,
      recipientName: safeRecipientName,
      message: cleanMessage,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `adminMessages/${id}`);
  }
}

export async function markAdminMessageRead(messageId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'adminMessages', messageId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `adminMessages/${messageId}`
    );
  }
}

export async function deleteAdminMessage(messageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'adminMessages', messageId));
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `adminMessages/${messageId}`
    );
  }
}

export const RTC_ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

export async function createLiveCheckInRequest(params: {
  adminUid: string;
  adminName: string;
  studentUid: string;
  studentName: string;
}): Promise<string> {
  if (params.adminUid !== ADMIN_UID || !isValidDocId(params.studentUid)) {
    throw new Error('Unauthorized check-in initiator or invalid learner ID');
  }
  const sessionId = generateSafeId('chk');
  const safeAdminName = sanitizeText(params.adminName, 80) || 'Admin';
  const safeStudentName =
    sanitizeText(params.studentName, 80) || 'Aster Scholar';

  try {
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'liveCheckIns'), limit(50))
      );
      const staleDocs = existingSnap.docs.filter((d) => {
        const data = d.data() as { studentUid?: string; status?: string };
        return (
          data.studentUid === params.studentUid ||
          data.status === 'ended' ||
          data.status === 'declined'
        );
      });
      if (staleDocs.length > 0) {
        await Promise.all(
          staleDocs.map((d) => deleteDoc(d.ref).catch(() => {}))
        );
      }
    } catch {
      // Proceed to create the new request even if stale cleanup fails
    }

    await setDoc(doc(db, 'liveCheckIns', sessionId), {
      adminUid: params.adminUid,
      adminName: safeAdminName,
      studentUid: params.studentUid,
      studentName: safeStudentName,
      status: 'requested',
      mediaMode: 'video_audio',
      adminCamEnabled: true,
      adminMicEnabled: true,
      offerSdp: '',
      answerSdp: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return sessionId;
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `liveCheckIns/${sessionId}`
    );
  }
}

export async function acceptLiveCheckInRequest(params: {
  sessionId: string;
  mediaMode: LiveCheckInMediaMode;
  offerSdp: string;
}): Promise<void> {
  if (!isValidDocId(params.sessionId)) {
    throw new Error('Invalid session ID');
  }
  const safeSdp = params.offerSdp.slice(0, 20000);
  if (safeSdp && !safeSdp.startsWith('v=')) {
    throw new Error('Invalid SDP payload');
  }
  try {
    await updateDoc(doc(db, 'liveCheckIns', params.sessionId), {
      status: 'active',
      mediaMode: params.mediaMode,
      offerSdp: safeSdp,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `liveCheckIns/${params.sessionId}`
    );
  }
}

export async function declineLiveCheckInRequest(
  sessionId: string
): Promise<void> {
  try {
    await updateDoc(doc(db, 'liveCheckIns', sessionId), {
      status: 'declined',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `liveCheckIns/${sessionId}`
    );
  }
}

export async function endLiveCheckInSession(sessionId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'liveCheckIns', sessionId), {
      status: 'ended',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `liveCheckIns/${sessionId}`
    );
  }
}

export async function answerLiveCheckInSession(
  sessionId: string,
  answerSdp: string
): Promise<void> {
  if (!isValidDocId(sessionId)) {
    throw new Error('Invalid session ID');
  }
  const safeSdp = answerSdp.slice(0, 20000);
  if (safeSdp && !safeSdp.startsWith('v=')) {
    throw new Error('Invalid SDP payload');
  }
  try {
    await updateDoc(doc(db, 'liveCheckIns', sessionId), {
      answerSdp: safeSdp,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `liveCheckIns/${sessionId}`
    );
  }
}

export async function updateAdminLiveCheckInControls(
  sessionId: string,
  controls: { adminCamEnabled: boolean; adminMicEnabled: boolean }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'liveCheckIns', sessionId), {
      adminCamEnabled: Boolean(controls.adminCamEnabled),
      adminMicEnabled: Boolean(controls.adminMicEnabled),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `liveCheckIns/${sessionId}`
    );
  }
}

export async function publishIceCandidate(params: {
  sessionId: string;
  role: 'student' | 'admin';
  senderUid: string;
  recipientUid: string;
  candidate: RTCIceCandidateInit;
}): Promise<void> {
  if (!params.candidate.candidate) return;
  const subCol =
    params.role === 'student' ? 'studentCandidates' : 'adminCandidates';
  const candId = generateSafeId('ice');
  try {
    await setDoc(doc(db, 'liveCheckIns', params.sessionId, subCol, candId), {
      senderUid: params.senderUid,
      recipientUid: params.recipientUid,
      candidate: params.candidate.candidate.slice(0, 1000),
      sdpMid: (params.candidate.sdpMid ?? '').slice(0, 32),
      sdpMLineIndex: Math.min(
        32,
        Math.max(0, Math.round(params.candidate.sdpMLineIndex ?? 0))
      ),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if session just ended
  }
}

export async function sendStudyCheer(params: {
  senderUid: string;
  senderName: string;
  recipientUid: string;
  cheerType: CheerType;
  cheerDate: string;
}): Promise<void> {
  if (!params.senderUid || !params.recipientUid || params.senderUid === params.recipientUid) {
    return;
  }
  const safeSenderName = params.senderName.trim().slice(0, 80) || 'Aster Scholar';
  const cheerId = `${params.cheerDate}_${params.senderUid}_${params.recipientUid}`;
  const cheerRef = doc(db, 'studyCheers', cheerId);

  try {
    const existing = await getDoc(cheerRef);
    if (existing.exists()) {
      await updateDoc(cheerRef, {
        senderName: safeSenderName,
        cheerType: params.cheerType,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(cheerRef, {
        senderUid: params.senderUid,
        senderName: safeSenderName,
        recipientUid: params.recipientUid,
        cheerType: params.cheerType,
        cheerDate: params.cheerDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studyCheers/${cheerId}`);
  }
}

export async function adminUpdateStudentStats(params: {
  adminUid: string;
  studentUid: string;
  displayName: string;
  currentWeekId: string;
  nextStars: number;
  nextTotalMinutes: number;
  nextWeeklyMinutes: number;
  nextTodayMinutes: number;
}): Promise<{
  stars: number;
  totalMinutes: number;
  weeklyMinutes: number;
  todayMinutes: number;
}> {
  if (params.adminUid !== ADMIN_UID || !isValidDocId(params.studentUid)) {
    throw new Error('Unauthorized stats adjustment or invalid learner ID');
  }
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(params.currentWeekId)) {
    throw new Error('Invalid weekId');
  }

  const safeStars = Math.min(100000000, Math.max(0, Math.round(params.nextStars)));
  const safeTotalMinutes = Math.min(
    10000000,
    Math.max(0, Math.round(params.nextTotalMinutes))
  );
  const safeWeeklyMinutes = Math.min(
    100000,
    Math.max(0, Math.round(params.nextWeeklyMinutes))
  );
  const safeTodayMinutes = Math.min(
    1440,
    Math.max(0, Math.round(params.nextTodayMinutes))
  );

  const userRef = doc(db, 'users', params.studentUid);
  const lbRef = doc(db, 'leaderboard', params.studentUid);
  const roomRef = doc(db, 'studyRooms', params.studentUid);
  const weeklyRef = doc(
    db,
    'weeklyScores',
    `${params.currentWeekId}_${params.studentUid}`
  );

  try {
    const [userSnap, lbSnap, roomSnap, weeklySnap] = await Promise.all([
      getDoc(userRef),
      getDoc(lbRef),
      getDoc(roomRef),
      getDoc(weeklyRef),
    ]);
    if (!userSnap.exists()) {
      throw new Error('Student cloud profile does not exist yet');
    }
    const userData = userSnap.data() as Partial<UserProfile>;
    const safeName =
      sanitizeText(userData.displayName || params.displayName, 80) ||
      'Aster Scholar';
    const safeStreak = Math.min(
      36500,
      Math.max(0, Math.round(Number(userData.streakDays) || 0))
    );

    const batch = writeBatch(db);
    batch.update(userRef, {
      stars: safeStars,
      totalMinutes: safeTotalMinutes,
      updatedAt: serverTimestamp(),
    });

    if (lbSnap.exists()) {
      batch.update(lbRef, {
        stars: safeStars,
        totalMinutes: safeTotalMinutes,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(lbRef, {
        uid: params.studentUid,
        displayName: safeName,
        totalMinutes: safeTotalMinutes,
        stars: safeStars,
        streakDays: safeStreak,
        updatedAt: serverTimestamp(),
      });
    }

    if (roomSnap.exists()) {
      batch.update(roomRef, {
        todayMinutes: safeTodayMinutes,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(roomRef, {
        uid: params.studentUid,
        displayName: safeName,
        subjectName: '',
        status: 'idle',
        todayMinutes: safeTodayMinutes,
        streakDays: safeStreak,
        updatedAt: serverTimestamp(),
      });
    }

    if (weeklySnap.exists()) {
      batch.update(weeklyRef, {
        minutes: safeWeeklyMinutes,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(weeklyRef, {
        uid: params.studentUid,
        displayName: safeName,
        weekId: params.currentWeekId,
        minutes: safeWeeklyMinutes,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return {
      stars: safeStars,
      totalMinutes: safeTotalMinutes,
      weeklyMinutes: safeWeeklyMinutes,
      todayMinutes: safeTodayMinutes,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `users/${params.studentUid}`
    );
  }
}

// --- Aster Pro Community Store Helpers ---

export async function sendDirectMessage(params: {
  senderUid: string;
  senderName: string;
  recipientUid: string;
  recipientName: string;
  message: string;
}): Promise<string> {
  const cleanedMsg = params.message.trim().slice(0, 400);
  if (!cleanedMsg) throw new Error('Message cannot be empty.');
  if (params.senderUid === params.recipientUid) {
    throw new Error('Cannot message yourself.');
  }
  const msgId = generateSafeId('dm');
  const path = `directMessages/${msgId}`;
  try {
    await setDoc(doc(db, 'directMessages', msgId), {
      senderUid: params.senderUid,
      senderName: (params.senderName.trim() || 'Aster Scholar').slice(0, 80),
      recipientUid: params.recipientUid,
      recipientName: (params.recipientName.trim() || 'Scholar').slice(0, 80),
      message: cleanedMsg,
      read: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markDirectMessageRead(messageId: string): Promise<void> {
  if (!DOC_ID_REGEX.test(messageId)) return;
  const path = `directMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'directMessages', messageId), {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createGroupStudyRoom(params: {
  creatorId: string;
  creatorName: string;
  title: string;
  subjectTag: string;
  targetMinutes: number;
  todayMinutes: number;
  isFocusing: boolean;
}): Promise<string> {
  const roomId = generateSafeId('room');
  const title = params.title.trim().slice(0, 80);
  const subjectTag = (params.subjectTag.trim() || 'General').slice(0, 50);
  const targetMinutes = Math.min(
    480,
    Math.max(15, Math.round(params.targetMinutes || 60))
  );
  if (!title) throw new Error('Room title required.');
  const path = `groupStudyRooms/${roomId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'groupStudyRooms', roomId), {
      creatorId: params.creatorId,
      creatorName: (params.creatorName.trim() || 'Aster Scholar').slice(0, 80),
      title,
      subjectTag,
      targetMinutes,
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'groupStudyRooms', roomId, 'members', params.creatorId), {
      uid: params.creatorId,
      displayName: (params.creatorName.trim() || 'Aster Scholar').slice(0, 80),
      isFocusing: Boolean(params.isFocusing),
      todayMinutes: Math.min(1440, Math.max(0, Math.round(params.todayMinutes || 0))),
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return roomId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinGroupStudyRoom(params: {
  roomId: string;
  uid: string;
  displayName: string;
  isFocusing: boolean;
  todayMinutes: number;
}): Promise<void> {
  if (!DOC_ID_REGEX.test(params.roomId)) return;
  const path = `groupStudyRooms/${params.roomId}/members/${params.uid}`;
  const ref = doc(db, 'groupStudyRooms', params.roomId, 'members', params.uid);
  try {
    const existingSnap = await getDoc(ref);
    const safeName = (params.displayName.trim() || 'Aster Scholar').slice(0, 80);
    const safeToday = Math.min(1440, Math.max(0, Math.round(params.todayMinutes || 0)));
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        displayName: safeName,
        isFocusing: Boolean(params.isFocusing),
        todayMinutes: safeToday,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: params.uid,
        displayName: safeName,
        isFocusing: Boolean(params.isFocusing),
        todayMinutes: safeToday,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function leaveGroupStudyRoom(
  roomId: string,
  uid: string
): Promise<void> {
  if (!DOC_ID_REGEX.test(roomId)) return;
  const path = `groupStudyRooms/${roomId}/members/${uid}`;
  try {
    await deleteDoc(doc(db, 'groupStudyRooms', roomId, 'members', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function archiveGroupStudyRoom(roomId: string): Promise<void> {
  if (!DOC_ID_REGEX.test(roomId)) return;
  const path = `groupStudyRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'groupStudyRooms', roomId), {
      status: 'archived',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function sendGroupRoomMessage(params: {
  roomId: string;
  senderUid: string;
  senderName: string;
  text: string;
}): Promise<string> {
  const cleanedText = params.text.trim().slice(0, 300);
  if (!cleanedText || !DOC_ID_REGEX.test(params.roomId)) {
    throw new Error('Message cannot be empty.');
  }
  const msgId = generateSafeId('rmsg');
  const path = `groupStudyRooms/${params.roomId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'groupStudyRooms', params.roomId, 'messages', msgId), {
      roomId: params.roomId,
      senderUid: params.senderUid,
      senderName: (params.senderName.trim() || 'Aster Scholar').slice(0, 80),
      text: cleanedText,
      createdAt: serverTimestamp(),
    });
    return msgId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createFriendChallenge(params: {
  challengerUid: string;
  challengerName: string;
  opponentUid: string;
  opponentName: string;
  title: string;
  metricType: 'minutes' | 'sessions';
  targetValue: number;
  dueDate: string;
}): Promise<string> {
  if (params.challengerUid === params.opponentUid) {
    throw new Error('Cannot challenge yourself.');
  }
  const challengeId = generateSafeId('fchal');
  const title = params.title.trim().slice(0, 100);
  if (!title) throw new Error('Challenge title required.');
  const targetValue = Math.min(10000, Math.max(1, Math.round(params.targetValue || 60)));
  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(params.dueDate)
    ? params.dueDate
    : getFutureDateString(3);
  const path = `friendChallenges/${challengeId}`;
  try {
    await setDoc(doc(db, 'friendChallenges', challengeId), {
      challengerUid: params.challengerUid,
      challengerName: (params.challengerName.trim() || 'Aster Scholar').slice(0, 80),
      opponentUid: params.opponentUid,
      opponentName: (params.opponentName.trim() || 'Friend').slice(0, 80),
      title,
      metricType: params.metricType,
      targetValue,
      challengerProgress: 0,
      opponentProgress: 0,
      status: 'pending',
      winnerUid: '',
      dueDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return challengeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondFriendChallenge(
  challengeId: string,
  decision: 'active' | 'declined'
): Promise<void> {
  if (!DOC_ID_REGEX.test(challengeId)) return;
  const path = `friendChallenges/${challengeId}`;
  try {
    await updateDoc(doc(db, 'friendChallenges', challengeId), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFriendChallenge(challengeId: string): Promise<void> {
  if (!DOC_ID_REGEX.test(challengeId)) return;
  const path = `friendChallenges/${challengeId}`;
  try {
    await deleteDoc(doc(db, 'friendChallenges', challengeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function advanceFriendChallengesOnSession(params: {
  uid: string;
  loggedMinutes: number;
  activeFriendChallenges: FriendChallenge[];
}): Promise<number> {
  const safeMins = Math.min(480, Math.max(0, Math.round(params.loggedMinutes || 0)));
  if (safeMins === 0) return 0;
  const mine = params.activeFriendChallenges.filter(
    (c) =>
      c.status === 'active' &&
      (c.challengerUid === params.uid || c.opponentUid === params.uid)
  );
  if (mine.length === 0) return 0;

  let wins = 0;
  for (const chal of mine.slice(0, 10)) {
    const isChallenger = chal.challengerUid === params.uid;
    const delta = chal.metricType === 'minutes' ? safeMins : 1;
    const current = isChallenger ? chal.challengerProgress : chal.opponentProgress;
    const nextProgress = Math.min(100000, current + delta);
    const wonNow = nextProgress >= chal.targetValue;
    if (wonNow) wins += 1;

    const payload: Record<string, unknown> = {
      status: wonNow ? 'completed' : 'active',
      winnerUid: wonNow ? params.uid : chal.winnerUid || '',
      updatedAt: serverTimestamp(),
    };
    if (isChallenger) {
      payload.challengerProgress = nextProgress;
    } else {
      payload.opponentProgress = nextProgress;
    }

    try {
      await updateDoc(doc(db, 'friendChallenges', chal.id), payload);
    } catch (error) {
      console.error('Failed to advance friend challenge:', chal.id, error);
    }
  }
  return wins;
}


