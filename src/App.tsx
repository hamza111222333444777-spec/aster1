import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { BarChart3, Bell, Camera, Check, Download, Globe, MessageSquare, Moon, Pencil, ShieldCheck, Sun, Users, X } from 'lucide-react';
import { AppSidebar } from './components/AppSidebar';
import { BadgeUnlockModal, XpBurstOverlay } from './components/BadgeUnlockModal';
import { CloudOnboardingGate } from './components/CloudOnboardingGate';
import { FocusArena } from './components/FocusArena';
import { StudentLiveConsentOverlay } from './components/StudentLiveConsentOverlay';
import { TopBar } from './components/TopBar';

const AICoachView = lazy(() =>
  import('./components/AICoachView').then((m) => ({ default: m.AICoachView }))
);
const AdminLiveCheckInModal = lazy(() =>
  import('./components/AdminLiveCheckInModal').then((m) => ({
    default: m.AdminLiveCheckInModal,
  }))
);
const AdminMessageModal = lazy(() =>
  import('./components/AdminMessageModal').then((m) => ({
    default: m.AdminMessageModal,
  }))
);
const AdminMinutesReportModal = lazy(() =>
  import('./components/AdminMinutesReportModal').then((m) => ({
    default: m.AdminMinutesReportModal,
  }))
);
const AsterUniverseView = lazy(() =>
  import('./components/AsterUniverseView').then((m) => ({
    default: m.AsterUniverseView,
  }))
);
const AsterExpansionView = lazy(() =>
  import('./components/expansion/AsterExpansionView').then((m) => ({
    default: m.AsterExpansionView,
  }))
);
const AsterIntelligenceHub = lazy(() =>
  import('./components/AsterIntelligenceHub').then((m) => ({
    default: m.AsterIntelligenceHub,
  }))
);
const AvatarStudioModal = lazy(() =>
  import('./components/AvatarStudioModal').then((m) => ({
    default: m.AvatarStudioModal,
  }))
);
const BreakView = lazy(() =>
  import('./components/BreakView').then((m) => ({ default: m.BreakView }))
);
const ChallengesView = lazy(() =>
  import('./components/ChallengesView').then((m) => ({
    default: m.ChallengesView,
  }))
);
const HistoryAndLeaderboardView = lazy(() =>
  import('./components/HistoryAndLeaderboardView').then((m) => ({
    default: m.HistoryAndLeaderboardView,
  }))
);
const PrayerTimesModal = lazy(() =>
  import('./components/PrayerTimesModal').then((m) => ({
    default: m.PrayerTimesModal,
  }))
);
const RankOneCelebrationModal = lazy(() =>
  import('./components/RankOneCelebrationModal').then((m) => ({
    default: m.RankOneCelebrationModal,
  }))
);
const SubjectsView = lazy(() =>
  import('./components/SubjectsView').then((m) => ({
    default: m.SubjectsView,
  }))
);
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { translations } from './i18n';
import {
  advanceFriendChallengesOnSession,
  archiveGroupStudyRoom,
  calculateHourlyStarsEarned,
  claimWeeklyWinnerReward,
  clearLocalProgressBackup,
  computeNextStreak,
  createCloudChallenge,
  createCloudSubject,
  createCommunityChallenge,
  createFriendChallenge,
  createGroupStudyRoom,
  deleteAdminMessage,
  deleteCloudChallenge,
  deleteCloudSession,
  deleteCloudSubject,
  deleteCommunityChallenge,
  deleteFriendChallenge,
  ensureCloudUserAndDefaults,
  extractTimestampLocalDate,
  fetchLeaderboard,
  finalizePreviousWeekWinnerIfNeeded,
  generateSafeId,
  getLocalDateString,
  PERSONAL_CHALLENGE_REWARD_STARS,
  getPreviousWeekStartDateString,
  getWeekStartDateString,
  isAdminAccount,
  joinCommunityChallenge,
  joinGroupStudyRoom,
  leaveGroupStudyRoom,
  loadLocalProgressBackup,
  loadLocalWorkspace,
  LocalWorkspaceState,
  logCloudStudySession,
  markAdminMessageRead,
  markDirectMessageRead,
  resetCloudProgress,
  respondFriendChallenge,
  restoreCloudProgress,
  saveLocalProgressBackup,
  saveLocalWorkspace,
  sendAdminMessage,
  sendDirectMessage,
  sendGroupRoomMessage,
  sendStudyCheer,
  sumMinutesForWeek,
  syncCloudLeaderboard,
  syncWeeklyScore,
  toBackupSummary,
  claimDailyMissionCloudBonus,
  updateCloudDisplayName,
  updateCloudProfilePreferences,
  updateCloudSubjectProgress,
  updateStudyRoomPresence,
} from './services/studyStore';
import {
  FREEZE_GUEST_STAR_COST,
  FREEZE_UNLOCK_DAILY_MINUTES,
  MAX_STREAK_FREEZES,
  RetentionState,
  getDailyMissionForDate,
  loadRetentionState,
  saveRetentionState,
  shouldUseStreakFreeze,
} from './services/retentionStore';
import {
  AdminMessage,
  AppNotificationItem,
  Challenge,
  ChallengeMetric,
  CheerType,
  CommunityChallenge,
  CommunityParticipant,
  CommunitySubTab,
  DirectMessage,
  ExpansionSubTab,
  FocusMode,
  FriendChallenge,
  GroupRoomMember,
  GroupRoomMessage,
  GroupStudyRoom,
  Lang,
  LeaderboardEntry,
  LiveCheckIn,
  NavTab,
  ProgressBackupSummary,
  StudyCheer,
  StudyRoomEntry,
  StudySession,
  Subject,
  SubjectColor,
  ThemeMode,
  UserProfile,
  WeeklyScoreEntry,
  WeeklyWinnerEntry,
} from './types';
import {
  AlertPermissionStatus,
  getAlertPermissionStatus,
  registerAlertServiceWorker,
  requestAlertPermission,
  sendMotivationNotification,
  sendSessionCompleteNotification,
  sendUrgentLiveCheckInNotification,
} from './utils/notifications';
import {
  playBadgeUnlockSound,
  playCompletionChime,
  triggerAlertVibration,
  unlockAudio,
} from './utils/sound';
import {
  calculateXpForStarsGain,
  computeStudyMilestones,
  computeStudyXp,
  StudyMilestone,
} from './utils/scholarRank';
import {
  ASTER_UNIVERSE_WORLDS,
  dispatchAsterXpEvent,
} from './utils/asterUniverse';
import { initAsterGlobalBridge } from './utils/asterExpansion';
import {
  applyAccentThemeToDom,
  loadStudioPrefs,
  saveStudioPrefs,
  StudioPrefs,
} from './utils/avatarStudio';

const TIMER_STORAGE_KEY = 'tahady_active_timer_v1';

interface PersistedTimerState {
  isRunning: boolean;
  endAtMs: number | null;
  pausedRemainingSeconds: number;
  durationMinutes: number;
  mode: FocusMode;
  subjectId: string;
  goalNote: string;
}

function loadPersistedTimer(): PersistedTimerState | null {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
    if (
      typeof parsed.durationMinutes !== 'number' ||
      parsed.durationMinutes < 1 ||
      parsed.durationMinutes > 480
    ) {
      return null;
    }
    return {
      isRunning: Boolean(parsed.isRunning),
      endAtMs: typeof parsed.endAtMs === 'number' ? parsed.endAtMs : null,
      pausedRemainingSeconds:
        typeof parsed.pausedRemainingSeconds === 'number'
          ? Math.max(0, parsed.pausedRemainingSeconds)
          : parsed.durationMinutes * 60,
      durationMinutes: parsed.durationMinutes,
      mode:
        parsed.mode === 'pomodoro' ||
        parsed.mode === 'deep' ||
        parsed.mode === 'sprint' ||
        parsed.mode === 'manual'
          ? parsed.mode
          : 'pomodoro',
      subjectId: typeof parsed.subjectId === 'string' ? parsed.subjectId : '',
      goalNote: typeof parsed.goalNote === 'string' ? parsed.goalNote : '',
    };
  } catch {
    return null;
  }
}

