export type Lang = 'en' | 'ar';
export type ThemeMode = 'dark' | 'light';
export type FocusMode = 'pomodoro' | 'deep' | 'sprint' | 'manual';
export type SubjectColor = 'amber' | 'sky' | 'emerald' | 'rose' | 'indigo' | 'slate';
export type ChallengeMetric = 'minutes' | 'sessions' | 'streak';
export type ChallengeStatus = 'active' | 'completed';
export type NavTab = 'arena' | 'universe' | 'expansion' | 'subjects' | 'challenges' | 'break' | 'history' | 'coach';
export type ExpansionSubTab =
  | 'galaxy'
  | 'boss'
  | 'voice'
  | 'guilds'
  | 'classroom'
  | 'dna'
  | 'events'
  | 'notes'
  | 'planner'
  | 'campus';

export interface UserProfile {
  uid: string;
  displayName: string;
  dailyGoalMinutes: number;
  totalMinutes: number;
  stars: number;
  streakDays: number;
  lastStudyDate: string;
  preferredLang: Lang;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Subject {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  color: SubjectColor;
  targetMinutesPerWeek: number;
  completedMinutes: number;
  topicsDone: number;
  topicsTotal: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudySession {
  id: string;
  ownerId: string;
  subjectId: string;
  subjectName: string;
  goalNote: string;
  durationMinutes: number;
  mode: FocusMode;
  starsEarned: number;
  studyDate: string;
  createdAt?: unknown;
}

export interface Challenge {
  id: string;
  ownerId: string;
  title: string;
  metricType: ChallengeMetric;
  targetValue: number;
  currentValue: number;
  rewardStars: number;
  status: ChallengeStatus;
  dueDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  totalMinutes: number;
  stars: number;
  streakDays: number;
  updatedAt?: unknown;
}

export interface StudyRoomEntry {
  uid: string;
  displayName: string;
  subjectName: string;
  status: 'focusing' | 'idle';
  todayMinutes: number;
  streakDays: number;
  updatedAt?: unknown;
}

export interface CommunityChallenge {
  id: string;
  creatorId: string;
  creatorName: string;
  title: string;
  metricType: 'minutes' | 'sessions';
  targetValue: number;
  dueDate: string;
  status: ChallengeStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CommunityParticipant {
  uid: string;
  displayName: string;
  contributionMinutes: number;
  contributionSessions: number;
  updatedAt?: unknown;
}

export interface WeeklyScoreEntry {
  uid: string;
  displayName: string;
  weekId: string;
  minutes: number;
  updatedAt?: unknown;
}

export interface WeeklyWinnerEntry {
  weekId: string;
  winnerUid: string;
  winnerName: string;
  minutes: number;
  rewardStars: number;
  claimed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminMessage {
  id: string;
  senderUid: string;
  senderName: string;
  recipientUid: string;
  recipientName: string;
  message: string;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type LiveCheckInStatus = 'requested' | 'active' | 'declined' | 'ended';
export type LiveCheckInMediaMode = 'video_audio' | 'audio_only';

export interface LiveCheckIn {
  id: string;
  adminUid: string;
  adminName: string;
  studentUid: string;
  studentName: string;
  status: LiveCheckInStatus;
  mediaMode: LiveCheckInMediaMode;
  adminCamEnabled: boolean;
  adminMicEnabled: boolean;
  offerSdp: string;
  answerSdp: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface IceCandidateEntry {
  id: string;
  senderUid: string;
  recipientUid: string;
  candidate: string;
  sdpMid: string;
  sdpMLineIndex: number;
  createdAt?: unknown;
}

export type CheerType = 'fire' | 'clap' | 'star';

export interface StudyCheer {
  id: string;
  senderUid: string;
  senderName: string;
  recipientUid: string;
  cheerType: CheerType;
  cheerDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SessionMicroTask {
  id: string;
  text: string;
  done: boolean;
}

export interface ProgressBackupSummary {
  stars: number;
  totalMinutes: number;
  streakDays: number;
}

export type CommunitySubTab = 'rooms' | 'messages' | 'friends';

export interface DirectMessage {
  id: string;
  senderUid: string;
  senderName: string;
  recipientUid: string;
  recipientName: string;
  message: string;
  read: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type GroupRoomStatus = 'open' | 'archived';

export interface GroupStudyRoom {
  id: string;
  creatorId: string;
  creatorName: string;
  title: string;
  subjectTag: string;
  targetMinutes: number;
  status: GroupRoomStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupRoomMember {
  uid: string;
  displayName: string;
  isFocusing: boolean;
  todayMinutes: number;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface GroupRoomMessage {
  id: string;
  roomId: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAt?: unknown;
}

export type FriendChallengeStatus = 'pending' | 'active' | 'declined' | 'completed';

export interface FriendChallenge {
  id: string;
  challengerUid: string;
  challengerName: string;
  opponentUid: string;
  opponentName: string;
  title: string;
  metricType: 'minutes' | 'sessions';
  targetValue: number;
  challengerProgress: number;
  opponentProgress: number;
  status: FriendChallengeStatus;
  winnerUid: string;
  dueDate: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppNotificationItem {
  id: string;
  kind: 'admin' | 'dm' | 'friend_challenge' | 'cheer';
  title: string;
  body: string;
  unread: boolean;
  createdAtMs: number;
  targetSubTab?: CommunitySubTab;
  peerUid?: string;
}


