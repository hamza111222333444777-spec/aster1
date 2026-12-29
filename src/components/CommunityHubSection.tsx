import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  LogOut,
  MessageCircle,
  Play,
  Plus,
  Send,
  Swords,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  CommunitySubTab,
  DirectMessage,
  FriendChallenge,
  GroupRoomMember,
  GroupRoomMessage,
  GroupStudyRoom,
  Lang,
  LeaderboardEntry,
  StudyRoomEntry,
} from '../types';
import { getFutureDateString } from '../services/studyStore';

interface PeerOption {
  uid: string;
  displayName: string;
  isFocusing: boolean;
}

interface CommunityHubSectionProps {
  lang: Lang;
  isSignedIn: boolean;
  isAdmin: boolean;
  currentUid: string;
  activeSubTab: CommunitySubTab;
  onChangeSubTab: (tab: CommunitySubTab) => void;
  studyRooms: StudyRoomEntry[];
  leaderboard: LeaderboardEntry[];
  groupRooms: GroupStudyRoom[];
  activeGroupRoomId: string;
  onSelectGroupRoom: (roomId: string) => void;
  activeRoomMembers: GroupRoomMember[];
  activeRoomMessages: GroupRoomMessage[];
  onCreateGroupRoom: (input: {
    title: string;
    subjectTag: string;
    targetMinutes: number;
  }) => Promise<void> | void;
  onJoinGroupRoom: (roomId: string) => Promise<void> | void;
  onLeaveGroupRoom: (roomId: string) => Promise<void> | void;
  onArchiveGroupRoom: (roomId: string) => Promise<void> | void;
  onSendGroupRoomMessage: (roomId: string, text: string) => Promise<void> | void;
  onStartFocusingInRoom: () => void;
  directMessages: DirectMessage[];
  selectedDmPeerUid: string;
  onSelectDmPeer: (uid: string) => void;
  onSendDirectMessage: (
    recipientUid: string,
    recipientName: string,
    message: string
  ) => Promise<void> | void;
  onMarkDirectMessageRead: (messageId: string) => Promise<void> | void;
  friendChallenges: FriendChallenge[];
  onCreateFriendChallenge: (input: {
    opponentUid: string;
    opponentName: string;
    title: string;
    metricType: 'minutes' | 'sessions';
    targetValue: number;
    dueDate: string;
  }) => Promise<void> | void;
  onRespondFriendChallenge: (
    challengeId: string,
    decision: 'active' | 'declined'
  ) => Promise<void> | void;
  onDeleteFriendChallenge: (challengeId: string) => Promise<void> | void;
}