function getDocTimestampMs(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export default function App() {
  const hasExplicitLocalLangRef = useRef<boolean>(
    (() => {
      try {
        const saved = localStorage.getItem('tahady_lang');
        return saved === 'ar' || saved === 'en';
      } catch {
        return false;
      }
    })()
  );

  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('tahady_lang');
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem('tahady_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [activeTab, setActiveTab] = useState<NavTab>('arena');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auth & Cloud State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [offlinePreview, setOfflinePreview] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudSubjects, setCloudSubjects] = useState<Subject[]>([]);
  const [cloudSessions, setCloudSessions] = useState<StudySession[]>([]);
  const [cloudChallenges, setCloudChallenges] = useState<Challenge[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [studyRooms, setStudyRooms] = useState<StudyRoomEntry[]>([]);
  const [studyRoomsLoaded, setStudyRoomsLoaded] = useState(false);
  const [weeklyScores, setWeeklyScores] = useState<WeeklyScoreEntry[]>([]);
  const [myWeeklyScoreDoc, setMyWeeklyScoreDoc] =
    useState<WeeklyScoreEntry | null>(null);
  const [weeklyScoresLoaded, setWeeklyScoresLoaded] = useState(false);
  const [weeklyWinners, setWeeklyWinners] = useState<WeeklyWinnerEntry[]>([]);
  const [adminMessages, setAdminMessages] = useState<AdminMessage[]>([]);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialRecipientUid, setAdminInitialRecipientUid] = useState('');
  const [sendingAdminMsg, setSendingAdminMsg] = useState(false);
  const [liveCheckIns, setLiveCheckIns] = useState<LiveCheckIn[]>([]);
  const [liveCheckInModalOpen, setLiveCheckInModalOpen] = useState(false);
  const [liveInitialStudentUid, setLiveInitialStudentUid] = useState('');
  const [activeLiveCheckInId, setActiveLiveCheckInId] = useState('');
  const [minutesReportModalOpen, setMinutesReportModalOpen] = useState(false);
  const [studyCheers, setStudyCheers] = useState<StudyCheer[]>([]);
  const [lastCompletedSummary, setLastCompletedSummary] = useState<{
    subjectName: string;
    minutes: number;
    starsEarned: number;
    xpEarned?: number;
  } | null>(null);
  const [showRankOneCelebration, setShowRankOneCelebration] = useState(false);
  const [expansionSubTab, setExpansionSubTab] = useState<ExpansionSubTab>('galaxy');
  const [coachInitialPrompt, setCoachInitialPrompt] = useState('');
  const [intelHubOpen, setIntelHubOpen] = useState(false);
  const [prayerModalOpen, setPrayerModalOpen] = useState(false);
  const [studioPrefs, setStudioPrefs] = useState<StudioPrefs>(() => loadStudioPrefs());
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [unlockedBadgeModal, setUnlockedBadgeModal] = useState<StudyMilestone | null>(null);
  const [xpBurst, setXpBurst] = useState<{ id: number; xp: number; stars: number } | null>(null);
  const xpBurstTimerRef = useRef<number | null>(null);
  const [communityChallenges, setCommunityChallenges] = useState<CommunityChallenge[]>([]);
  const [communityParticipants, setCommunityParticipants] = useState<
    Record<string, CommunityParticipant[]>
  >({});

  // Aster Pro Community Hub State (Group Study Rooms, Direct Messages, 1v1 Friend Duels)
  const [communitySubTab, setCommunitySubTab] = useState<CommunitySubTab>('rooms');
  const [groupRooms, setGroupRooms] = useState<GroupStudyRoom[]>([]);
  const [activeGroupRoomId, setActiveGroupRoomId] = useState('');
  const [activeRoomMembers, setActiveRoomMembers] = useState<GroupRoomMember[]>([]);
  const [activeRoomMessages, setActiveRoomMessages] = useState<GroupRoomMessage[]>([]);
  const [directMessagesReceived, setDirectMessagesReceived] = useState<DirectMessage[]>([]);
  const [directMessagesSent, setDirectMessagesSent] = useState<DirectMessage[]>([]);
  const [selectedDmPeerUid, setSelectedDmPeerUid] = useState('');
  const [friendChallengesAsChallenger, setFriendChallengesAsChallenger] = useState<
    FriendChallenge[]
  >([]);
  const [friendChallengesAsOpponent, setFriendChallengesAsOpponent] = useState<
    FriendChallenge[]
  >([]);

  const [cloudBackup, setCloudBackup] = useState<ProgressBackupSummary | null>(
    null
  );

  // Local Guest State
  const [localState, setLocalState] = useState<LocalWorkspaceState>(() =>
    loadLocalWorkspace(lang)
  );
  const [localBackup, setLocalBackup] = useState<LocalWorkspaceState | null>(() =>
    loadLocalProgressBackup(lang)
  );
  const [retention, setRetention] = useState<RetentionState>(() =>
    loadRetentionState('guest_local')
  );

  // Inline Name Editing
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  // Timer State (timestamp-backed so counting survives lock screen & app switching)
  const [initialTimer] = useState<PersistedTimerState | null>(() =>
    loadPersistedTimer()
  );
  const [timerMode, setTimerMode] = useState<FocusMode>(
    () => initialTimer?.mode ?? 'pomodoro'
  );
  const [durationMinutes, setDurationMinutes] = useState(
    () => initialTimer?.durationMinutes ?? 25
  );
  const [endAtMs, setEndAtMs] = useState<number | null>(() =>
    initialTimer?.isRunning && initialTimer.endAtMs ? initialTimer.endAtMs : null
  );
  const [isRunning, setIsRunning] = useState(() =>
    Boolean(initialTimer?.isRunning && initialTimer.endAtMs)
  );
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (initialTimer?.isRunning && initialTimer.endAtMs) {
      return Math.max(0, Math.ceil((initialTimer.endAtMs - Date.now()) / 1000));
    }
    return initialTimer?.pausedRemainingSeconds ?? 25 * 60;
  });
  const [selectedSubjectId, setSelectedSubjectId] = useState(
    () => initialTimer?.subjectId ?? ''
  );
  const [goalNote, setGoalNote] = useState(() => initialTimer?.goalNote ?? '');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tahady_sound_enabled_v1');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });
  const [autoBreakEnabled, setAutoBreakEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tahady_auto_break_v1') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('tahady_sound_enabled_v1', soundEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem('tahady_auto_break_v1', autoBreakEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [autoBreakEnabled]);
  const [alertPermission, setAlertPermission] = useState<AlertPermissionStatus>(
    () => getAlertPermissionStatus()
  );

  const pendingCloudNameRef = useRef<string>('');
  const lastPresenceKeyRef = useRef<string>('');
  const lastGroupRoomPresenceKeyRef = useRef<string>('');
  const lastWeeklySyncKeyRef = useRef<string>('');
  const finalizedPrevWeekRef = useRef<string>('');
  const claimingWinnerWeekRef = useRef<Set<string>>(new Set());
  const seenUnreadMsgIdsRef = useRef<Set<string> | null>(null);
  const seenCheerKeysRef = useRef<Set<string> | null>(null);
  const notifiedLiveReqIdsRef = useRef<Set<string>>(new Set());
  const completingRef = useRef(false);
  const sessionInFlightRef = useRef(false);
  const missionClaimInFlightRef = useRef(false);
  const halfwayNotifiedRef = useRef(false);
  const nearHourNotifiedBucketRef = useRef<number>(-1);
  const crossedHourNotifiedBucketRef = useRef<number>(-1);
  const langRef = useRef<Lang>(lang);
  langRef.current = lang;

  const t = translations[lang];
  const isSignedIn = Boolean(authReady && firebaseUser);
  const isAdminUser = Boolean(isSignedIn && isAdminAccount(firebaseUser));

  // Pre-unlock browser AudioContext on first interaction so incoming live check-in rings loudly immediately
  useEffect(() => {
    const handleFirstGesture = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Apply theme class & direction attributes cleanly
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    try {
      localStorage.setItem('tahady_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('tahady_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  // Sync language with cloud profile on fresh devices that have no explicit local override yet
  useEffect(() => {
    if (!cloudProfile) return;
    if (!hasExplicitLocalLangRef.current && cloudProfile.preferredLang) {
      setLang(cloudProfile.preferredLang);
    }
  }, [cloudProfile]);

  // Persist local guest state
  useEffect(() => {
    if (!isSignedIn) {
      saveLocalWorkspace(localState);
    }
  }, [localState, isSignedIn]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const id = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(id);
  }, [toastMessage]);

  useEffect(() => {
    applyAccentThemeToDom(studioPrefs.accentTheme);
    saveStudioPrefs(studioPrefs);
  }, [studioPrefs]);

  useEffect(() => {
    return () => {
      if (xpBurstTimerRef.current !== null) {
        window.clearTimeout(xpBurstTimerRef.current);
      }
    };
  }, []);

  const triggerXpBurst = useCallback((xp: number, stars: number) => {
    if (xp <= 0 && stars <= 0) return;
    if (xpBurstTimerRef.current !== null) {
      window.clearTimeout(xpBurstTimerRef.current);
    }
    setXpBurst({ id: Date.now(), xp, stars });
    xpBurstTimerRef.current = window.setTimeout(() => {
      setXpBurst(null);
      xpBurstTimerRef.current = null;
    }, 2500);
  }, []);

  const recordFirestoreFailure = useCallback(
    (err: unknown, op: OperationType, path: string | null) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        const msg =
          wrapped instanceof Error ? wrapped.message : String(wrapped);
        setCloudError(msg);
      }
    },
    []
  );

  const showCloudFailureToast = useCallback(
    (err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.toLowerCase().includes('quota exceeded') ||
        msg.toLowerCase().includes('resource-exhausted')
      ) {
        showToast(t.quotaExceededToast);
      } else {
        showToast(t.operationFailedToast);
      }
    },
    [showToast, t.operationFailedToast, t.quotaExceededToast]
  );

  // Subscribe to Firebase Auth once
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setCloudReady(false);
        setCloudError(null);
        setAuthError(null);
        const chosenName = pendingCloudNameRef.current.trim();
        pendingCloudNameRef.current = '';
        try {
          await ensureCloudUserAndDefaults(
            user.uid,
            user.displayName || 'Aster Scholar',
            langRef.current,
            chosenName || undefined
          );
          setCloudReady(true);
        } catch (err) {
          console.error('Cloud init failed:', err);
          setCloudError(err instanceof Error ? err.message : String(err));
        }
      } else {
        setCloudReady(false);
        setCloudError(null);
        setCloudProfile(null);
        setCloudSubjects([]);
        setCloudSessions([]);
        setCloudChallenges([]);
        setLeaderboard([]);
        setStudyRooms([]);
        setWeeklyScores([]);
        setWeeklyWinners([]);
        setAdminMessages([]);
        setAdminModalOpen(false);
        setAdminInitialRecipientUid('');
        setLiveCheckIns([]);
        setLiveCheckInModalOpen(false);
        setLiveInitialStudentUid('');
        setActiveLiveCheckInId('');
        setMinutesReportModalOpen(false);
        setStudyCheers([]);
        setLastCompletedSummary(null);
        seenUnreadMsgIdsRef.current = null;
        seenCheerKeysRef.current = null;
        setShowRankOneCelebration(false);
        setCommunityChallenges([]);
        setCommunityParticipants({});
        setGroupRooms([]);
        setActiveGroupRoomId('');
        setActiveRoomMembers([]);
        setActiveRoomMessages([]);
        setDirectMessagesReceived([]);
        setDirectMessagesSent([]);
        setSelectedDmPeerUid('');
        setFriendChallengesAsChallenger([]);
        setFriendChallengesAsOpponent([]);
        lastGroupRoomPresenceKeyRef.current = '';
        setCloudBackup(null);
      }
    });
    return unsub;
  }, []);

  const handleRetryCloudSync = useCallback(async () => {
    if (!firebaseUser) return;
    setCloudError(null);
    setCloudReady(false);
    try {
      await ensureCloudUserAndDefaults(
        firebaseUser.uid,
        firebaseUser.displayName || 'Aster Scholar',
        langRef.current
      );
      setCloudReady(true);
    } catch (err) {
      console.error('Cloud retry failed:', err);
      setCloudError(err instanceof Error ? err.message : String(err));
    }
  }, [firebaseUser]);

  // Attach bounded Firestore listeners once auth + cloud parent doc are ready
  useEffect(() => {
    if (!authReady || !firebaseUser || !cloudReady) return;
    const uid = firebaseUser.uid;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const raw = snap.data() as Partial<UserProfile>;
          setCloudProfile({
            uid,
            displayName: (raw.displayName || 'Aster Scholar').trim() || 'Aster Scholar',
            dailyGoalMinutes: raw.dailyGoalMinutes ?? 120,
            totalMinutes: raw.totalMinutes ?? 0,
            stars: raw.stars ?? 0,
            streakDays: raw.streakDays ?? 0,
            lastStudyDate: raw.lastStudyDate ?? '',
            preferredLang: raw.preferredLang === 'ar' ? 'ar' : 'en',
          });
        }
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.GET, `users/${uid}`);
      }
    );

    const unsubBackup = onSnapshot(
      doc(db, 'users', uid, 'backups', 'latest'),
      (snap) => {
        if (snap.exists()) {
          const b = snap.data() as Partial<ProgressBackupSummary>;
          setCloudBackup({
            stars: Math.max(0, Math.round(Number(b.stars) || 0)),
            totalMinutes: Math.max(0, Math.round(Number(b.totalMinutes) || 0)),
            streakDays: Math.max(0, Math.round(Number(b.streakDays) || 0)),
          });
        } else {
          setCloudBackup(null);
        }
      },
      () => {
        setCloudBackup(null);
      }
    );

    const unsubSubjects = onSnapshot(
      query(
        collection(db, 'users', uid, 'subjects'),
        where('ownerId', '==', uid),
        limit(50)
      ),
      (snap) => {
        setCloudSubjects(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Subject, 'id'>) }))
        );
      },
      (error) => {
        recordFirestoreFailure(
          error,
          OperationType.LIST,
          `users/${uid}/subjects`
        );
      }
    );

    const unsubSessions = onSnapshot(
      query(
        collection(db, 'users', uid, 'sessions'),
        where('ownerId', '==', uid),
        limit(50)
      ),
      (snap) => {
        setCloudSessions(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StudySession, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(
          error,
          OperationType.LIST,
          `users/${uid}/sessions`
        );
      }
    );

    const unsubChallenges = onSnapshot(
      query(
        collection(db, 'users', uid, 'challenges'),
        where('ownerId', '==', uid),
        limit(50)
      ),
      (snap) => {
        setCloudChallenges(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Challenge, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(
          error,
          OperationType.LIST,
          `users/${uid}/challenges`
        );
      }
    );

    const unsubLeaderboard = onSnapshot(
      query(collection(db, 'leaderboard'), limit(50)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as LeaderboardEntry)
          .sort((a, b) => b.stars - a.stars || b.totalMinutes - a.totalMinutes);
        setLeaderboard(list);
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'leaderboard');
      }
    );

    const unsubStudyRooms = onSnapshot(
      query(collection(db, 'studyRooms'), limit(50)),
      (snap) => {
        const rooms = snap.docs
          .map((d) => d.data() as StudyRoomEntry)
          .sort((a, b) => {
            if (a.status !== b.status) return a.status === 'focusing' ? -1 : 1;
            return b.todayMinutes - a.todayMinutes;
          });
        setStudyRooms(rooms);
        setStudyRoomsLoaded(true);
      },
      (error) => {
        setStudyRoomsLoaded(true);
        recordFirestoreFailure(error, OperationType.LIST, 'studyRooms');
      }
    );

    const unsubCommunityChallenges = onSnapshot(
      query(collection(db, 'communityChallenges'), limit(20)),
      (snap) => {
        setCommunityChallenges(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CommunityChallenge, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(
          error,
          OperationType.LIST,
          'communityChallenges'
        );
      }
    );

    const currentWeekId = getWeekStartDateString();
    const unsubWeeklyScores = onSnapshot(
      query(
        collection(db, 'weeklyScores'),
        where('weekId', '==', currentWeekId),
        limit(50)
      ),
      (snap) => {
        const rawList = snap.docs.map((d) => d.data() as WeeklyScoreEntry);
        const mine = rawList.find((entry) => entry.uid === uid) ?? null;
        setMyWeeklyScoreDoc(mine);
        const list = rawList
          .filter((entry) => entry.minutes > 0)
          .sort((a, b) => b.minutes - a.minutes || a.uid.localeCompare(b.uid));
        setWeeklyScores(list);
        setWeeklyScoresLoaded(true);
      },
      (error) => {
        setWeeklyScoresLoaded(true);
        recordFirestoreFailure(error, OperationType.LIST, 'weeklyScores');
      }
    );

    const unsubWeeklyWinners = onSnapshot(
      query(collection(db, 'weeklyWinners'), limit(24)),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as WeeklyWinnerEntry)
          .sort((a, b) => b.weekId.localeCompare(a.weekId));
        setWeeklyWinners(list);
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'weeklyWinners');
      }
    );

    const adminMsgQuery = isAdminUser
      ? query(collection(db, 'adminMessages'), limit(50))
      : query(
          collection(db, 'adminMessages'),
          where('recipientUid', '==', uid),
          limit(50)
        );

    const unsubAdminMessages = onSnapshot(
      adminMsgQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AdminMessage, 'id'>),
          }))
          .sort((a, b) => {
            const getMs = (ts: unknown) => {
              if (ts && typeof ts === 'object' && 'toMillis' in ts) {
                return (ts as { toMillis: () => number }).toMillis();
              }
              return 0;
            };
            return getMs(b.createdAt) - getMs(a.createdAt);
          });
        setAdminMessages(list);
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'adminMessages');
      }
    );

    const liveCheckInQuery = isAdminUser
      ? query(collection(db, 'liveCheckIns'), limit(50))
      : query(
          collection(db, 'liveCheckIns'),
          where('studentUid', '==', uid),
          limit(50)
        );

    const unsubLiveCheckIns = onSnapshot(
      liveCheckInQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<LiveCheckIn, 'id'>),
          }))
          .sort((a, b) => {
            const getMs = (ts: unknown) => {
              if (ts && typeof ts === 'object' && 'toMillis' in ts) {
                return (ts as { toMillis: () => number }).toMillis();
              }
              return 0;
            };
            return getMs(b.createdAt) - getMs(a.createdAt);
          });
        setLiveCheckIns(list);
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'liveCheckIns');
      }
    );

    const todayCheerDate = getLocalDateString();
    const unsubStudyCheers = onSnapshot(
      query(
        collection(db, 'studyCheers'),
        where('cheerDate', '==', todayCheerDate),
        limit(50)
      ),
      (snap) => {
        setStudyCheers(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<StudyCheer, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'studyCheers');
      }
    );

    const unsubGroupRooms = onSnapshot(
      query(
        collection(db, 'groupStudyRooms'),
        where('status', '==', 'open'),
        limit(25)
      ),
      (snap) => {
        const rooms = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GroupStudyRoom, 'id'>),
          }))
          .sort((a, b) => getDocTimestampMs(b.createdAt) - getDocTimestampMs(a.createdAt));
        setGroupRooms(rooms);
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'groupStudyRooms');
      }
    );

    const unsubDmsReceived = onSnapshot(
      query(
        collection(db, 'directMessages'),
        where('recipientUid', '==', uid),
        limit(40)
      ),
      (snap) => {
        setDirectMessagesReceived(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DirectMessage, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'directMessages');
      }
    );

    const unsubDmsSent = onSnapshot(
      query(
        collection(db, 'directMessages'),
        where('senderUid', '==', uid),
        limit(40)
      ),
      (snap) => {
        setDirectMessagesSent(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<DirectMessage, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'directMessages');
      }
    );

    const unsubFriendChallengesChallenger = onSnapshot(
      query(
        collection(db, 'friendChallenges'),
        where('challengerUid', '==', uid),
        limit(25)
      ),
      (snap) => {
        setFriendChallengesAsChallenger(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FriendChallenge, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'friendChallenges');
      }
    );

    const unsubFriendChallengesOpponent = onSnapshot(
      query(
        collection(db, 'friendChallenges'),
        where('opponentUid', '==', uid),
        limit(25)
      ),
      (snap) => {
        setFriendChallengesAsOpponent(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<FriendChallenge, 'id'>),
          }))
        );
      },
      (error) => {
        recordFirestoreFailure(error, OperationType.LIST, 'friendChallenges');
      }
    );

    return () => {
      setStudyRoomsLoaded(false);
      setWeeklyScoresLoaded(false);
      setMyWeeklyScoreDoc(null);
      unsubProfile();
      unsubBackup();
      unsubSubjects();
      unsubSessions();
      unsubChallenges();
      unsubLeaderboard();
      unsubStudyRooms();
      unsubCommunityChallenges();
      unsubWeeklyScores();
      unsubWeeklyWinners();
      unsubAdminMessages();
      unsubLiveCheckIns();
      unsubStudyCheers();
      unsubGroupRooms();
      unsubDmsReceived();
      unsubDmsSent();
      unsubFriendChallengesChallenger();
      unsubFriendChallengesOpponent();
    };
  }, [authReady, firebaseUser, cloudReady, isAdminUser, recordFirestoreFailure]);

  // Listen to participants for each active community challenge
  useEffect(() => {
    if (!authReady || !firebaseUser || !cloudReady || communityChallenges.length === 0) {
      return;
    }

    const unsubs = communityChallenges.map((comm) =>
      onSnapshot(
        query(collection(db, 'communityChallenges', comm.id, 'participants'), limit(50)),
        (snap) => {
          const list = snap.docs.map((d) => d.data() as CommunityParticipant);
          setCommunityParticipants((prev) => ({
            ...prev,
            [comm.id]: list,
          }));
        },
        (error) => {
          recordFirestoreFailure(
            error,
            OperationType.LIST,
            `communityChallenges/${comm.id}/participants`
          );
        }
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, cloudReady, communityChallenges, recordFirestoreFailure]);

  // Listen to members & messages of the selected Group Study Room
  useEffect(() => {
    if (!authReady || !firebaseUser || !cloudReady || !activeGroupRoomId) {
      setActiveRoomMembers([]);
      setActiveRoomMessages([]);
      return;
    }

    const roomExists = groupRooms.some((r) => r.id === activeGroupRoomId);
    if (!roomExists) {
      setActiveGroupRoomId('');
      setActiveRoomMembers([]);
      setActiveRoomMessages([]);
      return;
    }

    const unsubMembers = onSnapshot(
      query(
        collection(db, 'groupStudyRooms', activeGroupRoomId, 'members'),
        limit(30)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as GroupRoomMember)
          .sort((a, b) => {
            if (a.isFocusing !== b.isFocusing) return a.isFocusing ? -1 : 1;
            return b.todayMinutes - a.todayMinutes;
          });
        setActiveRoomMembers(list);
      },
      (error) => {
        recordFirestoreFailure(
          error,
          OperationType.LIST,
          `groupStudyRooms/${activeGroupRoomId}/members`
        );
      }
    );

    const unsubMessages = onSnapshot(
      query(
        collection(db, 'groupStudyRooms', activeGroupRoomId, 'messages'),
        limit(50)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => ({
            id: d.id,
            ...(d.data() as Omit<GroupRoomMessage, 'id'>),
          }))
          .sort((a, b) => getDocTimestampMs(a.createdAt) - getDocTimestampMs(b.createdAt));
        setActiveRoomMessages(list);
      },
      (error) => {
        recordFirestoreFailure(
          error,
          OperationType.LIST,
          `groupStudyRooms/${activeGroupRoomId}/messages`
        );
      }
    );

    return () => {
      unsubMembers();
      unsubMessages();
    };
  }, [authReady, firebaseUser, cloudReady, activeGroupRoomId, groupRooms, recordFirestoreFailure]);

  const activeProfile: UserProfile =
    isSignedIn && cloudProfile ? cloudProfile : localState.profile;
  const activeSubjects = isSignedIn ? cloudSubjects : localState.subjects;
  const activeSessions = isSignedIn ? cloudSessions : localState.sessions;
  const activeChallenges = isSignedIn
    ? cloudChallenges
    : localState.challenges;

  // Ensure selectedSubjectId points to a valid subject once workspace subjects load
  useEffect(() => {
    if (isSignedIn && !cloudReady) return;
    if (activeSubjects.length === 0) {
      setSelectedSubjectId('');
      return;
    }
    if (!activeSubjects.some((s) => s.id === selectedSubjectId)) {
      setSelectedSubjectId(activeSubjects[0].id);
    }
  }, [isSignedIn, cloudReady, activeSubjects, selectedSubjectId]);

  const todayStr = getLocalDateString();
  const currentWeekId = getWeekStartDateString();
  const previousWeekId = getPreviousWeekStartDateString();

  // Keep retention state scoped to the active account UID
  useEffect(() => {
    setRetention(loadRetentionState(activeProfile.uid));
  }, [activeProfile.uid]);

  // Detect newly unlocked achievement badges and celebrate with sound + modal
  useEffect(() => {
    if (isSignedIn && !cloudReady) return;
    const storageKey = `aster_seen_badges_v1_${activeProfile.uid}`;
    const milestones = computeStudyMilestones(activeProfile, activeSessions.length);
    const unlocked = milestones.filter((m) => m.unlocked);
    const unlockedIds = unlocked.map((m) => m.id);
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw === null) {
        localStorage.setItem(storageKey, JSON.stringify(unlockedIds));
        return;
      }
      const seenSet = new Set<string>(JSON.parse(raw) as string[]);
      const newlyUnlocked = unlocked.find((m) => !seenSet.has(m.id));
      if (newlyUnlocked) {
        const merged = Array.from(new Set([...seenSet, ...unlockedIds]));
        localStorage.setItem(storageKey, JSON.stringify(merged));
        if (soundEnabled) playBadgeUnlockSound();
        setUnlockedBadgeModal(newlyUnlocked);
        window.Aster?.unlockAchievement(newlyUnlocked.id);
      } else if (unlockedIds.some((id) => !seenSet.has(id))) {
        const merged = Array.from(new Set([...seenSet, ...unlockedIds]));
        localStorage.setItem(storageKey, JSON.stringify(merged));
      }
    } catch {
      // ignore storage errors
    }
  }, [
    isSignedIn,
    cloudReady,
    activeProfile,
    activeSessions.length,
    soundEnabled,
  ]);

  // Sync unified Aster Universe XP & shared window.Aster bridge and celebrate newly discovered worlds
  useEffect(() => {
    if (isSignedIn && !cloudReady) return;
    const currentXp = computeStudyXp(activeProfile);
    initAsterGlobalBridge(currentXp);
    const seenKey = `aster_seen_worlds_v1_${activeProfile.uid}`;
    const unlockedIds = ASTER_UNIVERSE_WORLDS.filter((w) => currentXp >= w.xpRequired).map(
      (w) => w.id
    );
    try {
      localStorage.setItem('aster_universe_xp', String(currentXp));
      const raw = localStorage.getItem(seenKey);
      if (raw === null) {
        localStorage.setItem(seenKey, JSON.stringify(unlockedIds));
        return;
      }
      const seenSet = new Set<string>(JSON.parse(raw) as string[]);
      const newlyUnlocked = ASTER_UNIVERSE_WORLDS.find(
        (w) => currentXp >= w.xpRequired && !seenSet.has(w.id)
      );
      if (newlyUnlocked) {
        const merged = Array.from(new Set([...seenSet, ...unlockedIds]));
        localStorage.setItem(seenKey, JSON.stringify(merged));
        if (soundEnabled) playBadgeUnlockSound();
        showToast(
          lang === 'ar'
            ? `🎉 تم فتح عالم جديد في كون أستر: ${newlyUnlocked.nameAr} ${newlyUnlocked.icon}`
            : `🎉 NEW WORLD UNLOCKED: ${newlyUnlocked.nameEn} ${newlyUnlocked.icon}`
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [isSignedIn, cloudReady, activeProfile, soundEnabled, lang, showToast]);

  const updateRetention = useCallback(
    (updater: (prev: RetentionState) => RetentionState) => {
      setRetention((prev) => {
        const next = updater(prev);
        saveRetentionState(activeProfile.uid, next);
        return next;
      });
    },
    [activeProfile.uid]
  );

  const sessionsTodayMinutes = useMemo(
    () =>
      activeSessions
        .filter((s) => s.studyDate === todayStr)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [activeSessions, todayStr]
  );

  const todayMinutes = useMemo(() => {
    if (!isSignedIn || !firebaseUser) return sessionsTodayMinutes;
    const myRoom = studyRooms.find((r) => r.uid === firebaseUser.uid);
    if (!myRoom) return sessionsTodayMinutes;
    const roomDate = extractTimestampLocalDate(myRoom.updatedAt);
    if (roomDate && roomDate !== todayStr) return 0;
    return Math.max(0, Math.round(Number(myRoom.todayMinutes) || 0));
  }, [isSignedIn, firebaseUser, studyRooms, sessionsTodayMinutes, todayStr]);

  const currentWeekMyMinutes = useMemo(() => {
    const fromSessions = sumMinutesForWeek(activeSessions, currentWeekId);
    if (!isSignedIn || !firebaseUser) return fromSessions;
    if (myWeeklyScoreDoc && myWeeklyScoreDoc.weekId === currentWeekId) {
      return Math.max(0, Math.round(Number(myWeeklyScoreDoc.minutes) || 0));
    }
    return fromSessions;
  }, [activeSessions, currentWeekId, isSignedIn, firebaseUser, myWeeklyScoreDoc]);

  const previousWeekMyMinutes = useMemo(
    () => sumMinutesForWeek(activeSessions, previousWeekId),
    [activeSessions, previousWeekId]
  );

  // Sync live study room presence only when name/status/subject/day changes (never fight Firestore todayMinutes/streakDays)
  const cloudDisplayName = cloudProfile?.displayName || '';
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady || !cloudProfile || !studyRoomsLoaded) {
      return;
    }
    const activeSub =
      activeSubjects.find((s) => s.id === selectedSubjectId) || activeSubjects[0];
    const subjectName = isRunning ? activeSub?.name || '' : '';
    const status: 'focusing' | 'idle' = isRunning ? 'focusing' : 'idle';
    const nextKey = `${firebaseUser.uid}|${cloudDisplayName}|${status}|${subjectName}|${todayStr}`;
    if (lastPresenceKeyRef.current === nextKey) return;
    lastPresenceKeyRef.current = nextKey;

    updateStudyRoomPresence(firebaseUser.uid, {
      displayName: cloudDisplayName,
      subjectName,
      status,
      todayMinutes,
      streakDays: cloudProfile.streakDays,
    }).catch(() => {});
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    cloudDisplayName,
    studyRoomsLoaded,
    isRunning,
    selectedSubjectId,
    activeSubjects,
    todayStr,
  ]);

  const joinedCommunityParticipants = useMemo(() => {
    const map: Record<string, CommunityParticipant | undefined> = {};
    if (!firebaseUser) return map;
    for (const [commId, parts] of Object.entries(communityParticipants)) {
      const mine = parts.find((p) => p.uid === firebaseUser.uid);
      if (mine) {
        map[commId] = mine;
      }
    }
    return map;
  }, [communityParticipants, firebaseUser]);

  const displayedLeaderboard: LeaderboardEntry[] = useMemo(() => {
    if (isSignedIn && leaderboard.length > 0) {
      return leaderboard;
    }
    return [
      {
        uid: activeProfile.uid,
        displayName: activeProfile.displayName,
        totalMinutes: activeProfile.totalMinutes,
        stars: activeProfile.stars,
        streakDays: activeProfile.streakDays,
      },
    ];
  }, [isSignedIn, leaderboard, activeProfile]);

  const displayedWeeklyScores: WeeklyScoreEntry[] = useMemo(() => {
    if (isSignedIn) {
      return weeklyScores;
    }
    if (currentWeekMyMinutes <= 0) return [];
    return [
      {
        uid: activeProfile.uid,
        displayName: activeProfile.displayName,
        weekId: currentWeekId,
        minutes: currentWeekMyMinutes,
      },
    ];
  }, [isSignedIn, weeklyScores, currentWeekMyMinutes, activeProfile, currentWeekId]);

  const adminLearnerOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of leaderboard) {
      map.set(entry.uid, entry.displayName);
    }
    for (const room of studyRooms) {
      if (!map.has(room.uid)) {
        map.set(room.uid, room.displayName);
      }
    }
    for (const score of weeklyScores) {
      if (!map.has(score.uid)) {
        map.set(score.uid, score.displayName);
      }
    }
    return Array.from(map.entries()).map(([uid, displayName]) => ({
      uid,
      displayName,
    }));
  }, [leaderboard, studyRooms, weeklyScores]);

  const receivedAdminMessages = useMemo(() => {
    if (!isSignedIn || !firebaseUser) return [];
    return adminMessages.filter((m) => m.recipientUid === firebaseUser.uid);
  }, [isSignedIn, firebaseUser, adminMessages]);

  const unreadAdminMessages = useMemo(
    () => receivedAdminMessages.filter((m) => !m.read),
    [receivedAdminMessages]
  );

  const directMessages = useMemo(() => {
    const byId = new Map<string, DirectMessage>();
    for (const m of directMessagesReceived) byId.set(m.id, m);
    for (const m of directMessagesSent) byId.set(m.id, m);
    return Array.from(byId.values()).sort(
      (a, b) => getDocTimestampMs(a.createdAt) - getDocTimestampMs(b.createdAt)
    );
  }, [directMessagesReceived, directMessagesSent]);

  const friendChallenges = useMemo(() => {
    const byId = new Map<string, FriendChallenge>();
    for (const c of friendChallengesAsChallenger) byId.set(c.id, c);
    for (const c of friendChallengesAsOpponent) byId.set(c.id, c);
    return Array.from(byId.values()).sort(
      (a, b) => getDocTimestampMs(b.updatedAt) - getDocTimestampMs(a.updatedAt)
    );
  }, [friendChallengesAsChallenger, friendChallengesAsOpponent]);

  const notifications = useMemo<AppNotificationItem[]>(() => {
    if (!isSignedIn || !firebaseUser) return [];
    const uid = firebaseUser.uid;
    const list: AppNotificationItem[] = [];

    for (const m of unreadAdminMessages.slice(0, 6)) {
      list.push({
        id: `admin_${m.id}`,
        kind: 'admin',
        title: `${t.coachMessageTitle} · ${m.senderName}`,
        body: m.message,
        unread: true,
        createdAtMs: getDocTimestampMs(m.createdAt),
      });
    }

    for (const dm of directMessagesReceived) {
      if (dm.recipientUid !== uid || dm.read) continue;
      list.push({
        id: `dm_${dm.id}`,
        kind: 'dm',
        title: dm.senderName,
        body: dm.message,
        unread: true,
        createdAtMs: getDocTimestampMs(dm.createdAt),
        targetSubTab: 'messages',
        peerUid: dm.senderUid,
      });
    }

    for (const ch of friendChallengesAsOpponent) {
      if (ch.status !== 'pending') continue;
      list.push({
        id: `fchal_${ch.id}`,
        kind: 'friend_challenge',
        title:
          lang === 'ar'
            ? `تحدي جديد من ${ch.challengerName}`
            : `New duel from ${ch.challengerName}`,
        body: ch.title,
        unread: true,
        createdAtMs: getDocTimestampMs(ch.createdAt),
        targetSubTab: 'friends',
      });
    }

    for (const cheer of studyCheers) {
      if (cheer.recipientUid !== uid) continue;
      list.push({
        id: `cheer_${cheer.id}`,
        kind: 'cheer',
        title: cheer.senderName,
        body:
          lang === 'ar'
            ? `أرسل لك تشجيعاً اليوم`
            : `Sent you a cheer today`,
        unread: false,
        createdAtMs: getDocTimestampMs(cheer.updatedAt || cheer.createdAt),
      });
    }

    return list.sort((a, b) => b.createdAtMs - a.createdAtMs).slice(0, 20);
  }, [
    isSignedIn,
    firebaseUser,
    unreadAdminMessages,
    directMessagesReceived,
    friendChallengesAsOpponent,
    studyCheers,
    lang,
    t.coachMessageTitle,
  ]);

  // Keep user's focusing status synced inside their active Group Study Room (only on meaningful changes)
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady || !cloudProfile) return;
    if (!activeGroupRoomId) {
      lastGroupRoomPresenceKeyRef.current = '';
      return;
    }
    const uid = firebaseUser.uid;
    const isMember = activeRoomMembers.some((m) => m.uid === uid);
    if (!isMember) return;
    const key = `${activeGroupRoomId}|${uid}|${cloudProfile.displayName}|${isRunning}|${todayMinutes}`;
    if (lastGroupRoomPresenceKeyRef.current === key) return;
    lastGroupRoomPresenceKeyRef.current = key;
    void joinGroupStudyRoom({
      roomId: activeGroupRoomId,
      uid,
      displayName: cloudProfile.displayName,
      isFocusing: isRunning,
      todayMinutes,
    }).catch(() => {
      // non-fatal presence sync
    });
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    cloudProfile,
    activeGroupRoomId,
    activeRoomMembers,
    isRunning,
    todayMinutes,
  ]);

  // Alert student with sound/notification when a new unread admin message arrives live
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady) return;
    const currentIds = new Set(unreadAdminMessages.map((m) => m.id));
    if (seenUnreadMsgIdsRef.current === null) {
      seenUnreadMsgIdsRef.current = currentIds;
      return;
    }
    const brandNew = unreadAdminMessages.find(
      (m) => !seenUnreadMsgIdsRef.current!.has(m.id)
    );
    seenUnreadMsgIdsRef.current = currentIds;
    if (brandNew) {
      if (soundEnabled) {
        playCompletionChime();
      }
      triggerAlertVibration();
      if (document.hidden) {
        void sendMotivationNotification(t.coachNewMsgNotifTitle, brandNew.message);
      }
    }
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    unreadAdminMessages,
    soundEnabled,
    t.coachNewMsgNotifTitle,
  ]);

  // Trigger urgent system notification + repeating background alerts when Admin requests live camera/mic
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady || isAdminUser) return;
    const pendingReq = liveCheckIns.find(
      (c) => c.studentUid === firebaseUser.uid && c.status === 'requested'
    );
    if (!pendingReq) return;

    const body = `${pendingReq.adminName} ${t.liveUrgentNotifBodyPrefix}`;
    if (!notifiedLiveReqIdsRef.current.has(pendingReq.id)) {
      notifiedLiveReqIdsRef.current.add(pendingReq.id);
      showToast(body);
      void sendUrgentLiveCheckInNotification(t.liveUrgentNotifTitle, body);
    }

    let repeatCount = 0;
    const intervalId = window.setInterval(() => {
      if (repeatCount >= 5) {
        window.clearInterval(intervalId);
        return;
      }
      if (document.hidden) {
        repeatCount += 1;
        void sendUrgentLiveCheckInNotification(t.liveUrgentNotifTitle, body);
      }
    }, 12000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    isAdminUser,
    liveCheckIns,
    showToast,
    t.liveUrgentNotifTitle,
    t.liveUrgentNotifBodyPrefix,
  ]);

  // Live toast when another classmate sends you a study cheer today
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady) return;
    const myIncoming = studyCheers.filter(
      (c) => c.recipientUid === firebaseUser.uid
    );
    const currentKeys = new Set(myIncoming.map((c) => `${c.id}_${c.cheerType}`));
    if (seenCheerKeysRef.current === null) {
      seenCheerKeysRef.current = currentKeys;
      return;
    }
    const freshCheer = myIncoming.find(
      (c) => !seenCheerKeysRef.current!.has(`${c.id}_${c.cheerType}`)
    );
    seenCheerKeysRef.current = currentKeys;
    if (freshCheer) {
      showToast(`${freshCheer.senderName} ${t.cheerReceivedToastSuffix}`);
      if (soundEnabled) {
        playCompletionChime();
      }
    }
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    studyCheers,
    soundEnabled,
    showToast,
    t.cheerReceivedToastSuffix,
  ]);

  // Ensure weekly score docs exist & finalize previous week's winner without overwriting manual Firestore edits
  useEffect(() => {
    if (
      !isSignedIn ||
      !firebaseUser ||
      !cloudReady ||
      !cloudProfile ||
      !weeklyScoresLoaded
    ) {
      return;
    }
    const uid = firebaseUser.uid;
    const myDocExists = Boolean(
      myWeeklyScoreDoc && myWeeklyScoreDoc.weekId === currentWeekId
    );
    const nameNeedsUpdate = Boolean(
      myDocExists && myWeeklyScoreDoc?.displayName !== cloudProfile.displayName
    );
    const syncKey = `${uid}|${cloudProfile.displayName}|${currentWeekId}|${myDocExists}|${nameNeedsUpdate}|${previousWeekId}|${previousWeekMyMinutes}`;
    if (lastWeeklySyncKeyRef.current === syncKey) return;
    lastWeeklySyncKeyRef.current = syncKey;

    const tasks: Promise<void>[] = [];
    if ((!myDocExists && currentWeekMyMinutes > 0) || nameNeedsUpdate) {
      tasks.push(
        syncWeeklyScore({
          uid,
          displayName: cloudProfile.displayName,
          weekId: currentWeekId,
          minutes: currentWeekMyMinutes,
          mode: 'onlyIfMissing',
        }).catch(() => {})
      );
    }
    if (previousWeekMyMinutes > 0) {
      tasks.push(
        syncWeeklyScore({
          uid,
          displayName: cloudProfile.displayName,
          weekId: previousWeekId,
          minutes: previousWeekMyMinutes,
          mode: 'onlyIfMissing',
        }).catch(() => {})
      );
    }

    Promise.allSettled(tasks).then(() => {
      if (finalizedPrevWeekRef.current !== previousWeekId) {
        finalizedPrevWeekRef.current = previousWeekId;
        void finalizePreviousWeekWinnerIfNeeded(previousWeekId);
      }
    });
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    cloudProfile,
    weeklyScoresLoaded,
    myWeeklyScoreDoc,
    currentWeekId,
    currentWeekMyMinutes,
    previousWeekId,
    previousWeekMyMinutes,
  ]);

  // Auto-claim +10 Aster Stars for any completed week won by the signed-in user
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady || !cloudProfile) return;
    const uid = firebaseUser.uid;
    const unclaimed = weeklyWinners.find(
      (w) =>
        w.winnerUid === uid &&
        !w.claimed &&
        !claimingWinnerWeekRef.current.has(w.weekId)
    );
    if (!unclaimed) return;

    claimingWinnerWeekRef.current.add(unclaimed.weekId);
    claimWeeklyWinnerReward(uid, cloudProfile, unclaimed.weekId)
      .then((claimedNow) => {
        if (claimedNow) {
          showToast(t.weeklyWinnerRewardToast);
          if (soundEnabled) {
            playCompletionChime();
          }
        }
      })
      .catch(() => {
        claimingWinnerWeekRef.current.delete(unclaimed.weekId);
      });
  }, [
    isSignedIn,
    firebaseUser,
    cloudReady,
    cloudProfile,
    weeklyWinners,
    showToast,
    t.weeklyWinnerRewardToast,
    soundEnabled,
  ]);

  // Trigger Rank #1 Dashboard Celebration whenever learner climbs to #1 on multi-user board
  useEffect(() => {
    if (!isSignedIn || !firebaseUser || !cloudReady) return;
    if (leaderboard.length < 2) return;
    const uid = firebaseUser.uid;
    const first = leaderboard[0];
    const storageKey = `tahady_is_rank1_${uid}`;
    if (first && first.uid === uid && first.stars > 0) {
      let alreadyRankOne = false;
      try {
        alreadyRankOne = localStorage.getItem(storageKey) === 'true';
        if (!alreadyRankOne) {
          localStorage.setItem(storageKey, 'true');
        }
      } catch {
        // ignore storage restrictions
      }
      if (!alreadyRankOne) {
        setShowRankOneCelebration(true);
        if (soundEnabled) {
          playCompletionChime();
        }
        triggerAlertVibration();
      }
    } else {
      try {
        localStorage.setItem(storageKey, 'false');
      } catch {
        // ignore
      }
    }
  }, [isSignedIn, firebaseUser, cloudReady, leaderboard, soundEnabled]);

  const completeSessionRef = useRef<(fromTimer?: boolean) => void>(() => {});

  const handleCompleteSession = useCallback(
    async (fromTimer = false) => {
      const totalSec = Math.max(60, durationMinutes * 60);
      const elapsedSec = Math.max(0, totalSec - secondsLeft);
      if (!fromTimer) {
        if (elapsedSec < Math.floor(totalSec / 2)) {
          return;
        }
        if (completingRef.current) return;
        completingRef.current = true;
      }
      if (sessionInFlightRef.current) return;
      sessionInFlightRef.current = true;

      setIsRunning(false);
      setEndAtMs(null);
      const subject =
        activeSubjects.find((s) => s.id === selectedSubjectId) ||
        activeSubjects[0];
      if (!subject) {
        completingRef.current = false;
        sessionInFlightRef.current = false;
        return;
      }

      const elapsedMins = Math.max(1, Math.floor(elapsedSec / 60));
      const loggedMinutes = fromTimer ? durationMinutes : elapsedMins;

      if (soundEnabled) {
        playCompletionChime();
      }
      if (fromTimer) {
        triggerAlertVibration();
      }

      let earnedStarsForNotif = 0;
      let earnedXpForNotif = 0;

      if (isSignedIn && firebaseUser && cloudProfile) {
        try {
          const res = await logCloudStudySession({
            uid: firebaseUser.uid,
            profile: cloudProfile,
            subject,
            durationMinutes: loggedMinutes,
            mode: timerMode,
            goalNote,
            studyDate: todayStr,
            todayMinutesBefore: todayMinutes,
            weekMinutesBefore: currentWeekMyMinutes,
            activeChallenges: cloudChallenges,
            joinedCommunityParticipants,
            freezesRemaining: retention.freezesRemaining,
          });
          if (res.usedFreeze) {
            updateRetention((prev) => ({
              ...prev,
              freezesRemaining: Math.max(0, prev.freezesRemaining - 1),
              lastFreezeUsedDate: todayStr,
            }));
            showToast(
              lang === 'ar'
                ? 'درع تجميد الستريك حماك! الستريك بتاعك مفضل مستمر'
                : 'Streak Freeze shield saved your streak!'
            );
          }
          earnedStarsForNotif = res.starsEarned;
          earnedXpForNotif = calculateXpForStarsGain(
            cloudProfile.stars,
            res.starsEarned
          );
          const nextMins = res.nextTotalMinutes;
          const remaining = 60 - (nextMins % 60);
          const cloudDailyGoal = Math.max(1, Math.round(cloudProfile.dailyGoalMinutes || 120));
          const justFinishedDailyGoal =
            todayMinutes < cloudDailyGoal && todayMinutes + loggedMinutes >= cloudDailyGoal;
          const restSuffix = justFinishedDailyGoal
            ? lang === 'ar'
              ? ' — خلّصت التحدي اليومي، ومستريح نص ساعة!'
              : ' — Daily goal done, take a 30-minute rest!'
            : '';
          showToast(
            (res.starsEarned > 0
              ? `${t.sessionCompletedToast}: +${loggedMinutes} ${t.minsUnit} (+${res.starsEarned} ${t.starsUnit}${
                  earnedXpForNotif > 0 ? ` · +${earnedXpForNotif.toLocaleString()} XP` : ''
                })`
              : `${t.sessionCompletedToast}: +${loggedMinutes} ${t.minsUnit} (${remaining} ${t.minsToNextTenStars})`) +
              restSuffix
          );
          if (friendChallenges.length > 0) {
            void advanceFriendChallengesOnSession({
              uid: firebaseUser.uid,
              loggedMinutes,
              activeFriendChallenges: friendChallenges,
            }).then((wins) => {
              if (wins > 0) {
                showToast(
                  lang === 'ar'
                    ? `مبروك! كسبت ${wins} تحدي ضد أصدقائك 🏆`
                    : `Victory! You won ${wins} friend duel(s) 🏆`
                );
              }
            });
          }
        } catch (err) {
          console.error('Complete session error:', err);
          showCloudFailureToast(err);
          completingRef.current = false;
          sessionInFlightRef.current = false;
          return;
        }
      } else {
        const starsEarned = calculateHourlyStarsEarned(
          localState.profile.totalMinutes,
          loggedMinutes
        );
        earnedStarsForNotif = starsEarned;
        const usedGuestFreeze = shouldUseStreakFreeze(
          localState.profile.lastStudyDate,
          todayStr,
          retention.freezesRemaining
        );
        const newStreak = computeNextStreak(
          localState.profile.lastStudyDate,
          localState.profile.streakDays,
          todayStr,
          usedGuestFreeze
        );
        if (usedGuestFreeze) {
          updateRetention((prev) => ({
            ...prev,
            freezesRemaining: Math.max(0, prev.freezesRemaining - 1),
            lastFreezeUsedDate: todayStr,
          }));
        }
        let challengeBonus = 0;

        const nextChallenges = localState.challenges.map((chal) => {
          if (chal.status !== 'active') return chal;
          let nextVal = chal.currentValue;
          if (chal.metricType === 'minutes') nextVal += loggedMinutes;
          else if (chal.metricType === 'sessions') nextVal += 1;
          else if (chal.metricType === 'streak')
            nextVal = Math.max(nextVal, newStreak);

          const isDone = nextVal >= chal.targetValue;
          if (isDone) challengeBonus += chal.rewardStars;
          return {
            ...chal,
            currentValue: nextVal,
            status: isDone ? ('completed' as const) : ('active' as const),
          };
        });
        earnedXpForNotif = calculateXpForStarsGain(
          localState.profile.stars,
          starsEarned + challengeBonus
        );

        const newSession: StudySession = {
          id: generateSafeId('ses'),
          ownerId: 'guest_local',
          subjectId: subject.id,
          subjectName: subject.name,
          goalNote: goalNote.trim(),
          durationMinutes: loggedMinutes,
          mode: timerMode,
          starsEarned,
          studyDate: todayStr,
        };

        const nextMins = localState.profile.totalMinutes + loggedMinutes;
        const remaining = 60 - (nextMins % 60);

        setLocalState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            totalMinutes: prev.profile.totalMinutes + loggedMinutes,
            stars: prev.profile.stars + starsEarned + challengeBonus,
            streakDays: newStreak,
            lastStudyDate: todayStr,
          },
          subjects: prev.subjects.map((s) =>
            s.id === subject.id
              ? { ...s, completedMinutes: s.completedMinutes + loggedMinutes }
              : s
          ),
          sessions: [newSession, ...prev.sessions],
          challenges: nextChallenges,
        }));

        const guestDailyGoal = Math.max(
          1,
          Math.round(localState.profile.dailyGoalMinutes || 120)
        );
        const justFinishedDailyGoal =
          todayMinutes < guestDailyGoal && todayMinutes + loggedMinutes >= guestDailyGoal;
        const restSuffix = justFinishedDailyGoal
          ? lang === 'ar'
            ? ' — خلّصت التحدي اليومي، ومستريح نص ساعة!'
            : ' — Daily goal done, take a 30-minute rest!'
          : '';
        showToast(
          (starsEarned > 0
            ? `${t.sessionCompletedToast}: +${loggedMinutes} ${t.minsUnit} (+${starsEarned} ${t.starsUnit}${
                earnedXpForNotif > 0 ? ` · +${earnedXpForNotif.toLocaleString()} XP` : ''
              })`
            : `${t.sessionCompletedToast}: +${loggedMinutes} ${t.minsUnit} (${remaining} ${t.minsToNextTenStars})`) +
            restSuffix
        );
      }

      if (fromTimer) {
        const notifBody =
          earnedStarsForNotif > 0
            ? `${subject.name} · +${loggedMinutes} ${t.minsUnit} (+${earnedStarsForNotif} ${t.starsUnit}${
                earnedXpForNotif > 0 ? ` · +${earnedXpForNotif.toLocaleString()} XP` : ''
              })`
            : `${subject.name} · +${loggedMinutes} ${t.minsUnit}`;
        void sendSessionCompleteNotification(t.timerDoneNotifTitle, notifBody);
      }
      if (earnedXpForNotif > 0 || earnedStarsForNotif > 0) {
        triggerXpBurst(earnedXpForNotif, earnedStarsForNotif);
      }
      if (earnedXpForNotif > 0) {
        dispatchAsterXpEvent(earnedXpForNotif, 'study-session');
        window.Aster?.onStudyXP(earnedXpForNotif, 'study');
      }
      if (timerMode !== 'manual') {
        setLastCompletedSummary({
          subjectName: subject.name,
          minutes: loggedMinutes,
          starsEarned: earnedStarsForNotif,
          xpEarned: earnedXpForNotif,
        });
      }

      completingRef.current = false;
      sessionInFlightRef.current = false;
      halfwayNotifiedRef.current = false;
      setGoalNote('');
      if (fromTimer && timerMode !== 'manual' && autoBreakEnabled) {
        setTimerMode('manual');
        setDurationMinutes(5);
        setSecondsLeft(5 * 60);
        setEndAtMs(Date.now() + 5 * 60 * 1000);
        setIsRunning(true);
      } else {
        setSecondsLeft(durationMinutes * 60);
      }
    },
    [
      activeSubjects,
      selectedSubjectId,
      durationMinutes,
      secondsLeft,
      soundEnabled,
      autoBreakEnabled,
      isSignedIn,
      firebaseUser,
      cloudProfile,
      timerMode,
      goalNote,
      todayStr,
      todayMinutes,
      currentWeekMyMinutes,
      cloudChallenges,
      joinedCommunityParticipants,
      friendChallenges,
      retention.freezesRemaining,
      updateRetention,
      lang,
      t,
      localState.profile,
      localState.challenges,
      showToast,
      showCloudFailureToast,
      triggerXpBurst,
    ]
  );

  useEffect(() => {
    completeSessionRef.current = handleCompleteSession;
  }, [handleCompleteSession]);

  // Register Service Worker once for reliable background notifications
  useEffect(() => {
    void registerAlertServiceWorker();
  }, []);

  // Persist timer across reloads, app switches, and screen locks
  useEffect(() => {
    try {
      const payload: PersistedTimerState = {
        isRunning,
        endAtMs,
        pausedRemainingSeconds: secondsLeft,
        durationMinutes,
        mode: timerMode,
        subjectId: selectedSubjectId,
        goalNote,
      };
      localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    isRunning,
    endAtMs,
    secondsLeft,
    durationMinutes,
    timerMode,
    selectedSubjectId,
    goalNote,
  ]);

  // Show remaining time in browser tab title while running; keep branded Aster SEO title when idle
  useEffect(() => {
    const idleTitle =
      lang === 'ar'
        ? 'Aster — تحدي المذاكرة أستر | Tahady Elmzakra Aster'
        : 'Aster — Tahady Elmzakra Aster | تحدي المذاكرة أستر';
    if (isRunning) {
      const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
      const ss = String(secondsLeft % 60).padStart(2, '0');
      document.title = `${mm}:${ss} · ${t.brandTitle}`;
    } else {
      document.title = idleTitle;
    }
  }, [isRunning, secondsLeft, t.brandTitle, lang]);

  // Keep canonical and OpenGraph URL synced to the active public origin
  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    let ogUrl = document.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.content = canonicalUrl;
  }, []);

  // Live motivation when getting close to or crossing a 60-minute milestone
  useEffect(() => {
    const baseBucket = Math.floor(activeProfile.totalMinutes / 60);
    if (!isRunning) {
      crossedHourNotifiedBucketRef.current = baseBucket;
      return;
    }

    if (crossedHourNotifiedBucketRef.current < 0) {
      crossedHourNotifiedBucketRef.current = baseBucket;
    }

    const totalSec = Math.max(60, durationMinutes * 60);
    const elapsedSec = Math.max(0, totalSec - secondsLeft);

    if (
      elapsedSec >= Math.floor(totalSec / 2) &&
      secondsLeft > 0 &&
      !halfwayNotifiedRef.current
    ) {
      halfwayNotifiedRef.current = true;
      const minsLeftSession = Math.max(1, Math.ceil(secondsLeft / 60));
      const halfwayMsg = `${t.halfwayMotivationPrefix} ${minsLeftSession} ${t.halfwayMotivationSuffix}`;
      showToast(halfwayMsg);
      if (document.hidden) {
        void sendMotivationNotification(t.halfwayNotifTitle, halfwayMsg);
      }
    }

    const elapsedWholeMinutes = Math.floor(elapsedSec / 60);
    const liveTotal = activeProfile.totalMinutes + elapsedWholeMinutes;
    const bucket = Math.floor(liveTotal / 60);
    const minsInHour = liveTotal % 60;
    const minsLeft = 60 - minsInHour;

    if (
      minsInHour >= 45 &&
      minsLeft >= 1 &&
      nearHourNotifiedBucketRef.current !== bucket
    ) {
      nearHourNotifiedBucketRef.current = bucket;
      const msg = `${t.nearSixtyBannerPrefix} ${minsLeft} ${t.nearSixtyBannerSuffix}`;
      showToast(msg);
      if (document.hidden) {
        void sendMotivationNotification(t.nearSixtyNotifTitle, msg);
      }
    }

    if (bucket > crossedHourNotifiedBucketRef.current) {
      crossedHourNotifiedBucketRef.current = bucket;
      showToast(t.crossedSixtyMinsToast);
      if (document.hidden) {
        void sendMotivationNotification(
          t.nearSixtyNotifTitle,
          t.crossedSixtyMinsToast
        );
      }
    }
  }, [
    isRunning,
    secondsLeft,
    durationMinutes,
    activeProfile.totalMinutes,
    showToast,
    t,
  ]);

  // Clock-accurate background countdown (Web Worker + Interval + Visibility/Focus catch-up)
  useEffect(() => {
    if (!isRunning || endAtMs === null) return;

    const syncFromClock = () => {
      const remaining = Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0 && !completingRef.current) {
        if (
          !authReady ||
          (isSignedIn && (!cloudReady || !cloudProfile)) ||
          activeSubjects.length === 0
        ) {
          return;
        }
        completingRef.current = true;
        window.setTimeout(() => completeSessionRef.current(true), 0);
      }
    };

    syncFromClock();
    const intervalId = window.setInterval(syncFromClock, 500);

    let worker: Worker | null = null;
    let workerUrl: string | null = null;
    try {
      const blob = new Blob(
        ['setInterval(function(){ postMessage(1); }, 1000);'],
        { type: 'application/javascript' }
      );
      workerUrl = URL.createObjectURL(blob);
      worker = new Worker(workerUrl);
      worker.onmessage = syncFromClock;
    } catch {
      worker = null;
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== 'hidden') {
        syncFromClock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', syncFromClock);
    window.addEventListener('pageshow', syncFromClock);

    return () => {
      window.clearInterval(intervalId);
      if (worker) worker.terminate();
      if (workerUrl) URL.revokeObjectURL(workerUrl);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', syncFromClock);
      window.removeEventListener('pageshow', syncFromClock);
    };
  }, [
    isRunning,
    endAtMs,
    authReady,
    isSignedIn,
    cloudReady,
    cloudProfile,
    activeSubjects.length,
  ]);

  const handleEnableAlerts = async () => {
    unlockAudio();
    const status = await requestAlertPermission();
    setAlertPermission(status);
    if (status === 'granted') {
      showToast(t.alertsEnabledToast);
    } else if (status === 'denied') {
      showToast(t.alertsBlockedToast);
    }
  };

  // Smart Evening Reminder: at most ONE gentle notification per day when user hasn't hit today's mission
  useEffect(() => {
    if (!retention.reminderEnabled) return;
    const checkReminder = () => {
      const now = new Date();
      const nowDate = getLocalDateString(now);
      if (retention.lastReminderSentDate === nowDate) return;
      const dailyGoalMinutes = Math.max(1, Math.round(activeProfile.dailyGoalMinutes || 120));
      if (todayMinutes >= dailyGoalMinutes) return;

      const [hh, mm] = retention.reminderTime.split(':').map((n) => parseInt(n, 10));
      if (Number.isNaN(hh) || Number.isNaN(mm)) return;
      const currentMins = now.getHours() * 60 + now.getMinutes();
      const targetMins = hh * 60 + mm;
      if (currentMins < targetMins) return;

      updateRetention((prev) => ({ ...prev, lastReminderSentDate: nowDate }));
      const title =
        lang === 'ar'
          ? 'تذكير المذاكرة المسائي'
          : 'Evening Study Reminder';
      const body =
        lang === 'ar'
          ? activeProfile.streakDays > 0
            ? `ستريكك ${activeProfile.streakDays} يوم! لسه باقي شوية وتخلّص هدفك اليومي.`
            : `ابدأ جلسة النهاردة وخلّص هدفك اليومي عشان تاخد مكافأة مهمة اليوم!`
          : activeProfile.streakDays > 0
            ? `Your ${activeProfile.streakDays}-day streak is waiting! Finish your daily goal today.`
            : `Start studying today and finish your daily goal to unlock the daily mission bonus!`;
      showToast(body);
      void sendMotivationNotification(title, body);
    };

    checkReminder();
    const timer = window.setInterval(checkReminder, 30_000);
    return () => window.clearInterval(timer);
  }, [
    retention.reminderEnabled,
    retention.reminderTime,
    retention.lastReminderSentDate,
    todayMinutes,
    activeProfile.dailyGoalMinutes,
    activeProfile.streakDays,
    lang,
    showToast,
    updateRetention,
  ]);

  const handleClaimDailyMission = async (rewardStars: number) => {
    if (missionClaimInFlightRef.current) return;
    if (retention.claimedMissionDates.includes(todayStr)) return;
    const dailyGoalMinutes = Math.max(1, Math.round(activeProfile.dailyGoalMinutes || 120));
    if (todayMinutes < dailyGoalMinutes) return;
    const mission = getDailyMissionForDate(todayStr, dailyGoalMinutes);
    const safeRewardStars = mission.rewardStars || rewardStars;

    missionClaimInFlightRef.current = true;
    try {
      if (isSignedIn && firebaseUser && cloudProfile) {
        try {
          await claimDailyMissionCloudBonus(firebaseUser.uid, cloudProfile, safeRewardStars);
        } catch (err) {
          console.error('Claim daily mission failed:', err);
          showCloudFailureToast(err);
          return;
        }
      } else {
        setLocalState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            stars: prev.profile.stars + safeRewardStars,
          },
        }));
      }

      updateRetention((prev) => ({
        ...prev,
        claimedMissionDates: prev.claimedMissionDates.includes(todayStr)
          ? prev.claimedMissionDates
          : [...prev.claimedMissionDates.slice(-29), todayStr],
      }));
    } finally {
      missionClaimInFlightRef.current = false;
    }
    const missionXpEarned = calculateXpForStarsGain(
      activeProfile.stars,
      safeRewardStars
    );
    if (soundEnabled) playCompletionChime();
    triggerXpBurst(missionXpEarned, safeRewardStars);
    if (missionXpEarned > 0) {
      dispatchAsterXpEvent(missionXpEarned, 'study-session');
      window.Aster?.onStudyXP(missionXpEarned, 'daily-mission');
    }
    showToast(
      lang === 'ar'
        ? `مبروك! خلّصت التحدي اليومي واستلمت +${safeRewardStars} نجمة${
            missionXpEarned > 0 ? ` (+${missionXpEarned} XP)` : ''
          } — ومستريح نص ساعة!`
        : `Daily challenge done! Earned +${safeRewardStars} stars${
            missionXpEarned > 0 ? ` (+${missionXpEarned} XP)` : ''
          } — take a 30-minute rest!`
    );
  };

  const handleAcquireFreeze = () => {
    if (retention.freezesRemaining >= MAX_STREAK_FREEZES) return;
    if (isSignedIn) {
      if (
        retention.lastFreezeEarnedWeek === currentWeekId ||
        todayMinutes < FREEZE_UNLOCK_DAILY_MINUTES
      ) {
        return;
      }
      updateRetention((prev) => ({
        ...prev,
        freezesRemaining: Math.min(MAX_STREAK_FREEZES, prev.freezesRemaining + 1),
        lastFreezeEarnedWeek: currentWeekId,
      }));
      if (soundEnabled) playCompletionChime();
      showToast(
        lang === 'ar'
          ? 'تم شحن درع تجميد الستريك بنجاح'
          : 'Streak Freeze shield charged!'
      );
      return;
    }

    if (localState.profile.stars < FREEZE_GUEST_STAR_COST) return;
    setLocalState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        stars: Math.max(0, prev.profile.stars - FREEZE_GUEST_STAR_COST),
      },
    }));
    updateRetention((prev) => ({
      ...prev,
      freezesRemaining: Math.min(MAX_STREAK_FREEZES, prev.freezesRemaining + 1),
    }));
    if (soundEnabled) playCompletionChime();
    showToast(
      lang === 'ar'
        ? `اشتريت درع تجميد الستريك بـ ${FREEZE_GUEST_STAR_COST} نجمة`
        : `Streak Freeze shield unlocked for ${FREEZE_GUEST_STAR_COST} stars`
    );
  };

  const handleToggleReminder = async () => {
    if (!retention.reminderEnabled) {
      if (alertPermission === 'default') {
        const status = await requestAlertPermission();
        setAlertPermission(status);
        if (status === 'denied') {
          showToast(t.alertsBlockedToast);
        }
      }
      updateRetention((prev) => ({ ...prev, reminderEnabled: true }));
      showToast(
        lang === 'ar'
          ? `تم تفعيل التذكير المسائي الساعة ${retention.reminderTime}`
          : `Evening reminder enabled for ${retention.reminderTime}`
      );
    } else {
      updateRetention((prev) => ({ ...prev, reminderEnabled: false }));
      showToast(
        lang === 'ar' ? 'تم إيقاف التذكير المسائي' : 'Evening reminder paused'
      );
    }
  };

  const handleChangeReminderTime = (time: string) => {
    if (!/^\d{2}:\d{2}$/.test(time)) return;
    updateRetention((prev) => ({
      ...prev,
      reminderTime: time,
      lastReminderSentDate: '',
    }));
  };

  const handleTestReminder = async () => {
    unlockAudio();
    if (alertPermission === 'default') {
      const status = await requestAlertPermission();
      setAlertPermission(status);
    }
    const title =
      lang === 'ar' ? 'تجربة التذكير المسائي' : 'Evening Reminder Test';
    const body =
      lang === 'ar'
        ? activeProfile.streakDays > 0
          ? `ستريكك ${activeProfile.streakDays} يوم — كمّل مهمة النهاردة!`
          : 'التذكير المسائي شغال وجاهز يحافظ على التزامك!'
        : activeProfile.streakDays > 0
          ? `Your ${activeProfile.streakDays}-day streak is ready — keep going!`
          : 'Your smart evening reminder is active and ready!';
    showToast(body);
    void sendMotivationNotification(title, body);
  };

  const handleToggleRun = () => {
    unlockAudio();
    if (isRunning) {
      const remaining =
        endAtMs !== null
          ? Math.max(1, Math.ceil((endAtMs - Date.now()) / 1000))
          : secondsLeft;
      setIsRunning(false);
      setEndAtMs(null);
      setSecondsLeft(remaining);
      return;
    }

    if (alertPermission === 'default') {
      void requestAlertPermission().then((status) => {
        setAlertPermission(status);
      });
    }

    completingRef.current = false;
    const targetSeconds = Math.max(1, secondsLeft);
    setEndAtMs(Date.now() + targetSeconds * 1000);
    setIsRunning(true);
  };

  const getAuthErrorMessage = useCallback(
    (error: unknown) => {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code || '')
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return t.signInCancelledHint;
      }
      if (code === 'auth/network-request-failed') {
        return t.networkErrorHint;
      }
      if (code === 'auth/unauthorized-domain') {
        return t.unauthorizedDomainHint;
      }
      if (
        typeof navigator !== 'undefined' &&
        /FBAN|FBAV|Instagram|WhatsApp|Snapchat|Line|MicroMessenger|;\s*wv\)/i.test(
          navigator.userAgent || ''
        )
      ) {
        return t.inAppBrowserNotice;
      }
      return t.popupBlockedHint;
    },
    [
      t.inAppBrowserNotice,
      t.networkErrorHint,
      t.popupBlockedHint,
      t.signInCancelledHint,
      t.unauthorizedDomainHint,
    ]
  );

  const handleConnectWithName = async (chosenName: string) => {
    const clean = chosenName.trim().slice(0, 80);
    if (!clean) return;
    setAuthError(null);
    pendingCloudNameRef.current = clean;
    setLocalState((prev) => ({
      ...prev,
      profile: { ...prev.profile, displayName: clean },
    }));
    setIsConnecting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign-In error:', error);
      setAuthError(getAuthErrorMessage(error));
    } finally {
      setIsConnecting(false);
    }
  };

  const handlePreviewOffline = (chosenName: string) => {
    const clean = chosenName.trim().slice(0, 80) || 'Aster Scholar';
    setAuthError(null);
    setLocalState((prev) => ({
      ...prev,
      profile: { ...prev.profile, displayName: clean },
    }));
    setOfflinePreview(true);
  };

  const handleSignIn = async () => {
    pendingCloudNameRef.current = localState.profile.displayName;
    setAuthError(null);
    setIsConnecting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error('Google Sign-In error:', error);
      showToast(getAuthErrorMessage(error));
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSignOut = async () => {
    setOfflinePreview(false);
    setCloudError(null);
    await signOut(auth);
  };

  const handleSaveEditedName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, 80);
    if (!cleaned) return;
    if (isSignedIn && firebaseUser && cloudProfile) {
      try {
        await updateCloudDisplayName(firebaseUser.uid, {
          ...cloudProfile,
          displayName: cleaned,
        });
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
        return;
      }
    } else {
      setLocalState((prev) => ({
        ...prev,
        profile: { ...prev.profile, displayName: cleaned },
      }));
    }
    setEditingName(false);
    showToast(t.nameUpdatedToast);
  };

  const handleToggleLang = () => {
    const next: Lang = lang === 'en' ? 'ar' : 'en';
    hasExplicitLocalLangRef.current = true;
    setLang(next);
    if (isSignedIn && firebaseUser) {
      updateCloudProfilePreferences(firebaseUser.uid, {
        preferredLang: next,
      }).catch(() => {});
    } else {
      setLocalState((prev) => ({
        ...prev,
        profile: { ...prev.profile, preferredLang: next },
      }));
    }
  };

  const handleUpdateDailyGoal = async (minutes: number) => {
    if (isSignedIn && firebaseUser) {
      try {
        await updateCloudProfilePreferences(firebaseUser.uid, {
          dailyGoalMinutes: minutes,
        });
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
        return;
      }
    } else {
      setLocalState((prev) => ({
        ...prev,
        profile: { ...prev.profile, dailyGoalMinutes: minutes },
      }));
    }
    showToast(`${t.dailyGoalUpdated}: ${minutes} ${t.minsUnit}`);
  };

  const handleCreateSubject = async (input: {
    name: string;
    category: string;
    color: SubjectColor;
    targetMinutesPerWeek: number;
    topicsTotal: number;
  }) => {
    if (isSignedIn && firebaseUser) {
      try {
        if (!cloudReady) {
          await ensureCloudUserAndDefaults(
            firebaseUser.uid,
            firebaseUser.displayName || 'Aster Scholar',
            langRef.current
          );
          setCloudReady(true);
        }
        await createCloudSubject(firebaseUser.uid, input);
      } catch (err) {
        console.error('Create subject error:', err);
        showCloudFailureToast(err);
        throw err;
      }
    } else {
      const sub: Subject = {
        id: generateSafeId('sub'),
        ownerId: 'guest_local',
        name: input.name,
        category: input.category,
        color: input.color,
        targetMinutesPerWeek: input.targetMinutesPerWeek,
        completedMinutes: 0,
        topicsDone: 0,
        topicsTotal: input.topicsTotal,
      };
      setLocalState((prev) => ({
        ...prev,
        subjects: [...prev.subjects, sub],
      }));
    }
  };

  const handleUpdateTopics = async (
    subjectId: string,
    nextDone: number,
    total: number
  ) => {
    if (isSignedIn && firebaseUser) {
      try {
        await updateCloudSubjectProgress(
          firebaseUser.uid,
          subjectId,
          nextDone,
          total
        );
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
    } else {
      setLocalState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === subjectId ? { ...s, topicsDone: nextDone } : s
        ),
      }));
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (isSignedIn && firebaseUser) {
      try {
        await deleteCloudSubject(firebaseUser.uid, subjectId);
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
    } else {
      setLocalState((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== subjectId),
      }));
    }
  };

  const handleCreateChallenge = async (input: {
    title: string;
    metricType: ChallengeMetric;
    targetValue: number;
    dueDate: string;
  }) => {
    if (isSignedIn && firebaseUser) {
      try {
        await createCloudChallenge(firebaseUser.uid, input);
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
    } else {
      const chal: Challenge = {
        id: generateSafeId('chal'),
        ownerId: 'guest_local',
        title: input.title,
        metricType: input.metricType,
        targetValue: input.targetValue,
        currentValue: 0,
        rewardStars: PERSONAL_CHALLENGE_REWARD_STARS,
        status: 'active',
        dueDate: input.dueDate,
      };
      setLocalState((prev) => ({
        ...prev,
        challenges: [chal, ...prev.challenges],
      }));
    }
  };

  const handleDeleteChallenge = async (challengeId: string) => {
    if (isSignedIn && firebaseUser) {
      try {
        await deleteCloudChallenge(firebaseUser.uid, challengeId);
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
    } else {
      setLocalState((prev) => ({
        ...prev,
        challenges: prev.challenges.filter((c) => c.id !== challengeId),
      }));
    }
  };

  const handleCreateCommunityChallenge = async (input: {
    title: string;
    metricType: 'minutes' | 'sessions';
    targetValue: number;
    dueDate: string;
  }) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    try {
      await createCommunityChallenge(
        firebaseUser.uid,
        cloudProfile.displayName,
        input
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleJoinCommunityChallenge = async (challengeId: string) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    try {
      await joinCommunityChallenge(
        challengeId,
        firebaseUser.uid,
        cloudProfile.displayName
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleDeleteCommunityChallenge = async (challengeId: string) => {
    if (!isSignedIn || !firebaseUser) return;
    try {
      await deleteCommunityChallenge(challengeId);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (isSignedIn && firebaseUser) {
      try {
        await deleteCloudSession(firebaseUser.uid, sessionId);
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
    } else {
      setLocalState((prev) => ({
        ...prev,
        sessions: prev.sessions.filter((s) => s.id !== sessionId),
      }));
    }
  };

  const handleRefreshLeaderboard = async () => {
    if (isSignedIn && cloudProfile) {
      try {
        await syncCloudLeaderboard(cloudProfile);
        const list = await fetchLeaderboard();
        setLeaderboard(list);
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
    }
  };

  const handleSendAdminMessage = async (
    recipient: { uid: string; displayName: string },
    message: string
  ) => {
    if (!isAdminUser || !firebaseUser || !cloudProfile) {
      return;
    }
    setSendingAdminMsg(true);
    try {
      await sendAdminMessage({
        senderUid: firebaseUser.uid,
        senderName: cloudProfile.displayName,
        recipientUid: recipient.uid,
        recipientName: recipient.displayName,
        message,
      });
      showToast(`${t.adminSentToast} ${recipient.displayName}`);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    } finally {
      setSendingAdminMsg(false);
    }
  };

  const handleMarkAdminMessageRead = async (messageId: string) => {
    if (!isSignedIn) return;
    try {
      await markAdminMessageRead(messageId);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleDeleteAdminMessage = async (messageId: string) => {
    if (!isAdminUser) return;
    try {
      await deleteAdminMessage(messageId);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleSendCheer = async (
    recipientUid: string,
    recipientName: string,
    cheerType: CheerType
  ) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    try {
      await sendStudyCheer({
        senderUid: firebaseUser.uid,
        senderName: cloudProfile.displayName,
        recipientUid,
        cheerType,
        cheerDate: todayStr,
      });
      showToast(`${t.cheerSentToast} ${recipientName}`);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  // --- Aster Pro Community Hub Handlers ---
  const handleCreateGroupRoom = async (input: {
    title: string;
    subjectTag: string;
    targetMinutes: number;
  }) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    try {
      const roomId = await createGroupStudyRoom({
        creatorId: firebaseUser.uid,
        creatorName: cloudProfile.displayName,
        title: input.title,
        subjectTag: input.subjectTag,
        targetMinutes: input.targetMinutes,
        todayMinutes,
        isFocusing: isRunning,
      });
      setActiveGroupRoomId(roomId);
      showToast(
        lang === 'ar'
          ? 'تم إنشاء غرفة المذاكرة الجماعية بنجاح!'
          : 'Group study room created!'
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleJoinGroupRoom = async (roomId: string) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    try {
      await joinGroupStudyRoom({
        roomId,
        uid: firebaseUser.uid,
        displayName: cloudProfile.displayName,
        isFocusing: isRunning,
        todayMinutes,
      });
      setActiveGroupRoomId(roomId);
      showToast(
        lang === 'ar'
          ? 'انضممت إلى غرفة المذاكرة!'
          : 'Joined the study room!'
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleLeaveGroupRoom = async (roomId: string) => {
    if (!isSignedIn || !firebaseUser) return;
    try {
      await leaveGroupStudyRoom(roomId, firebaseUser.uid);
      if (activeGroupRoomId === roomId) {
        lastGroupRoomPresenceKeyRef.current = '';
      }
      showToast(
        lang === 'ar' ? 'غادرت غرفة المذاكرة.' : 'Left the study room.'
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleArchiveGroupRoom = async (roomId: string) => {
    if (!isSignedIn) return;
    try {
      await archiveGroupStudyRoom(roomId);
      if (activeGroupRoomId === roomId) {
        setActiveGroupRoomId('');
      }
      showToast(
        lang === 'ar' ? 'تم إغلاق الغرفة.' : 'Study room closed.'
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleSendGroupRoomMessage = async (roomId: string, text: string) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    if (!isAdminUser) {
      showToast(
        lang === 'ar'
          ? 'الإرسال في الشات متاح لحمزة (الأدمن) فقط.'
          : 'Only Hamza (Admin) can send chat messages.'
      );
      return;
    }
    try {
      await sendGroupRoomMessage({
        roomId,
        senderUid: firebaseUser.uid,
        senderName: cloudProfile.displayName,
        text,
      });
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleSendDirectMessage = async (
    recipientUid: string,
    recipientName: string,
    message: string
  ) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    if (!isAdminUser) {
      showToast(
        lang === 'ar'
          ? 'الإرسال في الشات متاح لحمزة (الأدمن) فقط.'
          : 'Only Hamza (Admin) can send chat messages.'
      );
      return;
    }
    try {
      await sendDirectMessage({
        senderUid: firebaseUser.uid,
        senderName: cloudProfile.displayName,
        recipientUid,
        recipientName,
        message,
      });
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleMarkDirectMessageRead = async (messageId: string) => {
    if (!isSignedIn) return;
    try {
      await markDirectMessageRead(messageId);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleCreateFriendChallenge = async (input: {
    opponentUid: string;
    opponentName: string;
    title: string;
    metricType: 'minutes' | 'sessions';
    targetValue: number;
    dueDate: string;
  }) => {
    if (!isSignedIn || !firebaseUser || !cloudProfile) return;
    try {
      await createFriendChallenge({
        challengerUid: firebaseUser.uid,
        challengerName: cloudProfile.displayName,
        ...input,
      });
      showToast(
        lang === 'ar'
          ? `تم إرسال التحدي إلى ${input.opponentName}!`
          : `Duel sent to ${input.opponentName}!`
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleRespondFriendChallenge = async (
    challengeId: string,
    decision: 'active' | 'declined'
  ) => {
    if (!isSignedIn) return;
    try {
      await respondFriendChallenge(challengeId, decision);
      showToast(
        decision === 'active'
          ? lang === 'ar'
            ? 'تم قبول التحدي — بالتوفيق!'
            : 'Duel accepted — good luck!'
          : lang === 'ar'
            ? 'تم رفض التحدي.'
            : 'Duel declined.'
      );
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleDeleteFriendChallenge = async (challengeId: string) => {
    if (!isSignedIn) return;
    try {
      await deleteFriendChallenge(challengeId);
    } catch (err) {
      console.error(err);
      showCloudFailureToast(err);
    }
  };

  const handleOpenNotification = (item: AppNotificationItem) => {
    if (item.kind === 'admin') {
      const msgId = item.id.replace(/^admin_/, '');
      void handleMarkAdminMessageRead(msgId);
      setActiveTab('history');
      return;
    }
    if (item.kind === 'dm') {
      const msgId = item.id.replace(/^dm_/, '');
      void handleMarkDirectMessageRead(msgId);
      setCommunitySubTab('messages');
      if (item.peerUid) {
        setSelectedDmPeerUid(item.peerUid);
      }
      setActiveTab('history');
      window.setTimeout(() => {
        document
          .getElementById('aster-community-hub')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    if (item.kind === 'friend_challenge') {
      setCommunitySubTab('friends');
      setActiveTab('history');
      window.setTimeout(() => {
        document
          .getElementById('aster-community-hub')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
      return;
    }
    setActiveTab('history');
  };

  const handleStartFiveMinBreak = () => {
    unlockAudio();
    completingRef.current = false;
    halfwayNotifiedRef.current = false;
    setLastCompletedSummary(null);
    setTimerMode('manual');
    setDurationMinutes(5);
    setSecondsLeft(5 * 60);
    setEndAtMs(Date.now() + 5 * 60 * 1000);
    setIsRunning(true);
  };

  const handleResetProgress = async () => {
    if (isSignedIn && firebaseUser && cloudProfile) {
      try {
        await resetCloudProgress({
          uid: firebaseUser.uid,
          profile: cloudProfile,
          subjects: cloudSubjects,
          sessions: cloudSessions,
          challenges: cloudChallenges,
          todayMinutesBefore: todayMinutes,
          weekMinutesBefore: currentWeekMyMinutes,
        });
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
        return;
      }
    } else {
      if (
        localState.profile.stars > 0 ||
        localState.profile.totalMinutes > 0 ||
        localState.profile.streakDays > 0
      ) {
        saveLocalProgressBackup(localState);
        setLocalBackup(localState);
      }
      setLocalState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          totalMinutes: 0,
          stars: 0,
          streakDays: 0,
          lastStudyDate: '',
        },
        subjects: prev.subjects.map((s) => ({
          ...s,
          completedMinutes: 0,
        })),
        sessions: [],
        challenges: prev.challenges.map((c) =>
          c.status === 'completed' ? c : { ...c, currentValue: 0 }
        ),
      }));
    }
    showToast(t.progressResetToast);
  };

  const handleRestoreProgress = async () => {
    if (isSignedIn && firebaseUser && cloudProfile) {
      try {
        const restored = await restoreCloudProgress({
          uid: firebaseUser.uid,
          profile: cloudProfile,
          subjects: cloudSubjects,
          challenges: cloudChallenges,
          todayMinutesNow: todayMinutes,
        });
        showToast(
          `${t.restoreProgressToast} (+${restored.stars} ${t.starsUnit})`
        );
      } catch (err) {
        console.error(err);
        showCloudFailureToast(err);
      }
      return;
    }

    if (!localBackup) return;
    setLocalState((prev) => {
      const subBonusMap = new Map(
        localBackup.subjects.map((s) => [s.id, s.completedMinutes])
      );
      const chalValMap = new Map(
        localBackup.challenges.map((c) => [c.id, c.currentValue])
      );
      const existingSesIds = new Set(prev.sessions.map((s) => s.id));
      const mergedSessions = [
        ...prev.sessions,
        ...localBackup.sessions.filter((s) => !existingSesIds.has(s.id)),
      ];
      return {
        ...prev,
        profile: {
          ...prev.profile,
          totalMinutes:
            prev.profile.totalMinutes + localBackup.profile.totalMinutes,
          stars: prev.profile.stars + localBackup.profile.stars,
          streakDays: prev.profile.streakDays + localBackup.profile.streakDays,
          lastStudyDate:
            !prev.profile.lastStudyDate ||
            localBackup.profile.lastStudyDate > prev.profile.lastStudyDate
              ? localBackup.profile.lastStudyDate
              : prev.profile.lastStudyDate,
        },
        subjects: prev.subjects.map((s) => ({
          ...s,
          completedMinutes: s.completedMinutes + (subBonusMap.get(s.id) || 0),
        })),
        sessions: mergedSessions,
        challenges: prev.challenges.map((c) =>
          c.status === 'completed'
            ? c
            : {
                ...c,
                currentValue: Math.max(
                  c.currentValue,
                  chalValMap.get(c.id) || 0
                ),
              }
        ),
      };
    });
    clearLocalProgressBackup();
    setLocalBackup(null);
    showToast(
      `${t.restoreProgressToast} (+${localBackup.profile.stars} ${t.starsUnit})`
    );
  };

  const activeBackupSummary: ProgressBackupSummary | null = isSignedIn
    ? cloudBackup
    : toBackupSummary(localBackup);

  // Hold cleanly while Firebase Auth initializes to avoid onboarding flash
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900 dark:bg-[#0B101B] dark:text-slate-100">
        <div className="w-7 h-7 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  // Name-first cloud onboarding screen when not signed in and not in offline preview
  if (!isSignedIn && !offlinePreview) {
    return (
      <CloudOnboardingGate
        t={t}
        lang={lang}
        theme={theme}
        initialName={
          localState.profile.displayName === 'Aster Scholar' ||
          localState.profile.displayName === 'طالب أستر'
            ? ''
            : localState.profile.displayName
        }
        isConnecting={isConnecting}
        errorMessage={authError}
        onToggleLang={handleToggleLang}
        onToggleTheme={() =>
          setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
        }
        onConnectWithName={handleConnectWithName}
        onPreviewOffline={handlePreviewOffline}
      />
    );
  }

  const unreadNotificationCount = notifications.filter((n) => n.unread).length;

  const handleOpenCommunitySection = (subTab: CommunitySubTab) => {
    setCommunitySubTab(subTab);
    setActiveTab('history');
    window.setTimeout(() => {
      document
        .getElementById('aster-community-hub')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const handleJumpToAchievements = () => {
    setActiveTab('arena');
    window.setTimeout(() => {
      document
        .getElementById('aster-achievements')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  return (
    <div className="relative min-h-screen flex bg-slate-50 text-slate-900 dark:bg-transparent dark:text-slate-100">
      <div aria-hidden="true" className="aster-universe-bg">
        <div className="aster-universe-stars" />
        <div className="aster-universe-orb w-80 h-80 -top-20 -start-16 bg-[var(--aster-accent-1)]" />
        <div className="aster-universe-orb w-96 h-96 bottom-0 -end-20 bg-[var(--aster-accent-3)]" />
      </div>

      <div className="relative z-10 flex min-h-screen w-full min-w-0">
      <AppSidebar
        t={t}
        lang={lang}
        activeTab={activeTab}
        communitySubTab={communitySubTab}
        profile={activeProfile}
        unreadCount={unreadNotificationCount}
        avatarEmoji={studioPrefs.avatarEmoji}
        onSelectTab={setActiveTab}
        onOpenCommunitySection={handleOpenCommunitySection}
        onJumpToAchievements={handleJumpToAchievements}
        onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          t={t}
          lang={lang}
          theme={theme}
          onToggleTheme={() =>
            setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
          }
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenIntelHub={() => setIntelHubOpen(true)}
          onOpenPrayerModal={() => setPrayerModalOpen(true)}
          onPrayerAlert={showToast}
          userUid={firebaseUser?.uid ?? null}
          isSignedIn={isSignedIn}
          userDisplayName={activeProfile.displayName}
          avatarEmoji={studioPrefs.avatarEmoji}
          onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
          notifications={notifications}
          onOpenNotification={handleOpenNotification}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
        />

      {/* Workspace Utility Strip below TopBar (Scholar Name, Connected Peers, Download, Language, Theme) */}
      <div className="border-b border-slate-200 dark:border-white/5 bg-white/60 dark:bg-[#0c1224]/65 dark:backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span>{isSignedIn ? t.signedInBanner : t.guestBanner}</span>
            <span aria-hidden="true">·</span>

            {!editingName ? (
              <div className="inline-flex items-center gap-1.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeProfile.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setNameDraft(activeProfile.displayName);
                    setEditingName(true);
                  }}
                  aria-label={t.editNameBtn}
                  title={t.editNameBtn}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  <span>{t.editNameBtn}</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSaveEditedName}
                className="inline-flex items-center gap-1.5"
              >
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="px-2 py-0.5 text-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  type="submit"
                  aria-label={t.saveBtn}
                  className="p-1 rounded bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingName(false)}
                  aria-label={t.cancelBtn}
                  className="p-1 rounded border border-slate-300 dark:border-slate-700 text-slate-500 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </form>
            )}

            {isSignedIn && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className="inline-flex items-center gap-1.5 font-mono tabular-nums text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>
                    {studyRooms.length} {t.learnersConnectedCount}
                  </span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isAdminUser && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAdminInitialRecipientUid('');
                    setAdminModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{t.adminOpenPanelBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const existingActive = liveCheckIns.find(
                      (c) => c.status === 'active' || c.status === 'requested'
                    );
                    if (existingActive) {
                      setLiveInitialStudentUid(existingActive.studentUid);
                      setActiveLiveCheckInId(existingActive.id);
                    } else {
                      setLiveInitialStudentUid('');
                      setActiveLiveCheckInId('');
                    }
                    setLiveCheckInModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-rose-500/50 bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.liveCheckInBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMinutesReportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>{t.adminMinutesBtn}</span>
                </button>
              </>
            )}

            <a
              href="/tahady-elmzakra-aster.zip"
              download="tahady-elmzakra-aster.zip"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t.downloadFiles}</span>
            </a>

            <button
              type="button"
              onClick={handleToggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Consensual Live Study Check-In Banner / Prompt for Students */}
      {isSignedIn && cloudReady && !isAdminUser && firebaseUser && (
        <StudentLiveConsentOverlay
          t={t}
          currentUid={firebaseUser.uid}
          session={
            liveCheckIns.find(
              (c) =>
                c.studentUid === firebaseUser.uid && c.status === 'requested'
            ) ||
            liveCheckIns.find(
              (c) => c.studentUid === firebaseUser.uid && c.status === 'active'
            ) ||
            null
          }
        />
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {cloudError && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-rose-700 dark:text-rose-200"
          >
            <span>{t.cloudErrorBanner}</span>
            <button
              type="button"
              onClick={handleRetryCloudSync}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 cursor-pointer"
            >
              {t.retryCloudBtn}
            </button>
          </div>
        )}

        {isSignedIn &&
          cloudReady &&
          !isAdminUser &&
          alertPermission === 'default' && (
            <div className="mb-6 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-amber-500 shrink-0" />
                <span>{t.studentEnableNotifBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleEnableAlerts()}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer shrink-0"
              >
                {t.enableAlertsBtn}
              </button>
            </div>
          )}

        {isSignedIn && cloudReady && unreadAdminMessages.length > 0 && (
          <div className="mb-6 space-y-3">
            {unreadAdminMessages.slice(0, 2).map((msg) => (
              <div
                key={msg.id}
                role="status"
                className="rounded-xl border border-amber-500/50 bg-amber-500/10 dark:bg-amber-500/15 px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                      {t.coachMessageTitle} · {msg.senderName}
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 break-words">
                      {msg.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      void handleMarkAdminMessageRead(msg.id);
                      setActiveTab('arena');
                    }}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer"
                  >
                    {t.coachMessageStartFocusBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMarkAdminMessageRead(msg.id)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-amber-500/40 text-slate-800 dark:text-slate-200 hover:bg-amber-500/10 transition-colors cursor-pointer"
                  >
                    {t.coachMessageDismissBtn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {isSignedIn && !cloudReady && !cloudError ? (
          <div className="py-20 flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.cloudLoadingText}
            </p>
          </div>
        ) : (
          <div key={activeTab} className="aster-page-enter">
            {activeTab === 'arena' && (
          <FocusArena
            t={t}
            lang={lang}
            profile={activeProfile}
            subjects={activeSubjects}
            sessions={activeSessions}
            todayMinutes={todayMinutes}
            selectedSubjectId={selectedSubjectId}
            onSelectSubjectId={setSelectedSubjectId}
            mode={timerMode}
            durationMinutes={durationMinutes}
            secondsLeft={secondsLeft}
            isRunning={isRunning}
            goalNote={goalNote}
            soundEnabled={soundEnabled}
            autoBreakEnabled={autoBreakEnabled}
            sessionsCount={activeSessions.length}
            alertPermission={alertPermission}
            lastCompletedSummary={lastCompletedSummary}
            onDismissCompletedSummary={() => setLastCompletedSummary(null)}
            onStartFiveMinBreak={handleStartFiveMinBreak}
            onChangeMode={(mode, mins) => {
              completingRef.current = false;
              halfwayNotifiedRef.current = false;
              setIsRunning(false);
              setEndAtMs(null);
              setTimerMode(mode);
              setDurationMinutes(mins);
              setSecondsLeft(mins * 60);
            }}
            onToggleRun={handleToggleRun}
            onReset={() => {
              completingRef.current = false;
              halfwayNotifiedRef.current = false;
              setIsRunning(false);
              setEndAtMs(null);
              setSecondsLeft(durationMinutes * 60);
            }}
            onFinishAndLog={() => {
              void handleCompleteSession(false);
            }}
            onChangeGoalNote={setGoalNote}
            onToggleSound={() => setSoundEnabled((prev) => !prev)}
            onToggleAutoBreak={() => setAutoBreakEnabled((prev) => !prev)}
            onEnableAlerts={handleEnableAlerts}
            onUpdateDailyGoal={handleUpdateDailyGoal}
            onGoToSubjects={() => setActiveTab('subjects')}
            onResetProgress={handleResetProgress}
            backupSummary={activeBackupSummary}
            onRestoreProgress={handleRestoreProgress}
            isSignedIn={isSignedIn}
            todayStr={todayStr}
            currentWeekId={currentWeekId}
            weeklyMinutes={currentWeekMyMinutes}
            retention={retention}
            onClaimDailyMission={(stars) => {
              void handleClaimDailyMission(stars);
            }}
            onAcquireFreeze={handleAcquireFreeze}
            onToggleReminder={() => {
              void handleToggleReminder();
            }}
            onChangeReminderTime={handleChangeReminderTime}
            onTestReminder={() => {
              void handleTestReminder();
            }}
            companionId={studioPrefs.companion}
            onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
            onPreviewBadge={(badge) => {
              if (soundEnabled) playBadgeUnlockSound();
              setUnlockedBadgeModal(badge);
            }}
          />
        )}

        {activeTab === 'universe' && (
          <Suspense
            fallback={
              <div className="min-h-[300px] flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'جارٍ تحميل كون أستر...' : 'Loading Aster Universe...'}
              </div>
            }
          >
            <AsterUniverseView
              lang={lang}
              profile={activeProfile}
              soundEnabled={soundEnabled}
              onNavigate={setActiveTab}
            />
          </Suspense>
        )}

        <Suspense
          fallback={
            <div className="min-h-[260px] flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400">
              {lang === 'ar' ? 'جارٍ التحميل...' : 'Loading...'}
            </div>
          }
        >
        {activeTab === 'expansion' && (
          <AsterExpansionView
            lang={lang}
            activeSubTab={expansionSubTab}
            onChangeSubTab={setExpansionSubTab}
            profile={activeProfile}
            subjects={activeSubjects}
            sessions={activeSessions}
            weeklyMinutes={currentWeekMyMinutes}
            groupRooms={groupRooms}
            studyRooms={studyRooms}
            leaderboard={displayedLeaderboard}
            isSignedIn={isSignedIn}
            soundEnabled={soundEnabled}
            onFocusSubject={(subjectId) => {
              setSelectedSubjectId(subjectId);
              setActiveTab('arena');
            }}
            onAskTutor={(prompt) => {
              setCoachInitialPrompt(prompt);
              setActiveTab('coach');
            }}
            onNavigate={setActiveTab}
            onOpenCommunityRooms={() => handleOpenCommunitySection('rooms')}
          />
        )}

        {activeTab === 'coach' && (
          <AICoachView
            lang={lang}
            subjects={activeSubjects}
            initialPrompt={coachInitialPrompt || undefined}
            onConsumeInitialPrompt={() => setCoachInitialPrompt('')}
          />
        )}

        {activeTab === 'subjects' && (
          <SubjectsView
            t={t}
            subjects={activeSubjects}
            onCreateSubject={handleCreateSubject}
            onUpdateTopics={handleUpdateTopics}
            onDeleteSubject={handleDeleteSubject}
            onFocusSubject={(subjectId) => {
              setSelectedSubjectId(subjectId);
              setActiveTab('arena');
            }}
          />
        )}

        {activeTab === 'challenges' && (
          <ChallengesView
            t={t}
            currentUid={activeProfile.uid}
            isSignedIn={isSignedIn}
            challenges={activeChallenges}
            communityChallenges={communityChallenges}
            communityParticipants={communityParticipants}
            onCreateChallenge={handleCreateChallenge}
            onDeleteChallenge={handleDeleteChallenge}
            onCreateCommunityChallenge={handleCreateCommunityChallenge}
            onJoinCommunityChallenge={handleJoinCommunityChallenge}
            onDeleteCommunityChallenge={handleDeleteCommunityChallenge}
          />
        )}

            {activeTab === 'break' && (
              <BreakView
                t={t}
                lang={lang}
                onBackToStudy={() => setActiveTab('arena')}
                onBreakComplete={() => showToast(t.breakDoneToast)}
              />
            )}

            {activeTab === 'history' && (
              <HistoryAndLeaderboardView
                t={t}
                lang={lang}
                sessions={activeSessions}
                subjects={activeSubjects}
                dailyGoalMinutes={activeProfile.dailyGoalMinutes}
                todayMinutes={todayMinutes}
                totalProfileMinutes={activeProfile.totalMinutes}
                leaderboard={displayedLeaderboard}
                studyRooms={studyRooms}
                currentWeekId={currentWeekId}
                weeklyScores={displayedWeeklyScores}
                weeklyWinners={weeklyWinners}
                currentUid={activeProfile.uid}
                isSignedIn={isSignedIn}
                isAdmin={isAdminUser}
                receivedAdminMessages={receivedAdminMessages}
                studyCheers={studyCheers}
                communitySubTab={communitySubTab}
                onChangeCommunitySubTab={setCommunitySubTab}
                groupRooms={groupRooms}
                activeGroupRoomId={activeGroupRoomId}
                onSelectGroupRoom={setActiveGroupRoomId}
                activeRoomMembers={activeRoomMembers}
                activeRoomMessages={activeRoomMessages}
                onCreateGroupRoom={handleCreateGroupRoom}
                onJoinGroupRoom={handleJoinGroupRoom}
                onLeaveGroupRoom={handleLeaveGroupRoom}
                onArchiveGroupRoom={handleArchiveGroupRoom}
                onSendGroupRoomMessage={handleSendGroupRoomMessage}
                onStartFocusingInRoom={() => setActiveTab('arena')}
                directMessages={directMessages}
                selectedDmPeerUid={selectedDmPeerUid}
                onSelectDmPeer={setSelectedDmPeerUid}
                onSendDirectMessage={handleSendDirectMessage}
                onMarkDirectMessageRead={handleMarkDirectMessageRead}
                friendChallenges={friendChallenges}
                onCreateFriendChallenge={handleCreateFriendChallenge}
                onRespondFriendChallenge={handleRespondFriendChallenge}
                onDeleteFriendChallenge={handleDeleteFriendChallenge}
                onDeleteSession={handleDeleteSession}
                onRefreshLeaderboard={handleRefreshLeaderboard}
                onOpenAdminCompose={(recipientUid) => {
                  setAdminInitialRecipientUid(recipientUid);
                  setAdminModalOpen(true);
                }}
                onOpenLiveCheckIn={(studentUid) => {
                  setLiveInitialStudentUid(studentUid);
                  setActiveLiveCheckInId('');
                  setLiveCheckInModalOpen(true);
                }}
                onMarkAdminMessageRead={handleMarkAdminMessageRead}
                onSendCheer={handleSendCheer}
              />
            )}
        </Suspense>
          </div>
        )}
      </main>

      <footer className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 pt-2 text-center text-[11px] text-slate-500 dark:text-slate-500">
        ASTER PRO © 2026 — Learn Beyond Limits
      </footer>
      </div>
      </div>

      <Suspense fallback={null}>
        {avatarStudioOpen && (
          <AvatarStudioModal
            open={avatarStudioOpen}
            lang={lang}
            displayName={activeProfile.displayName}
            prefs={studioPrefs}
            onChangePrefs={setStudioPrefs}
            onClose={() => setAvatarStudioOpen(false)}
          />
        )}
      </Suspense>

      <BadgeUnlockModal
        badge={unlockedBadgeModal}
        lang={lang}
        onClose={() => setUnlockedBadgeModal(null)}
      />

      <XpBurstOverlay burst={xpBurst} lang={lang} />

      <Suspense fallback={null}>
        {showRankOneCelebration && (
          <RankOneCelebrationModal
            open={showRankOneCelebration}
            t={t}
            learnerName={activeProfile.displayName}
            starsCount={activeProfile.stars}
            onClose={() => setShowRankOneCelebration(false)}
          />
        )}

        {isAdminUser && adminModalOpen && (
          <AdminMessageModal
            open={adminModalOpen}
            t={t}
            lang={lang}
            learners={adminLearnerOptions}
            initialRecipientUid={adminInitialRecipientUid}
            sentMessages={adminMessages}
            sending={sendingAdminMsg}
            onClose={() => {
              if (!sendingAdminMsg) setAdminModalOpen(false);
            }}
            onSend={handleSendAdminMessage}
            onDeleteMessage={handleDeleteAdminMessage}
          />
        )}

        {isAdminUser && firebaseUser && cloudProfile && liveCheckInModalOpen && (
          <AdminLiveCheckInModal
            open={liveCheckInModalOpen}
            t={t}
            adminUid={firebaseUser.uid}
            adminName={cloudProfile.displayName}
            learners={adminLearnerOptions}
            initialStudentUid={liveInitialStudentUid}
            activeSession={
              liveCheckIns.find((c) => c.id === activeLiveCheckInId) || null
            }
            onSessionCreated={(id) => setActiveLiveCheckInId(id)}
            onClose={() => {
              setLiveCheckInModalOpen(false);
              setActiveLiveCheckInId('');
            }}
          />
        )}

        {isAdminUser && firebaseUser && minutesReportModalOpen && (
          <AdminMinutesReportModal
            open={minutesReportModalOpen}
            t={t}
            lang={lang}
            adminUid={firebaseUser.uid}
            currentWeekId={currentWeekId}
            leaderboard={leaderboard}
            studyRooms={studyRooms}
            weeklyScores={weeklyScores}
            onClose={() => setMinutesReportModalOpen(false)}
            onOpenCompose={(studentUid) => {
              setAdminInitialRecipientUid(studentUid);
              setAdminModalOpen(true);
            }}
            onOpenLiveCheckIn={(studentUid) => {
              setLiveInitialStudentUid(studentUid);
              setActiveLiveCheckInId('');
              setLiveCheckInModalOpen(true);
            }}
            onStarsUpdated={(msg) => showToast(msg)}
          />
        )}
        {intelHubOpen && (
          <AsterIntelligenceHub
            open={intelHubOpen}
            onClose={() => setIntelHubOpen(false)}
            lang={lang}
            profile={activeProfile}
            subjects={activeSubjects}
            sessions={activeSessions}
          />
        )}
        {prayerModalOpen && (
          <PrayerTimesModal
            open={prayerModalOpen}
            lang={lang}
            uid={firebaseUser?.uid ?? null}
            onClose={() => setPrayerModalOpen(false)}
            onToast={showToast}
          />
        )}
      </Suspense>

      {/* Floating Aster Intelligence Launcher */}
      <button
        type="button"
        onClick={() => setIntelHubOpen(true)}
        className="fixed bottom-4 end-4 z-40 inline-flex items-center gap-2 rounded-2xl border border-cyan-400/50 bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-purple-700/30 hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer"
      >
        <span aria-hidden="true">✦</span>
        <span>{lang === 'ar' ? 'ذكاء أستر' : 'Aster Intelligence'}</span>
      </button>

      {/* Quiet Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 end-4 z-[80] px-4 py-3 rounded-lg border border-amber-500/40 bg-slate-900 text-slate-100 shadow-lg text-sm font-medium"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
