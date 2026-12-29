import { Lang } from './types';

export interface Dictionary {
  brandTitle: string;
  navArena: string;
  navUniverse: string;
  navExpansion: string;
  navSubjects: string;
  navChallenges: string;
  navBreak: string;
  navHistory: string;
  navCoach: string;
  signInBtn: string;
  signOutBtn: string;
  localGuestLabel: string;
  cloudSyncedLabel: string;
  heroTitle: string;
  heroSubtitle: string;
  dailyGoalLabel: string;
  todayProgress: string;
  currentStreak: string;
  totalFocus: string;
  asterStars: string;
  daysUnit: string;
  hoursUnit: string;
  minsUnit: string;
  starsUnit: string;
  focusArenaTitle: string;
  modePomodoro: string;
  modeDeep: string;
  modeSprint: string;
  mode115: string;
  modeBreak: string;
  customMinutes: string;
  selectSubject: string;
  sessionGoalPlaceholder: string;
  startBtn: string;
  pauseBtn: string;
  resumeBtn: string;
  resetBtn: string;
  finishAndLogBtn: string;
  finishHalfwayLockedLabel: string;
  finishHalfwayReadyHint: string;
  soundChime: string;
  subjectsTitle: string;
  addSubjectBtn: string;
  subjectNameLabel: string;
  subjectCategoryLabel: string;
  weeklyTargetLabel: string;
  topicsTotalLabel: string;
  colorLabel: string;
  saveBtn: string;
  cancelBtn: string;
  deleteBtn: string;
  chaptersDone: string;
  studyNowBtn: string;
  challengesTitle: string;
  addChallengeBtn: string;
  challengeTitleLabel: string;
  metricTypeLabel: string;
  metricMinutes: string;
  metricSessions: string;
  metricStreak: string;
  targetValueLabel: string;
  dueDateLabel: string;
  statusActive: string;
  statusCompleted: string;
  autoProgressNote: string;
  autoRewardNote: string;
  historyTitle: string;
  sessionsCountLabel: string;
  searchSessionsPlaceholder: string;
  allSubjects: string;
  weeklyCadenceTitle: string;
  leaderboardTitle: string;
  leaderboardSubtitle: string;
  joinLeaderboardBtn: string;
  editDailyGoal: string;
  noSubjectsEmpty: string;
  noSessionsEmpty: string;
  noChallengesEmpty: string;
  rankCol: string;
  learnerCol: string;
  streakCol: string;
  focusTimeCol: string;
  starsCol: string;
  sessionCompletedToast: string;
  challengeCompletedToast: string;
  signedInBanner: string;
  guestBanner: string;
  dailyGoalUpdated: string;
  durationMinutesLabel: string;
  studyDateLabel: string;
  goalNoteLabel: string;
  youBadge: string;
  downloadFiles: string;
  resetProgressBtn: string;
  confirmResetBtn: string;
  progressResetToast: string;
  restoreProgressBtn: string;
  restoreProgressToast: string;
  onboardingTitle: string;
  onboardingSubtitle: string;
  yourNameLabel: string;
  yourNamePlaceholder: string;
  enterCloudDashboardBtn: string;
  previewOfflineBtn: string;
  editNameBtn: string;
  nameUpdatedToast: string;
  liveStudyHallTitle: string;
  liveStudyHallSubtitle: string;
  statusFocusing: string;
  statusIdle: string;
  noPeersYet: string;
  communityChallengesTitle: string;
  communityChallengesSubtitle: string;
  newCommunityChallengeBtn: string;
  joinChallengeBtn: string;
  joinedLabel: string;
  participantsLabel: string;
  createdByLabel: string;
  signInToConnectPrompt: string;
  learnersConnectedCount: string;
  cloudLoadingText: string;
  cloudErrorBanner: string;
  retryCloudBtn: string;
  popupBlockedHint: string;
  inAppBrowserNotice: string;
  signInCancelledHint: string;
  networkErrorHint: string;
  unauthorizedDomainHint: string;
  operationFailedToast: string;
  starsPerHourNote: string;
  minsToNextTenStars: string;
  quotaExceededToast: string;
  alertsOnBtn: string;
  enableAlertsBtn: string;
  alertsEnabledToast: string;
  alertsBlockedToast: string;
  timerDoneNotifTitle: string;
  activitiesPageTitle: string;
  activitiesPageSubtitle: string;
  dailyMotivationHeading: string;
  nextMotivationBtn: string;
  momentumHeading: string;
  goalAchievedMsg: string;
  minsLeftForGoalMsg: string;
  breathingTitle: string;
  breathingSubtitle: string;
  breathingStartBtn: string;
  breathingStopBtn: string;
  breathingInhale: string;
  breathingHold: string;
  breathingExhale: string;
  breathingReady: string;
  breathingCyclesLabel: string;
  quickActivitiesTitle: string;
  quickActivitiesSubtitle: string;
  launchActivityBtn: string;
  activityLoadedToast: string;
  dailyChecklistTitle: string;
  dailyChecklistSubtitle: string;
  checklistDoneLabel: string;
  nearSixtyBannerPrefix: string;
  nearSixtyBannerSuffix: string;
  nearSixtyNotifTitle: string;
  crossedSixtyMinsToast: string;
  halfwayNotifTitle: string;
  halfwayMotivationPrefix: string;
  halfwayMotivationSuffix: string;
  rankOneTitle: string;
  rankOneSubtitle: string;
  rankOneBadge: string;
  rankOneDismissBtn: string;
  weeklyChampionTitle: string;
  weeklyChampionSubtitle: string;
  thisWeekStandingsTitle: string;
  weeklyWinnersTableTitle: string;
  weekCol: string;
  winnerCol: string;
  weeklyMinutesCol: string;
  weeklyRewardCol: string;
  weeklyStatusCol: string;
  weeklyClaimedLabel: string;
  weeklyPendingLabel: string;
  noWeeklyScoresEmpty: string;
  noWeeklyWinnersEmpty: string;
  weeklyWinnerRewardToast: string;
  adminOnlyBadge: string;
  adminPrivateNote: string;
  adminOpenPanelBtn: string;
  adminMessageBtn: string;
  adminModalTitle: string;
  adminRecipientSelectLabel: string;
  adminMessagePlaceholder: string;
  adminQuickPresetsLabel: string;
  adminSendBtn: string;
  adminSentToast: string;
  adminSentHistoryTitle: string;
  adminNoSentMessages: string;
  adminReadBadge: string;
  adminUnreadBadge: string;
  coachMessageTitle: string;
  coachMessageDismissBtn: string;
  coachMessageStartFocusBtn: string;
  coachMessagesInboxTitle: string;
  coachNewMsgNotifTitle: string;
  liveCheckInBtn: string;
  liveCheckInModalTitle: string;
  liveCheckInSubtitle: string;
  liveStartRequestBtn: string;
  liveWaitingConsentText: string;
  liveDeclinedText: string;
  liveEndedText: string;
  liveEndSessionBtn: string;
  liveCamOnLabel: string;
  liveCamOffLabel: string;
  liveMicOnLabel: string;
  liveMicOffLabel: string;
  liveAudioOnlyNotice: string;
  liveConnectingStreamText: string;
  liveConsentModalTitle: string;
  liveConsentModalDesc: string;
  liveApproveCamMicBtn: string;
  liveApproveAudioOnlyBtn: string;
  liveDeclineBtn: string;
  livePermissionDeniedError: string;
  liveActiveBannerCamMic: string;
  liveActiveBannerAudioOnly: string;
  liveStopSharingBtn: string;
  liveAdminPausedMediaHint: string;
  liveTapToUnmuteBtn: string;
  liveConnectedLabel: string;
  liveUrgentAlertBadge: string;
  liveUrgentNotifTitle: string;
  liveUrgentNotifBodyPrefix: string;
  liveRingingActiveLabel: string;
  liveMuteRingBtn: string;
  liveUnmuteRingBtn: string;
  liveNoConnectedLearners: string;
  adminMinutesBtn: string;
  adminMinutesTitle: string;
  adminMinutesSubtitle: string;
  adminMinutesSearchPlaceholder: string;
  adminMinutesTodayCol: string;
  adminMinutesWeekCol: string;
  adminMinutesTotalCol: string;
  adminMinutesLastActiveNote: string;
  adminMinutesKpiStudents: string;
  adminMinutesKpiActiveNow: string;
  adminMinutesKpiTodayTotal: string;
  adminViewSessionsBtn: string;
  adminHideSessionsBtn: string;
  adminSessionsForPrefix: string;
  adminSessionsEmpty: string;
  adminSessionsLoading: string;
  adminMinutesNoMatches: string;
  adminEditStarsBtn: string;
  adminStarsInputLabel: string;
  adminTodayMinsInputLabel: string;
  adminWeekMinsInputLabel: string;
  adminTotalMinsInputLabel: string;
  adminSaveStarsBtn: string;
  adminStarsUpdatedToast: string;
  studentEnableNotifBanner: string;
  microTasksHeading: string;
  microTaskPlaceholder: string;
  microTaskAddBtn: string;
  microTaskClearDoneBtn: string;
  sessionCompleteBannerTitle: string;
  sessionCompleteBannerDesc: string;
  takeFiveBreakBtn: string;
  dismissBannerBtn: string;
  cheerBtnLabel: string;
  cheeredBadgeLabel: string;
  cheersTodayCount: string;
  cheerSentToast: string;
  cheerReceivedToastSuffix: string;
  cheerFireLabel: string;
  cheerClapLabel: string;
  cheerStarLabel: string;
  scholarRankHeading: string;
  nextRankPrefix: string;
  maxRankReached: string;
  milestonesTitle: string;
  milestonesSubtitle: string;
  milestoneUnlockedLabel: string;
  breakPageTitle: string;
  breakPageSubtitle: string;
  breakAppsTitle: string;
  breakAppsSubtitle: string;
  breakFilterAll: string;
  breakFilterVideo: string;
  breakFilterMusic: string;
  breakFilterSocial: string;
  breakTiktokTitle: string;
  breakTiktokDesc: string;
  breakTiktokBtn: string;
  breakYoutubeTitle: string;
  breakYoutubeDesc: string;
  breakYoutubeBtn: string;
  breakTimerTitle: string;
  breakTimerSubtitle: string;
  breakStartBtn: string;
  breakPauseBtn: string;
  breakResetBtn: string;
  breakDoneToast: string;
  breakBackToStudyBtn: string;
}

