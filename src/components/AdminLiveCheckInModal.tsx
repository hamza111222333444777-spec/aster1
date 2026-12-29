import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Dictionary } from '../i18n';
import {
  answerLiveCheckInSession,
  createLiveCheckInRequest,
  endLiveCheckInSession,
  publishIceCandidate,
  RTC_ICE_SERVERS,
  updateAdminLiveCheckInControls,
} from '../services/studyStore';
import { LiveCheckIn } from '../types';

interface AdminLiveCheckInModalProps {
  open: boolean;
  t: Dictionary;
  adminUid: string;
  adminName: string;
  learners: { uid: string; displayName: string }[];
  initialStudentUid: string;
  activeSession: LiveCheckIn | null;
  onSessionCreated: (sessionId: string) => void;
  onClose: () => void;
}

export function AdminLiveCheckInModal({
  open,
  t,
  adminUid,
  adminName,
  learners,
  initialStudentUid,
  activeSession,
  onSessionCreated,
  onClose,
}: AdminLiveCheckInModalProps) {
  const [selectedUid, setSelectedUid] = useState('');
  const [starting, setStarting] = useState(false);
  const [hasRemoteMedia, setHasRemoteMedia] = useState(false);
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [iceState, setIceState] = useState<string>('new');
  const [autoplayMutedFallback, setAutoplayMutedFallback] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const handledOfferSessionRef = useRef<string>('');
  const addedCandIdsRef = useRef<Set<string>>(new Set());
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const activeOfferSdpRef = useRef<string>('');
  const activeStudentUidRef = useRef<string>('');
  const adminMicEnabledRef = useRef<boolean>(true);

  activeOfferSdpRef.current = activeSession?.offerSdp ?? '';
  activeStudentUidRef.current = activeSession?.studentUid ?? '';
  adminMicEnabledRef.current = activeSession?.adminMicEnabled ?? true;

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const selectable = learners.filter((l) => l.uid !== adminUid);
    if (initialStudentUid && initialStudentUid !== adminUid) {
      setSelectedUid(initialStudentUid);
    } else {
      setSelectedUid((prev) => {
        if (prev && selectable.some((l) => l.uid === prev)) {
          return prev;
        }
        return selectable[0]?.uid || '';
      });
    }
  }, [open, initialStudentUid, adminUid, learners]);

  const cleanupPeer = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (remoteStreamRef.current) {
      remoteStreamRef.current.getTracks().forEach((tr) => tr.stop());
      remoteStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    handledOfferSessionRef.current = '';
    addedCandIdsRef.current.clear();
    pendingIceRef.current = [];
    setHasRemoteMedia(false);
    setHasRemoteVideo(false);
    setIceState('new');
    setAutoplayMutedFallback(false);
  }, []);

  const attemptVideoPlayback = useCallback((wantAudio: boolean) => {
    const el = videoRef.current;
    const stream = remoteStreamRef.current;
    if (!el || !stream) return;

    if (el.srcObject !== stream) {
      el.srcObject = stream;
    }
    el.muted = !wantAudio;
    el.play()
      .then(() => {
        if (wantAudio) {
          setAutoplayMutedFallback(false);
        }
      })
      .catch(() => {
        // Browsers often block unmuted autoplay after an async wait; fall back to muted so video appears immediately
        el.muted = true;
        setAutoplayMutedFallback(wantAudio);
        el.play().catch(() => {});
      });
  }, []);

  // Tear down WebRTC when modal closes or session ends/declines
  useEffect(() => {
    if (
      !open ||
      !activeSession ||
      activeSession.status === 'ended' ||
      activeSession.status === 'declined'
    ) {
      cleanupPeer();
    }
  }, [open, activeSession?.id, activeSession?.status, cleanupPeer]);

  const activeSessionId = activeSession?.id ?? '';
  const activeSessionStatus = activeSession?.status ?? '';
  const hasOfferSdp = Boolean(activeSession?.offerSdp);

  // Attach WebRTC answer + ICE when student approves & sends offerSdp.
  // IMPORTANT: depend ONLY on primitive session/status/hasOffer flags so subsequent
  // Firestore snapshots (answerSdp, adminCamEnabled, adminMicEnabled) do NOT cancel ontrack!
  useEffect(() => {
    if (!open || !activeSessionId || activeSessionStatus !== 'active' || !hasOfferSdp) {
      return;
    }
    if (handledOfferSessionRef.current === activeSessionId) {
      return;
    }

    handledOfferSessionRef.current = activeSessionId;
    let cancelled = false;
    const sessionId = activeSessionId;
    const studentUid = activeStudentUidRef.current;
    const offerSdp = activeOfferSdpRef.current;

    const pc = new RTCPeerConnection(RTC_ICE_SERVERS);
    pcRef.current = pc;

    const stream = new MediaStream();
    remoteStreamRef.current = stream;

    pc.oniceconnectionstatechange = () => {
      if (!cancelled) {
        setIceState(pc.iceConnectionState);
      }
    };

    pc.ontrack = (event) => {
      if (cancelled) return;
      if (event.streams && event.streams[0]) {
        event.streams[0].getTracks().forEach((track) => {
          if (!stream.getTracks().some((t0) => t0.id === track.id)) {
            stream.addTrack(track);
          }
        });
      } else if (!stream.getTracks().some((t0) => t0.id === event.track.id)) {
        stream.addTrack(event.track);
      }

      if (stream.getVideoTracks().length > 0) {
        setHasRemoteVideo(true);
      }
      setHasRemoteMedia(true);
      attemptVideoPlayback(adminMicEnabledRef.current);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        void publishIceCandidate({
          sessionId,
          role: 'admin',
          senderUid: adminUid,
          recipientUid: studentUid,
          candidate: event.candidate.toJSON(),
        });
      }
    };

    const unsubCandidates = onSnapshot(
      collection(db, 'liveCheckIns', sessionId, 'studentCandidates'),
      (snap) => {
        snap.docChanges().forEach((change) => {
          if (change.type !== 'added') return;
          if (addedCandIdsRef.current.has(change.doc.id)) return;
          addedCandIdsRef.current.add(change.doc.id);
          const data = change.doc.data() as {
            candidate?: string;
            sdpMid?: string;
            sdpMLineIndex?: number;
          };
          if (!data.candidate) return;
          const init: RTCIceCandidateInit = {
            candidate: data.candidate,
            sdpMid: data.sdpMid || undefined,
            sdpMLineIndex:
              typeof data.sdpMLineIndex === 'number' ? data.sdpMLineIndex : 0,
          };
          if (pc.remoteDescription) {
            pc.addIceCandidate(new RTCIceCandidate(init)).catch(() => {});
          } else {
            pendingIceRef.current.push(init);
          }
        });
      }
    );

    (async () => {
      try {
        await pc.setRemoteDescription({
          type: 'offer',
          sdp: offerSdp,
        });
        while (pendingIceRef.current.length > 0) {
          const c = pendingIceRef.current.shift();
          if (c) {
            await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
          }
        }
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        if (!cancelled && answer.sdp) {
          await answerLiveCheckInSession(sessionId, answer.sdp);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : String(err));
        }
      }
    })();

    return () => {
      cancelled = true;
      unsubCandidates();
      if (pcRef.current === pc) {
        pc.close();
        pcRef.current = null;
      }
      handledOfferSessionRef.current = '';
    };
  }, [
    open,
    activeSessionId,
    activeSessionStatus,
    hasOfferSdp,
    adminUid,
    attemptVideoPlayback,
  ]);

  // Re-attach stream & sync mute state whenever video element mounts or adminMicEnabled changes
  useEffect(() => {
    if (!hasRemoteMedia || activeSessionStatus !== 'active') return;
    attemptVideoPlayback(Boolean(activeSession?.adminMicEnabled));
  }, [
    hasRemoteMedia,
    hasRemoteVideo,
    activeSessionStatus,
    activeSession?.adminMicEnabled,
    attemptVideoPlayback,
  ]);

  if (!open) return null;

  const selectableLearners = learners.filter((l) => l.uid !== adminUid);
  const currentTarget =
    selectableLearners.find((l) => l.uid === selectedUid) ||
    selectableLearners[0];

  const handleRequestLive = async () => {
    if (!currentTarget || starting) return;
    setErrorMsg(null);
    setStarting(true);
    try {
      const id = await createLiveCheckInRequest({
        adminUid,
        adminName,
        studentUid: currentTarget.uid,
        studentName: currentTarget.displayName,
      });
      onSessionCreated(id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setStarting(false);
    }
  };

  const handleEndSession = async () => {
    if (
      activeSession &&
      (activeSession.status === 'requested' || activeSession.status === 'active')
    ) {
      await endLiveCheckInSession(activeSession.id).catch(() => {});
    }
    cleanupPeer();
    onClose();
  };

  const handleToggleCam = async () => {
    if (!activeSession || activeSession.status !== 'active') return;
    await updateAdminLiveCheckInControls(activeSession.id, {
      adminCamEnabled: !activeSession.adminCamEnabled,
      adminMicEnabled: activeSession.adminMicEnabled,
    }).catch(() => {});
  };

  const handleToggleMic = async () => {
    if (!activeSession || activeSession.status !== 'active') return;
    const nextMic = !activeSession.adminMicEnabled;
    if (videoRef.current && remoteStreamRef.current) {
      videoRef.current.muted = !nextMic;
      videoRef.current.play().catch(() => {});
      setAutoplayMutedFallback(false);
    }
    await updateAdminLiveCheckInControls(activeSession.id, {
      adminCamEnabled: activeSession.adminCamEnabled,
      adminMicEnabled: nextMic,
    }).catch(() => {});
  };

  const handleManualUnmute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = false;
    videoRef.current
      .play()
      .then(() => setAutoplayMutedFallback(false))
      .catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-amber-500/40 bg-white dark:bg-[#131A2A] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-500 shrink-0">
              <Radio className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {t.liveCheckInModalTitle}
              </h2>
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{t.adminOnlyBadge}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEndSession}
            aria-label={t.cancelBtn}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.liveCheckInSubtitle}
          </p>

          {errorMsg && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {(!activeSession ||
            activeSession.status === 'ended' ||
            activeSession.status === 'declined') && (
            <div className="space-y-4">
              {activeSession?.status === 'declined' && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-300">
                  {t.liveDeclinedText}
                </div>
              )}
              {activeSession?.status === 'ended' && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {t.liveEndedText}
                </div>
              )}

              <div>
                <label
                  htmlFor="live-checkin-learner"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {t.adminRecipientSelectLabel}
                </label>
                <select
                  id="live-checkin-learner"
                  value={currentTarget?.uid || ''}
                  onChange={(e) => setSelectedUid(e.target.value)}
                  disabled={selectableLearners.length === 0}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 disabled:opacity-60"
                >
                  {selectableLearners.length === 0 ? (
                    <option value="">{t.liveNoConnectedLearners}</option>
                  ) : (
                    selectableLearners.map((l) => (
                      <option key={l.uid} value={l.uid}>
                        {l.displayName}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <button
                type="button"
                disabled={!currentTarget || starting}
                onClick={handleRequestLive}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{t.liveStartRequestBtn}</span>
              </button>
            </div>
          )}

          {activeSession && activeSession.status === 'requested' && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-6 flex flex-col items-center justify-center text-center gap-4">
              <div className="w-9 h-9 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
              <div className="space-y-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeSession.studentName}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.liveWaitingConsentText}
                </p>
              </div>
              <button
                type="button"
                onClick={handleEndSession}
                className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {t.cancelBtn}
              </button>
            </div>
          )}

          {activeSession && activeSession.status === 'active' && (
            <div className="space-y-4">
              <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className={`w-full h-full object-cover ${
                    activeSession.mediaMode === 'audio_only' ||
                    !activeSession.adminCamEnabled ||
                    !hasRemoteVideo
                      ? 'opacity-0'
                      : 'opacity-100'
                  }`}
                />

                {(!hasRemoteVideo ||
                  activeSession.mediaMode === 'audio_only' ||
                  !activeSession.adminCamEnabled) && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-4 gap-2 pointer-events-none">
                    <Radio className="w-8 h-8 text-amber-400 animate-pulse" />
                    <div className="text-sm font-semibold text-white">
                      {activeSession.studentName}
                    </div>
                    <p className="text-xs text-slate-300 max-w-sm">
                      {!hasRemoteMedia
                        ? t.liveConnectingStreamText
                        : activeSession.mediaMode === 'audio_only'
                          ? t.liveAudioOnlyNotice
                          : !activeSession.adminCamEnabled
                            ? t.liveCamOffLabel
                            : t.liveConnectingStreamText}
                    </p>
                  </div>
                )}

                <div className="absolute top-3 start-3 flex items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-600/90 text-white text-[11px] font-semibold">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    <span>LIVE</span>
                  </div>
                  {(iceState === 'connected' || iceState === 'completed') && (
                    <div className="px-2 py-1 rounded-md bg-emerald-600/85 text-white text-[11px] font-semibold">
                      {t.liveConnectedLabel}
                    </div>
                  )}
                </div>

                {autoplayMutedFallback && activeSession.adminMicEnabled && (
                  <button
                    type="button"
                    onClick={handleManualUnmute}
                    className="absolute bottom-3 inset-x-3 sm:inset-x-auto sm:end-3 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>{t.liveTapToUnmuteBtn}</span>
                  </button>
                )}
              </div>

              {/* Admin Remote Control Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {activeSession.mediaMode === 'video_audio' && (
                    <button
                      type="button"
                      onClick={handleToggleCam}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        activeSession.adminCamEnabled
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {activeSession.adminCamEnabled ? (
                        <Camera className="w-4 h-4" />
                      ) : (
                        <CameraOff className="w-4 h-4" />
                      )}
                      <span>
                        {activeSession.adminCamEnabled
                          ? t.liveCamOnLabel
                          : t.liveCamOffLabel}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleMic}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      activeSession.adminMicEnabled
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {activeSession.adminMicEnabled ? (
                      <Mic className="w-4 h-4" />
                    ) : (
                      <MicOff className="w-4 h-4" />
                    )}
                    <span>
                      {activeSession.adminMicEnabled
                        ? t.liveMicOnLabel
                        : t.liveMicOffLabel}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleEndSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
                >
                  <PhoneOff className="w-4 h-4" />
                  <span>{t.liveEndSessionBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