function getTsMs(ts: unknown): number {
  if (ts && typeof ts === 'object' && 'toMillis' in ts) {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return 0;
}

export function CommunityHubSection({
  lang,
  isSignedIn,
  isAdmin,
  currentUid,
  activeSubTab,
  onChangeSubTab,
  studyRooms,
  leaderboard,
  groupRooms,
  activeGroupRoomId,
  onSelectGroupRoom,
  activeRoomMembers,
  activeRoomMessages,
  onCreateGroupRoom,
  onJoinGroupRoom,
  onLeaveGroupRoom,
  onArchiveGroupRoom,
  onSendGroupRoomMessage,
  onStartFocusingInRoom,
  directMessages,
  selectedDmPeerUid,
  onSelectDmPeer,
  onSendDirectMessage,
  onMarkDirectMessageRead,
  friendChallenges,
  onCreateFriendChallenge,
  onRespondFriendChallenge,
  onDeleteFriendChallenge,
}: CommunityHubSectionProps) {
  const ar = lang === 'ar';

  // Build deduplicated list of classmates (excluding self)
  const peerOptions = useMemo<PeerOption[]>(() => {
    const map = new Map<string, PeerOption>();
    for (const r of studyRooms) {
      if (r.uid === currentUid) continue;
      map.set(r.uid, {
        uid: r.uid,
        displayName: r.displayName,
        isFocusing: r.status === 'focusing',
      });
    }
    for (const lb of leaderboard) {
      if (lb.uid === currentUid) continue;
      if (!map.has(lb.uid)) {
        map.set(lb.uid, {
          uid: lb.uid,
          displayName: lb.displayName,
          isFocusing: false,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.isFocusing !== b.isFocusing) return a.isFocusing ? -1 : 1;
      return a.displayName.localeCompare(b.displayName);
    });
  }, [studyRooms, leaderboard, currentUid]);

  // --- Group Room Create State ---
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomTitle, setRoomTitle] = useState('');
  const [roomSubject, setRoomSubject] = useState('');
  const [roomTargetMins, setRoomTargetMins] = useState('60');
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomChatText, setRoomChatText] = useState('');

  // --- Direct Messages State ---
  const [dmDraft, setDmDraft] = useState('');
  const [dmBusy, setDmBusy] = useState(false);

  // --- Friend Challenge Form State ---
  const [showFriendForm, setShowFriendForm] = useState(false);
  const [opponentUid, setOpponentUid] = useState('');
  const [chalTitle, setChalTitle] = useState('');
  const [chalMetric, setChalMetric] = useState<'minutes' | 'sessions'>('minutes');
  const [chalTarget, setChalTarget] = useState('120');
  const [chalDueDate, setChalDueDate] = useState(getFutureDateString(3));
  const [chalBusy, setChalBusy] = useState(false);

  const unreadDmCount = useMemo(
    () =>
      directMessages.filter(
        (m) => m.recipientUid === currentUid && !m.read
      ).length,
    [directMessages, currentUid]
  );

  const pendingChallengeCount = useMemo(
    () =>
      friendChallenges.filter(
        (c) => c.opponentUid === currentUid && c.status === 'pending'
      ).length,
    [friendChallenges, currentUid]
  );

  const unreadByPeer = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of directMessages) {
      if (m.recipientUid === currentUid && !m.read) {
        counts[m.senderUid] = (counts[m.senderUid] || 0) + 1;
      }
    }
    return counts;
  }, [directMessages, currentUid]);

  const effectiveDmPeerUid = selectedDmPeerUid || peerOptions[0]?.uid || '';
  const effectiveDmPeerName =
    peerOptions.find((p) => p.uid === effectiveDmPeerUid)?.displayName ||
    directMessages.find((m) => m.senderUid === effectiveDmPeerUid)?.senderName ||
    directMessages.find((m) => m.recipientUid === effectiveDmPeerUid)?.recipientName ||
    '';

  const conversation = useMemo(
    () =>
      directMessages
        .filter(
          (m) =>
            (m.senderUid === currentUid && m.recipientUid === effectiveDmPeerUid) ||
            (m.senderUid === effectiveDmPeerUid && m.recipientUid === currentUid)
        )
        .sort((a, b) => getTsMs(a.createdAt) - getTsMs(b.createdAt)),
    [directMessages, currentUid, effectiveDmPeerUid]
  );

  const unreadInActiveThread = useMemo(
    () =>
      conversation.filter(
        (m) => m.recipientUid === currentUid && !m.read
      ),
    [conversation, currentUid]
  );

  const activeGroupRoom = useMemo(
    () => groupRooms.find((r) => r.id === activeGroupRoomId) || null,
    [groupRooms, activeGroupRoomId]
  );

  const isMemberOfActiveRoom = useMemo(
    () => activeRoomMembers.some((m) => m.uid === currentUid),
    [activeRoomMembers, currentUid]
  );

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomTitle.trim() || roomBusy) return;
    setRoomBusy(true);
    try {
      await onCreateGroupRoom({
        title: roomTitle.trim().slice(0, 80),
        subjectTag: (roomSubject.trim() || (ar ? 'عام' : 'General')).slice(0, 50),
        targetMinutes: Math.min(
          480,
          Math.max(15, parseInt(roomTargetMins, 10) || 60)
        ),
      });
      setRoomTitle('');
      setRoomSubject('');
      setRoomTargetMins('60');
      setShowRoomForm(false);
    } finally {
      setRoomBusy(false);
    }
  };

  const handleSendRoomMsg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !activeGroupRoom || !roomChatText.trim() || roomBusy) return;
    const text = roomChatText.trim().slice(0, 300);
    setRoomChatText('');
    setRoomBusy(true);
    try {
      await onSendGroupRoomMessage(activeGroupRoom.id, text);
    } finally {
      setRoomBusy(false);
    }
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !effectiveDmPeerUid || !dmDraft.trim() || dmBusy) return;
    const text = dmDraft.trim().slice(0, 400);
    setDmDraft('');
    setDmBusy(true);
    try {
      await onSendDirectMessage(
        effectiveDmPeerUid,
        effectiveDmPeerName || (ar ? 'طالب' : 'Scholar'),
        text
      );
    } finally {
      setDmBusy(false);
    }
  };

  const handleCreateFriendDuel = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetUid = opponentUid || peerOptions[0]?.uid || '';
    const peer = peerOptions.find((p) => p.uid === targetUid);
    if (!targetUid || !peer || !chalTitle.trim() || chalBusy) return;
    setChalBusy(true);
    try {
      await onCreateFriendChallenge({
        opponentUid: peer.uid,
        opponentName: peer.displayName,
        title: chalTitle.trim().slice(0, 100),
        metricType: chalMetric,
        targetValue: Math.min(10000, Math.max(1, parseInt(chalTarget, 10) || 60)),
        dueDate: chalDueDate,
      });
      setChalTitle('');
      setChalTarget('120');
      setChalDueDate(getFutureDateString(3));
      setShowFriendForm(false);
    } finally {
      setChalBusy(false);
    }
  };

  const statusLabel = (status: FriendChallenge['status']) => {
    if (ar) {
      if (status === 'pending') return 'قيد الانتظار';
      if (status === 'active') return 'نشط الآن';
      if (status === 'completed') return 'مكتمل';
      return 'مرفوض';
    }
    if (status === 'pending') return 'Pending';
    if (status === 'active') return 'Active';
    if (status === 'completed') return 'Completed';
    return 'Declined';
  };

  const subTabs: {
    id: CommunitySubTab;
    label: string;
    icon: typeof Users;
    badge: number;
  }[] = [
    {
      id: 'rooms',
      label: ar ? 'غرف المذاكرة الجماعية' : 'Group Study Rooms',
      icon: Users,
      badge: groupRooms.length,
    },
    {
      id: 'messages',
      label: ar ? 'الرسائل بين الطلاب' : 'Peer Messages',
      icon: MessageCircle,
      badge: unreadDmCount,
    },
    {
      id: 'friends',
      label: ar ? 'تحديات بين الأصدقاء' : 'Friend Duels (1v1)',
      icon: Swords,
      badge: pendingChallengeCount,
    },
  ];

  return (
    <div className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 sm:p-6 space-y-5">
      {/* Header + Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {ar ? 'مركز مجتمع أستر' : 'Aster Community Hub'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {ar
              ? 'غرف مذاكرة جماعية، رسائل مباشرة بين الطلاب، وتحديات ثنائية مع أصحابك'
              : 'Group study rooms, peer-to-peer messages, and 1v1 friend study duels'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                      active
                        ? 'bg-white/25 text-white'
                        : tab.id === 'rooms'
                          ? 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                          : 'bg-rose-500 text-white'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {!isSignedIn ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
          {ar
            ? 'سجّل دخول بحساب Google عشان تدخل الغرف الجماعية وتبعت رسائل وتتحدى أصحابك.'
            : 'Sign in with Google to join group study rooms, message peers, and start 1v1 friend challenges.'}
        </p>
      ) : (
        <>
          {/* === SUB-TAB 1: GROUP STUDY ROOMS === */}
          {activeSubTab === 'rooms' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {ar
                    ? 'ادخل أي غرفة عشان تذاكر مع زمايلك وتتابعوا تركيزكم لحظة بلحظة.'
                    : 'Join any room to study alongside classmates and chat live between blocks.'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowRoomForm((prev) => !prev)}
                  className="aster-btn-pro inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{ar ? 'إنشاء غرفة جديدة' : 'New Study Room'}</span>
                </button>
              </div>

              {showRoomForm && (
                <form
                  onSubmit={(e) => void handleCreateRoom(e)}
                  className="rounded-xl border border-violet-500/30 bg-violet-500/5 dark:bg-violet-500/10 p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                >
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'اسم الغرفة' : 'Room Title'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={roomTitle}
                      onChange={(e) => setRoomTitle(e.target.value)}
                      placeholder={
                        ar
                          ? 'مثال: مراجعة الفيزياء للامتحان'
                          : 'e.g. Physics Exam Sprint'
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'المادة / التخصص' : 'Subject Tag'}
                    </label>
                    <input
                      type="text"
                      maxLength={50}
                      value={roomSubject}
                      onChange={(e) => setRoomSubject(e.target.value)}
                      placeholder={ar ? 'رياضيات' : 'Math'}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'هدف الجلسة (د)' : 'Target (mins)'}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={15}
                        max={480}
                        value={roomTargetMins}
                        onChange={(e) => setRoomTargetMins(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                      />
                      <button
                        type="submit"
                        disabled={roomBusy || !roomTitle.trim()}
                        className="aster-btn-pro px-4 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer shrink-0"
                      >
                        {ar ? 'إنشاء' : 'Create'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              {groupRooms.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {ar
                    ? 'مفيش غرف مفتوحة دلوقتي — أنشئ أول غرفة مذاكرة جماعية!'
                    : 'No open study rooms yet — create the first collaborative room!'}
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Rooms List */}
                  <div className="lg:col-span-5 space-y-3 max-h-[26rem] overflow-y-auto pe-1">
                    {groupRooms.map((room) => {
                      const selected = room.id === activeGroupRoomId;
                      const isCreator = room.creatorId === currentUid;
                      return (
                        <div
                          key={room.id}
                          onClick={() => onSelectGroupRoom(room.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectGroupRoom(room.id);
                            }
                          }}
                          className={`rounded-xl border p-4 cursor-pointer transition-colors space-y-2 ${
                            selected
                              ? 'border-violet-500 bg-violet-500/10'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-violet-500/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                {room.title}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                                {room.subjectTag} · {ar ? 'بواسطة' : 'by'}{' '}
                                {room.creatorName}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono tabular-nums text-cyan-700 dark:text-cyan-400 shrink-0">
                              <Clock className="w-3 h-3" />
                              {room.targetMinutes}
                              {ar ? 'د' : 'm'}
                            </span>
                          </div>
                          {isCreator && (
                            <div className="flex justify-end pt-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void onArchiveGroupRoom(room.id);
                                }}
                                className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                              >
                                {ar ? 'إغلاق الغرفة' : 'Close room'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Active Room Details & Chat */}
                  <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 flex flex-col justify-between gap-4 min-h-[20rem]">
                    {!activeGroupRoom ? (
                      <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                        {ar
                          ? 'اختر غرفة من القائمة عشان تشوف الأعضاء والشات المباشر.'
                          : 'Select a room to view active members and live chat.'}
                      </div>
                    ) : (
                      <>
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                            <div className="min-w-0">
                              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                                {activeGroupRoom.title}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {activeGroupRoom.subjectTag} ·{' '}
                                {activeRoomMembers.length}{' '}
                                {ar ? 'أعضاء في الغرفة' : 'in room'}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {isMemberOfActiveRoom ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={onStartFocusingInRoom}
                                    className="aster-btn-pro inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                                  >
                                    <Play className="w-3 h-3" />
                                    <span>
                                      {ar ? 'ابدأ مذاكرة' : 'Start Focus'}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onLeaveGroupRoom(activeGroupRoom.id)
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                                  >
                                    <LogOut className="w-3 h-3" />
                                    <span>{ar ? 'مغادرة' : 'Leave'}</span>
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onJoinGroupRoom(activeGroupRoom.id)
                                  }
                                  className="aster-btn-pro px-3.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer"
                                >
                                  {ar ? 'انضم للغرفة' : 'Join Room'}
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Active Members Strip */}
                          {activeRoomMembers.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {activeRoomMembers.map((member) => (
                                <span
                                  key={member.uid}
                                  className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border ${
                                    member.isFocusing
                                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${
                                      member.isFocusing
                                        ? 'bg-emerald-500 animate-pulse'
                                        : 'bg-slate-400'
                                    }`}
                                  />
                                  <span className="max-w-[8rem] truncate font-medium">
                                    {member.displayName}
                                  </span>
                                  <span className="font-mono text-[10px] opacity-75">
                                    {member.todayMinutes}
                                    {ar ? 'د' : 'm'}
                                  </span>
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Room Messages Feed */}
                          <div className="space-y-2 max-h-48 overflow-y-auto py-1">
                            {activeRoomMessages.length === 0 ? (
                              <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                                {ar
                                  ? 'ابدأ المحادثة وشجّع زمايلك في الغرفة!'
                                  : 'Say hello and encourage your room mates!'}
                              </p>
                            ) : (
                              activeRoomMessages.map((msg) => {
                                const mine = msg.senderUid === currentUid;
                                return (
                                  <div
                                    key={msg.id}
                                    className={mine ? 'text-end' : 'text-start'}
                                  >
                                    {!mine && (
                                      <div className="text-[10px] font-semibold text-violet-600 dark:text-cyan-400 mb-0.5">
                                        {msg.senderName}
                                      </div>
                                    )}
                                    <span
                                      className={`inline-block max-w-[85%] rounded-xl px-3 py-1.5 text-xs leading-relaxed break-words ${
                                        mine
                                          ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white'
                                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                                      }`}
                                    >
                                      {msg.text}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        {isAdmin ? (
                          <form
                            onSubmit={(e) => void handleSendRoomMsg(e)}
                            className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
                          >
                            <input
                              type="text"
                              maxLength={300}
                              value={roomChatText}
                              onChange={(e) => setRoomChatText(e.target.value)}
                              placeholder={
                                ar
                                  ? 'اكتب رسالة داخل الغرفة…'
                                  : 'Send a message to the room…'
                              }
                              className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              disabled={roomBusy || !roomChatText.trim()}
                              className="aster-btn-pro inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer shrink-0"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{ar ? 'إرسال' : 'Send'}</span>
                            </button>
                          </form>
                        ) : (
                          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-center text-slate-500 dark:text-slate-400">
                            {ar
                              ? 'الإرسال في الشات متاح لحمزة (الأدمن) فقط — يمكنك قراءة الرسائل هنا.'
                              : 'Only Hamza (Admin) can send chat messages — you can read updates here.'}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === SUB-TAB 2: PEER DIRECT MESSAGES === */}
          {activeSubTab === 'messages' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Peer List */}
              <div className="lg:col-span-4 space-y-2 max-h-[24rem] overflow-y-auto pe-1">
                {peerOptions.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 p-4 text-center">
                    {ar
                      ? 'لا يوجد طلاب آخرون متصلون بعد.'
                      : 'No other learners listed yet.'}
                  </p>
                ) : (
                  peerOptions.map((peer) => {
                    const active = peer.uid === effectiveDmPeerUid;
                    const unread = unreadByPeer[peer.uid] || 0;
                    return (
                      <button
                        key={peer.uid}
                        type="button"
                        onClick={() => onSelectDmPeer(peer.uid)}
                        className={`w-full rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 text-start transition-colors cursor-pointer ${
                          active
                            ? 'border-violet-500 bg-violet-500/10'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 hover:border-violet-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              peer.isFocusing
                                ? 'bg-emerald-500 animate-pulse'
                                : 'bg-slate-400'
                            }`}
                          />
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {peer.displayName}
                          </span>
                        </div>
                        {unread > 0 && (
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-500 text-white tabular-nums shrink-0">
                            {unread}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Conversation Thread */}
              <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 p-4 flex flex-col justify-between gap-3 min-h-[19rem]">
                {!effectiveDmPeerUid ? (
                  <div className="flex-1 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                    {ar
                      ? 'اختر زميلًا من القائمة لبدء المحادثة.'
                      : 'Pick a classmate to start a direct conversation.'}
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {effectiveDmPeerName}
                      </div>
                      {unreadInActiveThread.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            for (const m of unreadInActiveThread) {
                              void onMarkDirectMessageRead(m.id);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-600 dark:text-cyan-400 hover:underline cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {ar ? 'تحديد الكل كمقروء' : 'Mark all read'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="flex-1 space-y-2.5 max-h-56 overflow-y-auto py-1">
                      {conversation.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">
                          {ar
                            ? 'ابدأ أول رسالة تشجيع أو اسأل زميلك عن المذاكرة!'
                            : 'Send the first study check-in or encouragement message!'}
                        </p>
                      ) : (
                        conversation.map((m) => {
                          const mine = m.senderUid === currentUid;
                          return (
                            <div
                              key={m.id}
                              className={mine ? 'text-end' : 'text-start'}
                            >
                              <span
                                className={`inline-block max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed break-words ${
                                  mine
                                    ? 'bg-gradient-to-br from-violet-600 to-indigo-600 text-white'
                                    : m.read
                                      ? 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                                      : 'bg-cyan-500/15 border border-cyan-500/40 text-slate-900 dark:text-slate-100 font-medium'
                                }`}
                              >
                                {m.message}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {isAdmin ? (
                      <form
                        onSubmit={(e) => void handleSendDm(e)}
                        className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800"
                      >
                        <input
                          type="text"
                          maxLength={400}
                          value={dmDraft}
                          onChange={(e) => setDmDraft(e.target.value)}
                          placeholder={
                            ar
                              ? `اكتب رسالة إلى ${effectiveDmPeerName}…`
                              : `Message ${effectiveDmPeerName}…`
                          }
                          className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                        />
                        <button
                          type="submit"
                          disabled={dmBusy || !dmDraft.trim()}
                          className="aster-btn-pro inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{ar ? 'إرسال' : 'Send'}</span>
                        </button>
                      </form>
                    ) : (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-center text-slate-500 dark:text-slate-400">
                        {ar
                          ? 'إرسال الرسائل متاح لحمزة (الأدمن) فقط — يمكنك قراءة الرسائل هنا.'
                          : 'Only Hamza (Admin) can send messages — you can read messages sent to you here.'}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          )}

          {/* === SUB-TAB 3: 1v1 FRIEND CHALLENGES === */}
          {activeSubTab === 'friends' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {ar
                    ? 'تحدّى صديقك في سباق مذاكرة — كل جلسة بتكملها بتتحسب تلقائيًا!'
                    : 'Challenge a classmate head-to-head — tracked sessions advance your score automatically!'}
                </p>
                <button
                  type="button"
                  disabled={peerOptions.length === 0}
                  onClick={() => setShowFriendForm((prev) => !prev)}
                  className="aster-btn-pro inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>{ar ? 'تحدي صديق جديد' : 'New Friend Duel'}</span>
                </button>
              </div>

              {showFriendForm && (
                <form
                  onSubmit={(e) => void handleCreateFriendDuel(e)}
                  className="rounded-xl border border-cyan-500/35 bg-cyan-500/5 dark:bg-cyan-500/10 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'اختر الصديق' : 'Classmate'}
                    </label>
                    <select
                      value={opponentUid || peerOptions[0]?.uid || ''}
                      onChange={(e) => setOpponentUid(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      {peerOptions.map((p) => (
                        <option key={p.uid} value={p.uid}>
                          {p.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'عنوان التحدي' : 'Duel Title'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={chalTitle}
                      onChange={(e) => setChalTitle(e.target.value)}
                      placeholder={
                        ar ? 'تحدي 120 دقيقة' : '120-Min Focus Duel'
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'النوع' : 'Metric'}
                    </label>
                    <select
                      value={chalMetric}
                      onChange={(e) =>
                        setChalMetric(e.target.value as 'minutes' | 'sessions')
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    >
                      <option value="minutes">
                        {ar ? 'دقائق مذاكرة' : 'Minutes'}
                      </option>
                      <option value="sessions">
                        {ar ? 'عدد جلسات' : 'Sessions'}
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      {ar ? 'الهدف / الموعد' : 'Target'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={chalTarget}
                      onChange={(e) => setChalTarget(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <input
                      type="date"
                      value={chalDueDate}
                      onChange={(e) => setChalDueDate(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="submit"
                      disabled={chalBusy || !chalTitle.trim()}
                      className="aster-btn-pro px-3.5 py-2 text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      {ar ? 'إرسال' : 'Send'}
                    </button>
                  </div>
                </form>
              )}

              {friendChallenges.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {ar
                    ? 'مفيش تحديات بين الأصدقاء حاليًا — ابعت أول تحدي لصاحبك!'
                    : 'No friend challenges yet — invite a classmate to a study duel!'}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {friendChallenges.map((fc) => {
                    const amOpponent = fc.opponentUid === currentUid;
                    const unit =
                      fc.metricType === 'minutes'
                        ? ar
                          ? 'د'
                          : 'm'
                        : ar
                          ? 'جلسة'
                          : 'ses';
                    const p1Pct = Math.min(
                      100,
                      Math.round(
                        (fc.challengerProgress / Math.max(1, fc.targetValue)) * 100
                      )
                    );
                    const p2Pct = Math.min(
                      100,
                      Math.round(
                        (fc.opponentProgress / Math.max(1, fc.targetValue)) * 100
                      )
                    );
                    const winnerName =
                      fc.winnerUid === fc.challengerUid
                        ? fc.challengerName
                        : fc.winnerUid === fc.opponentUid
                          ? fc.opponentName
                          : '';

                    return (
                      <div
                        key={fc.id}
                        className="rounded-xl border border-slate-200 dark:border-violet-500/25 bg-slate-50/70 dark:bg-slate-900/55 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                              {fc.title}
                            </h3>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              <span className="font-semibold text-violet-600 dark:text-cyan-400">
                                {statusLabel(fc.status)}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {fc.targetValue} {unit}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {fc.dueDate}
                              </span>
                            </div>
                          </div>
                          {(fc.status === 'pending' || fc.status === 'declined') && (
                            <button
                              type="button"
                              onClick={() => void onDeleteFriendChallenge(fc.id)}
                              aria-label={ar ? 'حذف' : 'Delete'}
                              className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {/* Head-to-Head Progress Bars */}
                        <div className="space-y-2.5 pt-1">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {fc.challengerName}
                                {fc.challengerUid === currentUid
                                  ? ar
                                    ? ' (أنت)'
                                    : ' (You)'
                                  : ''}
                              </span>
                              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                {fc.challengerProgress}/{fc.targetValue} {unit}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#26314b] overflow-hidden">
                              <div
                                className="aster-progress-fill"
                                style={{ width: `${p1Pct}%` }}
                              />
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                                {fc.opponentName}
                                {fc.opponentUid === currentUid
                                  ? ar
                                    ? ' (أنت)'
                                    : ' (You)'
                                  : ''}
                              </span>
                              <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                                {fc.opponentProgress}/{fc.targetValue} {unit}
                              </span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-[#26314b] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-[width] duration-500"
                                style={{ width: `${p2Pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {fc.status === 'pending' && amOpponent && (
                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() =>
                                void onRespondFriendChallenge(fc.id, 'active')
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{ar ? 'قبول' : 'Accept'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void onRespondFriendChallenge(fc.id, 'declined')
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>{ar ? 'رفض' : 'Decline'}</span>
                            </button>
                          </div>
                        )}

                        {fc.status === 'completed' && winnerName && (
                          <div className="flex items-center gap-1.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs font-semibold text-amber-600 dark:text-amber-400">
                            <Trophy className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {ar
                                ? `الفائز: ${winnerName}`
                                : `Winner: ${winnerName}`}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