export const translations: Record<Lang, Dictionary> = {
  en: {
    brandTitle: 'Tahady Elmzakra Aster',
    navArena: 'Focus Arena',
    navUniverse: 'Aster Universe',
    navExpansion: 'Aster World',
    navSubjects: 'Subjects',
    navChallenges: 'Challenges',
    navBreak: 'Break Lounge',
    navHistory: 'Community & Log',
    navCoach: 'AI Coach',
    signInBtn: 'Connect Cloud',
    signOutBtn: 'Sign Out',
    localGuestLabel: 'Local Browser Mode',
    cloudSyncedLabel: 'Cloud Synced',
    heroTitle: 'Turn daily study hours into measurable milestones.',
    heroSubtitle:
      'Run timed deep-work sprints, track chapter completion across every subject, and study alongside connected peers.',
    dailyGoalLabel: 'Daily Target',
    todayProgress: 'Today Focus',
    currentStreak: 'Study Streak',
    totalFocus: 'Total Focus',
    asterStars: 'Aster Stars',
    daysUnit: 'days',
    hoursUnit: 'hrs',
    minsUnit: 'min',
    starsUnit: 'stars',
    focusArenaTitle: 'Astral Focus Timer',
    modePomodoro: '25m Pomodoro',
    modeDeep: '50m Deep Work',
    modeSprint: '90m Exam Sprint',
    mode115: '115m Deep Block',
    modeBreak: '5m Reset',
    customMinutes: 'Custom min',
    selectSubject: 'Active Subject',
    sessionGoalPlaceholder: 'What chapter or problem set will you finish?',
    startBtn: 'Start Session',
    pauseBtn: 'Pause',
    resumeBtn: 'Resume',
    resetBtn: 'Reset',
    finishAndLogBtn: 'Finish & Log',
    finishHalfwayLockedLabel: 'Unlocks at half-time — remaining:',
    finishHalfwayReadyHint: 'Half-time reached — ready to finish & log',
    soundChime: 'Completion chime',
    subjectsTitle: 'Subjects & Chapters',
    addSubjectBtn: 'Add Subject',
    subjectNameLabel: 'Subject Title',
    subjectCategoryLabel: 'Track / Faculty',
    weeklyTargetLabel: 'Weekly Target (min)',
    topicsTotalLabel: 'Total Chapters',
    colorLabel: 'Accent Swatch',
    saveBtn: 'Save',
    cancelBtn: 'Cancel',
    deleteBtn: 'Delete',
    chaptersDone: 'chapters',
    studyNowBtn: 'Focus on this',
    challengesTitle: 'Personal Study Challenges',
    addChallengeBtn: 'New Challenge',
    challengeTitleLabel: 'Challenge Title',
    metricTypeLabel: 'Metric Type',
    metricMinutes: 'Focus Minutes',
    metricSessions: 'Completed Sessions',
    metricStreak: 'Consecutive Days',
    targetValueLabel: 'Target Amount',
    dueDateLabel: 'Target Date',
    statusActive: 'Active',
    statusCompleted: 'Completed',
    autoProgressNote: 'Tracks & completes automatically with study sessions',
    autoRewardNote: 'Automatic reward on completion',
    historyTitle: 'Study Session Ledger',
    sessionsCountLabel: 'sessions',
    searchSessionsPlaceholder: 'Filter notes or subjects...',
    allSubjects: 'All Subjects',
    weeklyCadenceTitle: '7-Day Study Cadence',
    leaderboardTitle: 'Global Study Standings',
    leaderboardSubtitle: 'Live rankings across everyone connected on the platform.',
    joinLeaderboardBtn: 'Sync My Rank',
    editDailyGoal: 'Daily Goal (min)',
    noSubjectsEmpty: 'No subjects yet. Add your first subject to start tracking chapters and study hours.',
    noSessionsEmpty: 'No study sessions recorded yet. Complete a focus timer session to log your progress.',
    noChallengesEmpty: 'No personal challenges yet. Create a study challenge to earn milestone stars.',
    rankCol: 'Rank',
    learnerCol: 'Learner',
    streakCol: 'Streak',
    focusTimeCol: 'Total Time',
    starsCol: 'Stars',
    sessionCompletedToast: 'Session logged',
    challengeCompletedToast: 'Challenge conquered',
    signedInBanner: 'Cloud Connected',
    guestBanner: 'Local preview mode. Enter your name and connect to sync on the cloud with everyone.',
    dailyGoalUpdated: 'Daily target updated',
    durationMinutesLabel: 'Duration (minutes)',
    studyDateLabel: 'Study Date',
    goalNoteLabel: 'Session Notes',
    youBadge: 'You',
    downloadFiles: 'Download (.zip)',
    resetProgressBtn: 'Reset Stars & Focus to 0',
    confirmResetBtn: 'Confirm Reset',
    progressResetToast: 'Aster Stars and Total Focus reset to 0',
    restoreProgressBtn: 'Restore Your Stars',
    restoreProgressToast: 'Restored all your stars, study hours, streak days & sessions!',
    onboardingTitle: 'Enter your name to launch your Cloud Study Dashboard',
    onboardingSubtitle:
      'Your subjects, focus hours, and stars sync automatically to the cloud—connecting you live with every learner on the platform.',
    yourNameLabel: 'Your Study Name',
    yourNamePlaceholder: 'e.g. Hamza, Sara, Omar...',
    enterCloudDashboardBtn: 'Connect Cloud & Open Dashboard',
    previewOfflineBtn: 'Continue offline in browser',
    editNameBtn: 'Edit Name',
    nameUpdatedToast: 'Cloud name updated',
    liveStudyHallTitle: 'Live Study Hall',
    liveStudyHallSubtitle: 'Learners currently connected and studying together in real time.',
    statusFocusing: 'Focusing now',
    statusIdle: 'In hall',
    noPeersYet: 'Connect with Google to see live learners studying alongside you.',
    communityChallengesTitle: 'Shared Community Challenges',
    communityChallengesSubtitle: 'Team goals where every connected learner contributes focus minutes.',
    newCommunityChallengeBtn: 'Create Group Challenge',
    joinChallengeBtn: 'Join Challenge',
    joinedLabel: 'Joined',
    participantsLabel: 'learners',
    createdByLabel: 'Host',
    signInToConnectPrompt: 'Connect to the cloud to join group challenges and appear in the live study hall.',
    learnersConnectedCount: 'learners connected',
    cloudLoadingText: 'Syncing your cloud workspace...',
    cloudErrorBanner: 'Could not sync with the cloud right now.',
    retryCloudBtn: 'Retry Sync',
    popupBlockedHint: 'Sign-in did not complete. Please allow popups for this site and try again.',
    inAppBrowserNotice:
      'You are opening this inside a messaging app browser (like WhatsApp or Messenger), which blocks Google Sign-In. Tap the menu and choose "Open in Chrome" or "Open in Safari".',
    signInCancelledHint: 'Sign-in window was closed before completing. Please try again.',
    networkErrorHint: 'Network connection interrupted during sign-in. Check your internet and retry.',
    unauthorizedDomainHint:
      'Sign-in is not enabled on this link. Make sure you open the published link (ais-pre-...) in Chrome or Safari.',
    operationFailedToast: 'Could not save to cloud. Please retry.',
    starsPerHourNote: '20 stars + 500 XP / hr',
    minsToNextTenStars: 'min to +20★ & +500 XP',
    quotaExceededToast: 'Cloud daily free quota reached. It resets at midnight Pacific Time.',
    alertsOnBtn: 'Alerts On',
    enableAlertsBtn: 'Enable Alerts',
    alertsEnabledToast: 'Background alerts enabled! You will be notified when the timer ends.',
    alertsBlockedToast: 'Notifications are blocked in browser settings. Enable them for background alerts.',
    timerDoneNotifTitle: 'Focus Session Complete!',
    activitiesPageTitle: 'Activities & Motivations',
    activitiesPageSubtitle:
      'Practical study sprints, guided breathing resets, and daily encouragement based on your real progress.',
    dailyMotivationHeading: 'Study Motivation',
    nextMotivationBtn: 'Next Quote',
    momentumHeading: 'Your Progress Momentum',
    goalAchievedMsg: 'Daily study goal achieved! Keep your streak strong.',
    minsLeftForGoalMsg: 'min left to reach today’s daily goal',
    breathingTitle: '4-7-8 Breathing Reset',
    breathingSubtitle: 'Calm your mind before a deep focus block or between sessions.',
    breathingStartBtn: 'Start Breathing',
    breathingStopBtn: 'Stop',
    breathingInhale: 'Inhale slowly',
    breathingHold: 'Hold gently',
    breathingExhale: 'Exhale fully',
    breathingReady: 'Ready',
    breathingCyclesLabel: 'cycles completed',
    quickActivitiesTitle: 'Guided Focus Activities',
    quickActivitiesSubtitle:
      'Pick an activity to launch straight into the Focus Timer with real tracked minutes.',
    launchActivityBtn: 'Start in Timer',
    activityLoadedToast: 'Activity started in Focus Timer',
    dailyChecklistTitle: 'Daily Study Readiness Habits',
    dailyChecklistSubtitle: 'Simple physical and mental resets tracked fresh for today.',
    checklistDoneLabel: 'completed today',
    nearSixtyBannerPrefix: 'Way to go! Almost at 60 minutes —',
    nearSixtyBannerSuffix: 'min left for +20 Aster Stars & +500 XP',
    nearSixtyNotifTitle: 'Almost at 60 Minutes!',
    crossedSixtyMinsToast:
      'Awesome! You passed 60 minutes (+20 Aster Stars & +500 XP waiting when you finish)',
    halfwayNotifTitle: 'Halfway There!',
    halfwayMotivationPrefix: 'Way to go! You reached halfway —',
    halfwayMotivationSuffix: 'min left in this session',
    rankOneTitle: 'Congratulations! You reached #1 on the Dashboard!',
    rankOneSubtitle:
      'Your steady study hours pushed you to the very top of the leaderboard. Keep defending your crown!',
    rankOneBadge: '#1 on Dashboard',
    rankOneDismissBtn: 'Keep Studying',
    weeklyChampionTitle: 'Weekly Champion & Winners',
    weeklyChampionSubtitle:
      'Whoever studies the most minutes each week wins +10 Aster Stars when the week wraps up.',
    thisWeekStandingsTitle: 'This Week’s Top Studiers',
    weeklyWinnersTableTitle: 'Weekly Winners Table (+10 Stars)',
    weekCol: 'Week',
    winnerCol: 'Weekly Winner',
    weeklyMinutesCol: 'Minutes Studied',
    weeklyRewardCol: 'Reward',
    weeklyStatusCol: 'Status',
    weeklyClaimedLabel: 'Awarded',
    weeklyPendingLabel: 'Waiting claim',
    noWeeklyScoresEmpty:
      'Finish a focus session this week to enter the weekly champion race.',
    noWeeklyWinnersEmpty:
      'No past week winners yet. The first +10 stars weekly winner will appear after this week ends.',
    weeklyWinnerRewardToast:
      'Congratulations! Weekly #1 Champion Bonus: +10 Aster Stars!',
    adminOnlyBadge: 'UID-Locked Admin Only',
    adminPrivateNote:
      'Only your verified UID (cjGLIQf5S2SwmpkUO9TYMj5sQHu2) can see this panel or send reminders. Other accounts never see it.',
    adminOpenPanelBtn: 'Send Reminder',
    adminMessageBtn: 'Message',
    adminModalTitle: 'Send Private Study Reminder',
    adminRecipientSelectLabel: 'Choose Learner',
    adminMessagePlaceholder: 'Write a reminder (e.g. Time to start studying now)...',
    adminQuickPresetsLabel: 'Quick Reminders',
    adminSendBtn: 'Send Reminder',
    adminSentToast: 'Reminder sent to',
    adminSentHistoryTitle: 'Sent Reminders Log',
    adminNoSentMessages: 'No reminders sent yet.',
    adminReadBadge: 'Seen',
    adminUnreadBadge: 'Unread',
    coachMessageTitle: 'Reminder from Admin',
    coachMessageDismissBtn: 'Got it',
    coachMessageStartFocusBtn: 'Start Studying Now',
    coachMessagesInboxTitle: 'Admin Reminders',
    coachNewMsgNotifTitle: 'New Study Reminder',
    liveCheckInBtn: 'Live Cam/Mic',
    liveCheckInModalTitle: 'Live Study Check-In (With Consent)',
    liveCheckInSubtitle:
      'Send a one-time session request. Once the learner approves, you control viewing their camera or audio.',
    liveStartRequestBtn: 'Request Live Check-In',
    liveWaitingConsentText:
      'Waiting for the learner to approve camera/mic sharing on their device...',
    liveDeclinedText: 'The learner declined this live check-in request.',
    liveEndedText: 'Live check-in session has ended.',
    liveEndSessionBtn: 'End Check-In',
    liveCamOnLabel: 'Camera: On',
    liveCamOffLabel: 'Camera: Paused',
    liveMicOnLabel: 'Audio: On',
    liveMicOffLabel: 'Audio: Muted',
    liveAudioOnlyNotice: 'Learner chose Audio-Only for this session.',
    liveConnectingStreamText: 'Connecting encrypted live video/audio stream...',
    liveConsentModalTitle: 'Live Study Check-In Request',
    liveConsentModalDesc:
      'is requesting a live study check-in. Choose whether to share your camera & mic or audio only. You can stop sharing at any time.',
    liveApproveCamMicBtn: 'Approve — Camera & Mic',
    liveApproveAudioOnlyBtn: 'Approve — Audio Only',
    liveDeclineBtn: 'Decline',
    livePermissionDeniedError:
      'Camera or microphone permission was denied by your browser/device. Allow access and try again.',
    liveActiveBannerCamMic: 'Live Check-In Active — Camera & Mic are being shared with Admin',
    liveActiveBannerAudioOnly: 'Live Check-In Active — Microphone audio is being shared with Admin',
    liveStopSharingBtn: 'Stop Sharing Now',
    liveAdminPausedMediaHint: 'Paused by Admin right now',
    liveTapToUnmuteBtn: 'Tap to Enable Audio',
    liveConnectedLabel: 'Connected',
    liveUrgentAlertBadge: 'Urgent Live Request — Camera/Audio Requested Now',
    liveUrgentNotifTitle: 'Live Camera Check-In Request!',
    liveUrgentNotifBodyPrefix:
      'is requesting to check in with camera & audio right now. Tap to respond.',
    liveRingingActiveLabel: 'Alert sound active',
    liveMuteRingBtn: 'Mute Ring',
    liveUnmuteRingBtn: 'Play Alert Sound',
    liveNoConnectedLearners: 'No signed-in students connected yet',
    adminMinutesBtn: 'Exact Minutes',
    adminMinutesTitle: 'Exact Study Minutes Report',
    adminMinutesSubtitle:
      'Only visible to your verified UID. Shows exact minutes today, this week, all-time total, and individual session logs per learner.',
    adminMinutesSearchPlaceholder: 'Search learner by name...',
    adminMinutesTodayCol: 'Today (Exact)',
    adminMinutesWeekCol: 'This Week',
    adminMinutesTotalCol: 'All-Time Exact',
    adminMinutesLastActiveNote: 'Last active',
    adminMinutesKpiStudents: 'Total Learners',
    adminMinutesKpiActiveNow: 'Studying Now',
    adminMinutesKpiTodayTotal: 'Group Mins Today',
    adminViewSessionsBtn: 'Sessions',
    adminHideSessionsBtn: 'Hide',
    adminSessionsForPrefix: 'Logged sessions for',
    adminSessionsEmpty: 'No logged study sessions found for this learner yet.',
    adminSessionsLoading: 'Loading exact sessions...',
    adminMinutesNoMatches: 'No learners match your search.',
    adminEditStarsBtn: 'Edit Stars / Mins',
    adminStarsInputLabel: 'Total Stars',
    adminTodayMinsInputLabel: 'Today (mins)',
    adminWeekMinsInputLabel: 'This Week (mins)',
    adminTotalMinsInputLabel: 'All-Time (mins)',
    adminSaveStarsBtn: 'Save Changes',
    adminStarsUpdatedToast: 'Learner stars & minutes saved permanently',
    studentEnableNotifBanner:
      'Enable notifications so you hear loud alerts when the supervisor calls you live:',
    microTasksHeading: 'Session Checklist',
    microTaskPlaceholder: 'Add a quick task for this session...',
    microTaskAddBtn: 'Add',
    microTaskClearDoneBtn: 'Clear done',
    sessionCompleteBannerTitle: 'Session Complete!',
    sessionCompleteBannerDesc: 'Great focus block. Take a short 5-minute reset or jump straight into your next subject.',
    takeFiveBreakBtn: 'Start 5m Break',
    dismissBannerBtn: 'Dismiss',
    cheerBtnLabel: 'Cheer',
    cheeredBadgeLabel: 'Cheered today',
    cheersTodayCount: 'cheers today',
    cheerSentToast: 'Encouragement sent to',
    cheerReceivedToastSuffix: 'cheered you on!',
    cheerFireLabel: 'Keep going',
    cheerClapLabel: 'Great focus',
    cheerStarLabel: 'Star effort',
    scholarRankHeading: 'Scholar Rank',
    nextRankPrefix: 'Next rank in',
    maxRankReached: 'Top rank reached!',
    milestonesTitle: 'Study Milestones',
    milestonesSubtitle: 'Real achievements unlocked automatically as you build study hours and streaks.',
    milestoneUnlockedLabel: 'Unlocked',
    breakPageTitle: 'Break Lounge',
    breakPageSubtitle: 'Step back, recharge for a few minutes, and jump straight into Spotify, TikTok, YouTube, and your favorite entertainment platforms.',
    breakAppsTitle: 'Entertainment & Break Platforms',
    breakAppsSubtitle: 'Tap any platform below to open it directly in a new tab or app.',
    breakFilterAll: 'All Platforms',
    breakFilterVideo: 'Video & Shows',
    breakFilterMusic: 'Music & Podcasts',
    breakFilterSocial: 'Social & Chat',
    breakTiktokTitle: 'TikTok',
    breakTiktokDesc: 'Watch quick, fun clips while taking a short breather between study blocks.',
    breakTiktokBtn: 'Open TikTok',
    breakYoutubeTitle: 'YouTube',
    breakYoutubeDesc: 'Watch a light video, music mix, or quick explanation during your break.',
    breakYoutubeBtn: 'Open YouTube',
    breakTimerTitle: 'Break Countdown',
    breakTimerSubtitle: 'Set a short break timer so you always come back fresh on time.',
    breakStartBtn: 'Start Break',
    breakPauseBtn: 'Pause',
    breakResetBtn: 'Reset',
    breakDoneToast: 'Break finished! Ready for your next focus session.',
    breakBackToStudyBtn: 'Back to Focus Timer',
  },
  ar: {
    brandTitle: 'تحدي المذاكرة أستر',
    navArena: 'ساحة التركيز',
    navUniverse: 'كون أستر',
    navExpansion: 'عالم أستر',
    navSubjects: 'المواد الدراسية',
    navChallenges: 'التحديات',
    navBreak: 'قسم الراحة',
    navHistory: 'المجتمع والسجل',
    navCoach: 'المساعد الذكي',
    signInBtn: 'اتصال بالسحابة',
    signOutBtn: 'تسجيل الخروج',
    localGuestLabel: 'وضع محلي',
    cloudSyncedLabel: 'متزامن سحابياً',
    heroTitle: 'حوّل ساعات مذاكرتك اليومية إلى إنجازات ملموسة.',
    heroSubtitle:
      'ابدأ جلسات تركيز عميق، تابع إنهاء الدروس في كل مادة، وذاكر مع بقية الطلاب المتصلين لحظة بلحظة.',
    dailyGoalLabel: 'الهدف اليومي',
    todayProgress: 'مذاكرة اليوم',
    currentStreak: 'سلسلة الأيام',
    totalFocus: 'إجمالي التركيز',
    asterStars: 'نجوم أستر',
    daysUnit: 'يوم',
    hoursUnit: 'ساعة',
    minsUnit: 'دقيقة',
    starsUnit: 'نجمة',
    focusArenaTitle: 'مؤقت التركيز النجمي',
    modePomodoro: '25 د بومودورو',
    modeDeep: '50 د تركيز عميق',
    modeSprint: '90 د سباق امتحان',
    mode115: '115 د جلسة مكثفة',
    modeBreak: '5 د راحة',
    customMinutes: 'مدة مخصصة',
    selectSubject: 'المادة الحالية',
    sessionGoalPlaceholder: 'ما الدرس أو التمرين الذي ستنهيه في هذه الجلسة؟',
    startBtn: 'ابدأ الجلسة',
    pauseBtn: 'إيقاف مؤقت',
    resumeBtn: 'استكمال',
    resetBtn: 'إعادة ضبط',
    finishAndLogBtn: 'إنهاء وتسجيل',
    finishHalfwayLockedLabel: 'يُفتح بعد نص الوقت — متبقي:',
    finishHalfwayReadyHint: 'تم اجتياز نص الوقت — يمكنك الإنهاء والتسجيل الآن',
    soundChime: 'تنبيه صوتي عند الانتهاء',
    subjectsTitle: 'المواد والفصول',
    addSubjectBtn: 'إضافة مادة',
    subjectNameLabel: 'اسم المادة',
    subjectCategoryLabel: 'الشعبة / القسم',
    weeklyTargetLabel: 'الهدف الأسبوعي (دقيقة)',
    topicsTotalLabel: 'عدد الفصول / الدروس',
    colorLabel: 'لون التمييز',
    saveBtn: 'حفظ',
    cancelBtn: 'إلغاء',
    deleteBtn: 'حذف',
    chaptersDone: 'فصول',
    studyNowBtn: 'ذاكر الآن',
    challengesTitle: 'تحدياتك الشخصية',
    addChallengeBtn: 'تحدي شخصي جديد',
    challengeTitleLabel: 'عنوان التحدي',
    metricTypeLabel: 'نوع القياس',
    metricMinutes: 'دقائق تركيز',
    metricSessions: 'عدد الجلسات',
    metricStreak: 'أيام متتالية',
    targetValueLabel: 'القيمة المستهدفة',
    dueDateLabel: 'تاريخ الانتهاء',
    statusActive: 'نشط',
    statusCompleted: 'مكتمل',
    autoProgressNote: 'يُنجز تلقائيًا مع جلسات المذاكرة',
    autoRewardNote: 'مكافأة تلقائية عند الإنجاز',
    historyTitle: 'سجل جلسات المذاكرة',
    sessionsCountLabel: 'جلسة',
    searchSessionsPlaceholder: 'ابحث في الملاحظات أو المواد...',
    allSubjects: 'كل المواد',
    weeklyCadenceTitle: 'إيقاع المذاكرة لآخر 7 أيام',
    leaderboardTitle: 'لوحة الصدارة الجماعية',
    leaderboardSubtitle: 'ترتيب مباشر لجميع الطلاب المتصلين على المنصة.',
    joinLeaderboardBtn: 'تحديث ترتيبي',
    editDailyGoal: 'الهدف اليومي (دقيقة)',
    noSubjectsEmpty: 'لا توجد مواد بعد. أضف مادتك الأولى لبدء متابعة الدروس وساعات التركيز.',
    noSessionsEmpty: 'لم يتم تسجيل جلسات بعد. أكمل جلسة تركيز من المؤقت لتسجيل تقدمك هنا.',
    noChallengesEmpty: 'لا توجد تحديات شخصية حالياً. أنشئ تحدياً جديداً لكسب نجوم الإنجاز.',
    rankCol: 'المركز',
    learnerCol: 'الطالب',
    streakCol: 'السلسلة',
    focusTimeCol: 'إجمالي الوقت',
    starsCol: 'النجوم',
    sessionCompletedToast: 'تم تسجيل الجلسة',
    challengeCompletedToast: 'تم إتمام التحدي',
    signedInBanner: 'متصل بالسحابة',
    guestBanner: 'وضع محلي مؤقت. أدخل اسمك واتصل بالسحابة للحفظ والربط مع الجميع.',
    dailyGoalUpdated: 'تم تحديث الهدف اليومي',
    durationMinutesLabel: 'المدة (بالدقائق)',
    studyDateLabel: 'تاريخ المذاكرة',
    goalNoteLabel: 'ملاحظات الجلسة',
    youBadge: 'أنت',
    downloadFiles: 'تحميل (.zip)',
    resetProgressBtn: 'تصفير النجوم والتركيز (البدء من 0)',
    confirmResetBtn: 'تأكيد التصفير',
    progressResetToast: 'تم تصفير نجوم أستر وإجمالي التركيز إلى 0',
    restoreProgressBtn: 'استرجاع نجومك',
    restoreProgressToast: 'تم استرجاع نجومك وساعاتك وأيامك وكل بياناتك بنجاح!',
    onboardingTitle: 'اكتب اسمك وافتح لوحة المذاكرة السحابية فوراً',
    onboardingSubtitle:
      'تُحفظ موادك وساعات تركيزك ونجومك على السحابة تلقائياً، وترتبط مباشرة مع كل الطلاب المشاركين في التحدي.',
    yourNameLabel: 'اسمك في التحدي',
    yourNamePlaceholder: 'مثال: حمزة، سارة، عمر...',
    enterCloudDashboardBtn: 'حفظ الاسم والدخول للداشبورد السحابي',
    previewOfflineBtn: 'معاينة محلية بدون اتصال سحابي',
    editNameBtn: 'تعديل الاسم',
    nameUpdatedToast: 'تم تحديث الاسم على السحابة',
    liveStudyHallTitle: 'قاعة المذاكرة المباشرة',
    liveStudyHallSubtitle: 'الطلاب المتصلون الآن وما يذاكرونه في هذه اللحظة.',
    statusFocusing: 'يذاكر الآن',
    statusIdle: 'في القاعة',
    noPeersYet: 'اتصل بالسحابة لرؤية الطلاب المشاركين والمذاكرة معهم مباشرة.',
    communityChallengesTitle: 'تحديات جماعية مشتركة',
    communityChallengesSubtitle: 'تحديات يشارك فيها جميع الطلاب وتُجمع فيها دقائق التركيز معاً.',
    newCommunityChallengeBtn: 'إنشاء تحدي جماعي',
    joinChallengeBtn: 'انضم للتحدي',
    joinedLabel: 'مشارك',
    participantsLabel: 'طالب',
    createdByLabel: 'بواسطة',
    signInToConnectPrompt: 'اتصل بالسحابة للانضمام للتحديات الجماعية والظهور في قاعة المذاكرة.',
    learnersConnectedCount: 'طلاب متصلين',
    cloudLoadingText: 'جاري مزامنة لوحة المذاكرة السحابية...',
    cloudErrorBanner: 'تعذر الاتصال بالسحابة حالياً.',
    retryCloudBtn: 'إعادة المحاولة',
    popupBlockedHint: 'لم يكتمل تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة (Popups) لهذا الموقع والمحاولة مجدداً.',
    inAppBrowserNotice:
      'أنت فاتح الموقع من متصفح داخل تطبيق (مثل واتساب أو ماسنجر)، وده بيمنع تسجيل الدخول بحساب جوجل. اضغط على القائمة واختر "فتح في Chrome" أو "فتح في Safari".',
    signInCancelledHint: 'تم إغلاق نافذة تسجيل الدخول قبل ما تكمل. جرّب تضغط على الزر تاني.',
    networkErrorHint: 'الاتصال بالإنترنت اتقطع أثناء تسجيل الدخول. اتأكد من الشبكة وحاول تاني.',
    unauthorizedDomainHint:
      'الرابط ده مش مسموح فيه تسجيل الدخول. اتأكد إنك فاتح رابط النشر (ais-pre-...) في متصفح Chrome أو Safari.',
    operationFailedToast: 'تعذر الحفظ على السحابة. يرجى المحاولة مجدداً.',
    starsPerHourNote: '20 نجمة + 500 XP / ساعة',
    minsToNextTenStars: 'دقيقة لـ +20 نجمة و +500 XP',
    quotaExceededToast: 'تم الوصول للحد اليومي المجاني للسحابة، وسيتم تجديده تلقائياً عند منتصف الليل بتوقيت المحيط الهادئ.',
    alertsOnBtn: 'التنبيهات مفعّلة',
    enableAlertsBtn: 'تفعيل التنبيهات',
    alertsEnabledToast: 'تم تفعيل التنبيهات! سيصلك إشعار عند انتهاء المؤقت حتى لو خرجت من المتصفح.',
    alertsBlockedToast: 'الإشعارات محظورة من إعدادات المتصفح. اسمح بها لتصلك تنبيهات الخلفية.',
    timerDoneNotifTitle: 'انتهت جلسة المذاكرة!',
    activitiesPageTitle: 'الأنشطة والتحفيزات',
    activitiesPageSubtitle:
      'أنشطة تركيز موجهة، تمرين تنفس لتصفية الذهن، وتحفيزات مبنية على تقدمك الفعلي.',
    dailyMotivationHeading: 'رسالة تحفيز',
    nextMotivationBtn: 'تحفيز آخر',
    momentumHeading: 'زخم إنجازك الحالي',
    goalAchievedMsg: 'أتممت هدفك اليومي بنجاح! استمر في الحفاظ على سلسلتك.',
    minsLeftForGoalMsg: 'دقيقة متبقية لإتمام هدفك اليومي',
    breathingTitle: 'تمرين تنفس 4-7-8 للتركيز',
    breathingSubtitle: 'هدّئ ذهنك وقلّل التوتر قبل جلسة مذاكرة طويلة أو أثناء الاستراحة.',
    breathingStartBtn: 'ابدأ التمرين',
    breathingStopBtn: 'إيقاف',
    breathingInhale: 'شهيق هادئ',
    breathingHold: 'احبس النفس',
    breathingExhale: 'زفير طويل',
    breathingReady: 'جاهز',
    breathingCyclesLabel: 'دورات مكتملة',
    quickActivitiesTitle: 'أنشطة مذاكرة سريعة',
    quickActivitiesSubtitle:
      'اختر نشاطاً ليبدأ فوراً داخل مؤقت التركيز مع احتساب الدقائق والنجوم الفعلية.',
    launchActivityBtn: 'ابدأ في المؤقت',
    activityLoadedToast: 'تم بدء النشاط في مؤقت التركيز',
    dailyChecklistTitle: 'عادات النشاط والاستعداد اليومي',
    dailyChecklistSubtitle: 'خطوات بسيطة لتجديد النشاط والتركيز تتجدد تلقائياً كل يوم.',
    checklistDoneLabel: 'مكتملة اليوم',
    nearSixtyBannerPrefix: 'عاش! قربت تخلص 60 دقيقة — باقي',
    nearSixtyBannerSuffix: 'دقيقة وتاخد +20 نجمة أستر و +500 XP',
    nearSixtyNotifTitle: 'عاش! قربت تخلص 60 دقيقة',
    crossedSixtyMinsToast:
      'عاش يا بطل! أتممت 60 دقيقة (+20 نجمة أستر و +500 XP بانتظارك عند إنهاء الجلسة)',
    halfwayNotifTitle: 'عاش! وصلت لنص الوقت',
    halfwayMotivationPrefix: 'عاش! وصلت لنص الوقت — فاضل',
    halfwayMotivationSuffix: 'دقيقة وتخلص الجلسة',
    rankOneTitle: 'مبروك! طلعت الأول على الداشبورد',
    rankOneSubtitle:
      'مذاكرتك واجتهادك وصلوك للمركز الأول على لوحة الصدارة. استمر وحافظ على الصدارة!',
    rankOneBadge: 'المركز الأول على الداشبورد',
    rankOneDismissBtn: 'كمّل مذاكرة',
    weeklyChampionTitle: 'بطل الأسبوع وجدول الفائزين',
    weeklyChampionSubtitle:
      'أكثر طالب يذاكر دقائق طول الأسبوع يفوز بمكافأة +10 نجوم أستر عند انتهاء الأسبوع.',
    thisWeekStandingsTitle: 'ترتيب هذا الأسبوع',
    weeklyWinnersTableTitle: 'جدول فائزي الأسابيع (+10 نجوم)',
    weekCol: 'الأسبوع',
    winnerCol: 'الفائز بالأسبوع',
    weeklyMinutesCol: 'دقائق المذاكرة',
    weeklyRewardCol: 'المكافأة',
    weeklyStatusCol: 'الحالة',
    weeklyClaimedLabel: 'تمت الإضافة',
    weeklyPendingLabel: 'بانتظار الاستلام',
    noWeeklyScoresEmpty:
      'أنهِ جلسة تركيز هذا الأسبوع لتدخل في سباق بطل الأسبوع.',
    noWeeklyWinnersEmpty:
      'لا يوجد فائزون من أسابيع منتهية بعد. أول فائز بـ +10 نجوم سيظهر بعد انتهاء هذا الأسبوع.',
    weeklyWinnerRewardToast:
      'مبروك! فزت ببطولة الأسبوع وحصلت على +10 نجوم أستر!',
    adminOnlyBadge: 'خاص بحسابك (UID) فقط',
    adminPrivateNote:
      'هذه اللوحة تظهر وتعمل فقط لحسابك المحدد (UID: cjGLIQf5S2SwmpkUO9TYMj5sQHu2) ولا يراها أو يقدر يبعت منها أي مستخدم آخر.',
    adminOpenPanelBtn: 'مراسلة طالب',
    adminMessageBtn: 'مراسلة',
    adminModalTitle: 'إرسال تنبيه مذاكرة خاص لطالب',
    adminRecipientSelectLabel: 'اختر الطالب',
    adminMessagePlaceholder: 'اكتب رسالتك للطالب (مثلاً: ذاكر دلوقتي وابدأ جلسة)...',
    adminQuickPresetsLabel: 'رسائل سريعة جاهزة',
    adminSendBtn: 'إرسال للطالب',
    adminSentToast: 'تم إرسال الرسالة إلى',
    adminSentHistoryTitle: 'سجل رسائلك المرسلة',
    adminNoSentMessages: 'لم ترسل أي رسائل بعد.',
    adminReadBadge: 'تمت القراءة',
    adminUnreadBadge: 'لم تُقرأ بعد',
    coachMessageTitle: 'رسالة من المشرف',
    coachMessageDismissBtn: 'تم، فهمت',
    coachMessageStartFocusBtn: 'ابدأ المذاكرة الآن',
    coachMessagesInboxTitle: 'رسائل المشرف',
    coachNewMsgNotifTitle: 'رسالة جديدة من المشرف',
    liveCheckInBtn: 'كاميرا/صوت لايف',
    liveCheckInModalTitle: 'متابعة المذاكرة لايف (بموافقة الطالب)',
    liveCheckInSubtitle:
      'أرسل طلب متابعة للطالب؛ وبمجرد موافقته مرة واحدة للجلسة تقدر تتحكم في فتح أو إغلاق الكاميرا والصوت.',
    liveStartRequestBtn: 'إرسال طلب متابعة لايف',
    liveWaitingConsentText:
      'في انتظار موافقة الطالب على فتح الكاميرا والصوت من جهازه...',
    liveDeclinedText: 'رفض الطالب طلب المتابعة المباشرة.',
    liveEndedText: 'تم إنهاء جلسة المتابعة المباشرة.',
    liveEndSessionBtn: 'إنهاء المتابعة',
    liveCamOnLabel: 'الكاميرا: مفعّلة',
    liveCamOffLabel: 'الكاميرا: متوقفة',
    liveMicOnLabel: 'الصوت: مفتوح',
    liveMicOffLabel: 'الصوت: مكتوم',
    liveAudioOnlyNotice: 'اختار الطالب مشاركة الصوت فقط في هذه الجلسة.',
    liveConnectingStreamText: 'جاري ربط البث المباشر بالصوت والصورة...',
    liveConsentModalTitle: 'طلب متابعة مذاكرة مباشر',
    liveConsentModalDesc:
      'يطلب متابعتك أثناء المذاكرة لايف. اختر الموافقة على مشاركة الكاميرا والصوت أو الصوت فقط، ويمكنك الإيقاف في أي لحظة.',
    liveApproveCamMicBtn: 'موافق — كاميرا وصوت',
    liveApproveAudioOnlyBtn: 'موافق — صوت فقط',
    liveDeclineBtn: 'رفض',
    livePermissionDeniedError:
      'المتصفح أو الجهاز منع الوصول للكاميرا أو الميكروفون. اسمح بالإذن وحاول تاني.',
    liveActiveBannerCamMic: 'البث المباشر شغال — الكاميرا والصوت مشاركان مع المشرف',
    liveActiveBannerAudioOnly: 'البث المباشر شغال — الصوت مشارك مع المشرف',
    liveStopSharingBtn: 'إيقاف البث فوراً',
    liveAdminPausedMediaHint: 'متوقف مؤقتاً من المشرف',
    liveTapToUnmuteBtn: 'اضغط هنا لتشغيل الصوت',
    liveConnectedLabel: 'متصل',
    liveUrgentAlertBadge: 'تنبيه عاجل — مطلوب فتح الكاميرا والصوت الآن!',
    liveUrgentNotifTitle: 'طلب فتح الكاميرا والمذاكرة لايف الآن!',
    liveUrgentNotifBodyPrefix:
      'يطلب متابعتك الآن بالكاميرا والصوت. اضغط للرد فوراً.',
    liveRingingActiveLabel: 'صوت التنبيه يعمل',
    liveMuteRingBtn: 'كتم صوت الرنين',
    liveUnmuteRingBtn: 'تشغيل صوت التنبيه',
    liveNoConnectedLearners: 'لا يوجد طلاب متصلون بالحساب السحابي حالياً',
    adminMinutesBtn: 'دقائق الطلاب',
    adminMinutesTitle: 'تقرير دقائق المذاكرة الدقيقة',
    adminMinutesSubtitle:
      'هذا التقرير خاص بحسابك (UID) فقط. يعرض عدد الدقائق بالظبط لكل طالب اليوم، هذا الأسبوع، الإجمالي الكلي، وسجل جلساته.',
    adminMinutesSearchPlaceholder: 'ابحث عن اسم الطالب...',
    adminMinutesTodayCol: 'اليوم (بالظبط)',
    adminMinutesWeekCol: 'هذا الأسبوع',
    adminMinutesTotalCol: 'الإجمالي بالظبط',
    adminMinutesLastActiveNote: 'آخر نشاط',
    adminMinutesKpiStudents: 'إجمالي الطلاب',
    adminMinutesKpiActiveNow: 'يذاكرون الآن',
    adminMinutesKpiTodayTotal: 'دقائق المجموعة اليوم',
    adminViewSessionsBtn: 'الجلسات',
    adminHideSessionsBtn: 'إخفاء',
    adminSessionsForPrefix: 'سجل جلسات المذاكرة للطالب',
    adminSessionsEmpty: 'لا توجد جلسات مذاكرة مسجلة لهذا الطالب بعد.',
    adminSessionsLoading: 'جاري تحميل الجلسات الدقيقة...',
    adminMinutesNoMatches: 'لا يوجد طلاب مطابقون للبحث.',
    adminEditStarsBtn: 'تعديل النجوم والدقائق',
    adminStarsInputLabel: 'إجمالي النجوم',
    adminTodayMinsInputLabel: 'دقائق اليوم',
    adminWeekMinsInputLabel: 'دقائق هذا الأسبوع',
    adminTotalMinsInputLabel: 'إجمالي الدقائق',
    adminSaveStarsBtn: 'حفظ التعديلات',
    adminStarsUpdatedToast: 'تم حفظ النجوم والدقائق في حساب الطالب بشكل دائم',
    studentEnableNotifBanner:
      'فعّل الإشعارات عشان يوصلك تنبيه بصوت عالي وقت طلب الكاميرا أو الصوت:',
    microTasksHeading: 'مهام هذه الجلسة',
    microTaskPlaceholder: 'اكتب مهمة سريعة تنجزها أثناء الجلسة...',
    microTaskAddBtn: 'إضافة',
    microTaskClearDoneBtn: 'مسح المكتمل',
    sessionCompleteBannerTitle: 'عاش! أنهيت الجلسة بنجاح',
    sessionCompleteBannerDesc: 'إنجاز ممتاز. خُد راحة سريعة 5 دقائق لتجديد تركيزك أو ابدأ مادة جديدة.',
    takeFiveBreakBtn: 'ابدأ راحة 5 دقائق',
    dismissBannerBtn: 'إغلاق',
    cheerBtnLabel: 'شجّع',
    cheeredBadgeLabel: 'شجّعته اليوم',
    cheersTodayCount: 'تشجيع اليوم',
    cheerSentToast: 'تم إرسال تشجيعك إلى',
    cheerReceivedToastSuffix: 'أرسل لك تشجيعاً الآن!',
    cheerFireLabel: 'عاش استمر',
    cheerClapLabel: 'تركيز بطل',
    cheerStarLabel: 'نجم اليوم',
    scholarRankHeading: 'رتبتك الدراسية',
    nextRankPrefix: 'باقي للرتبة التالية',
    maxRankReached: 'وصلت لأعلى رتبة!',
    milestonesTitle: 'أوسمة وإنجازات المذاكرة',
    milestonesSubtitle: 'تُفتح هذه الإنجازات تلقائياً مع ساعات تركيزك واستمراريتك الفعلية.',
    milestoneUnlockedLabel: 'تم الفتح',
    breakPageTitle: 'قسم الراحة',
    breakPageSubtitle: 'فصل قصير لتجديد طاقتك بين جلسات المذاكرة مع دخول مباشر إلى سبوتيفاي، تيك توك، يوتيوب، وأشهر منصات الترفيه.',
    breakAppsTitle: 'منصات الترفيه ووقت الراحة',
    breakAppsSubtitle: 'اضغط على أي منصة لتفتح معك مباشرة في الحال.',
    breakFilterAll: 'الكل',
    breakFilterVideo: 'فيديو ومسلسلات',
    breakFilterMusic: 'موسيقى وبودكاست',
    breakFilterSocial: 'سوشيال وشات',
    breakTiktokTitle: 'تيك توك (TikTok)',
    breakTiktokDesc: 'شاهد مقاطع سريعة وافصل ذهنك شوية قبل ما ترجع للمذاكرة.',
    breakTiktokBtn: 'افتح تيك توك',
    breakYoutubeTitle: 'يوتيوب (YouTube)',
    breakYoutubeDesc: 'شاهد فيديو خفيف أو ملخص سريع أثناء وقت راحتك.',
    breakYoutubeBtn: 'افتح يوتيوب',
    breakTimerTitle: 'مؤقت الراحة',
    breakTimerSubtitle: 'حدّد مدة استراحتك (5 أو 10 أو 15 دقيقة) حتى ينبّهك عند انتهائها.',
    breakStartBtn: 'ابدأ الراحة',
    breakPauseBtn: 'إيقاف مؤقت',
    breakResetBtn: 'إعادة ضبط',
    breakDoneToast: 'انتهى وقت الراحة! يلا نرجع نكمّل مذاكرة.',
    breakBackToStudyBtn: 'العودة لساحة التركيز',
  },
};
