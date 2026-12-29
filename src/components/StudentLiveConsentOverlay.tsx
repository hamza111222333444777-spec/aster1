import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Mic, PhoneOff, Radio, Volume2, VolumeX, X } from 'lucide-react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Dictionary } from '../i18n';
import {
  acceptLiveCheckInRequest,
  declineLiveCheckInRequest,
  endLiveCheckInSession,
  publishIceCandidate,
  RTC_ICE_SERVERS,
} from '../services/studyStore';
import { LiveCheckIn, LiveCheckInMediaMode } from '../types';
import {
  playLoudLiveAlertRing,
  startContinuousLiveRing,
  stopContinuousLiveRing,
  unlockAudio,
} from '../utils/sound';

interface StudentLiveConsentOverlayProps {
  t: Dictionary;
  session: LiveCheckIn | null;
  currentUid: string;
}

export function StudentLiveConsentOverlay({
  t,
  session,
  currentUid,
}: StudentLiveConsentOverlayProps) {
  const [joining, setJoining] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [hasVideoPreview, setHasVideoPreview] = useState(false);
  const [ringMuted, setRingMuted] = useState(false);

  const localPreviewRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const activeSessionIdRef = useRef<string>('');
  const answerAppliedRef = useRef<boolean>(false);
  const addedCandIdsRef = useRef<Set<string>>(new Set());
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const cleanupMediaAndPc = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
    if (localPreviewRef.current) {
      localPreviewRef.current.srcObject = null;
    }
    activeSessionIdRef.current = '';
    answerAppliedRef.current = false;
    addedCandIdsRef.current.clear();
    pendingIceRef.current = [];
    setHasVideoPreview(false);
  }, []);

  // Reset mute state when a fresh incoming request arrives
  useEffect(() => {
    if (session?.status === 'requested') {
      setRingMuted(false);
    }
  }, [session?.id, session?.status]);

  // Continuous loud alert ring + vibration while request is pending
  useEffect(() => {
    if (session?.status === 'requested' && !ringMuted) {
      startContinuousLiveRing();
      return () => {
        stopContinuousLiveRing();
      };
    }
    stopContinuousLiveRing();
    return undefined;
  }, [session?.id, session?.status, ringMuted]);

  // Stop local camera/mic immediately if session ends, declines, or unmounts
  useEffect(() => {
    if (!session || session.status === 'ended' || session.status === 'declined') {
      cleanupMediaAndPc();
      stopContinuousLiveRing();
      setMediaError(null);
    }
  }, [session?.id, session?.status, cleanupMediaAndPc]);

  useEffect(() => {
    return () => {
      cleanupMediaAndPc();
      stopContinuousLiveRing();
    };
  }, [cleanupMediaAndPc]);

  // Apply answerSdp and listen for admin ICE candidates while active
  useEffect(() => {
    if (!session || session.status !== 'active') return;
    if (activeSessionIdRef.current !== session.id) return;
    const pc = pcRef.current;
    if (!pc) return;

    if (session.answerSdp && !answerAppliedRef.current) {
      answerAppliedRef.current = true;
      pc.setRemoteDescription({
        type: 'answer',
        sdp: session.answerSdp,
      })
        .then(async () => {
          while (pendingIceRef.current.length > 0) {
            const c = pendingIceRef.current.shift();
            if (c) {
              await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }
  }, [session?.id, session?.status, session?.answerSdp]);

  // Listen to admin ICE candidates while active
  useEffect(() => {
    if (!session || session.status !== 'active') return;
    if (activeSessionIdRef.current !== session.id) return;
    const pc = pcRef.current;
    if (!pc) return;

    const unsub = onSnapshot(
      collection(db, 'liveCheckIns', session.id, 'adminCandidates'),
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

    return unsub;
  }, [session?.id, session?.status]);

  // Apply Admin's remote cam/mic toggles to local tracks once student consented
  useEffect(() => {
    const stream = localStreamRef.current;
    if (!stream || !session || session.status !== 'active') return;
    stream.getVideoTracks().forEach((tr) => {
      tr.enabled = Boolean(session.adminCamEnabled);
    });
    stream.getAudioTracks().forEach((tr) => {
      tr.enabled = Boolean(session.adminMicEnabled);
    });
  }, [session?.status, session?.adminCamEnabled, session?.adminMicEnabled]);

  // Attach self-preview stream whenever active & video track exists
  useEffect(() => {
    if (
      session?.status === 'active' &&
      hasVideoPreview &&
      localPreviewRef.current &&
      localStreamRef.current
    ) {
      localPreviewRef.current.srcObject = localStreamRef.current;
      localPreviewRef.current.play().catch(() => {});
    }
  }, [session?.status, hasVideoPreview]);

  if (!session) return null;

  const handleApprove = async (mode: LiveCheckInMediaMode) => {
    if (joining) return;
    stopContinuousLiveRing();
    setMediaError(null);
    setJoining(true);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(t.livePermissionDeniedError);
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video:
          mode === 'video_audio'
            ? {
                facingMode: 'user',
                width: { ideal: 640 },
                height: { ideal: 480 },
              }
            : false,
        audio: true,
      });

      cleanupMediaAndPc();
      localStreamRef.current = stream;
      activeSessionIdRef.current = session.id;
      setHasVideoPreview(stream.getVideoTracks().length > 0);

      const pc = new RTCPeerConnection(RTC_ICE_SERVERS);
      pcRef.current = pc;

      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void publishIceCandidate({
            sessionId: session.id,
            role: 'student',
            senderUid: currentUid,
            recipientUid: session.adminUid,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      await acceptLiveCheckInRequest({
        sessionId: session.id,
        mediaMode: mode,
        offerSdp: offer.sdp || '',
      });
    } catch {
      cleanupMediaAndPc();
      setMediaError(t.livePermissionDeniedError);
    } finally {
      setJoining(false);
    }
  };

  const handleDecline = async () => {
    stopContinuousLiveRing();
    cleanupMediaAndPc();
    await declineLiveCheckInRequest(session.id).catch(() => {});
  };

  const handleStopSharing = async () => {
    stopContinuousLiveRing();
    cleanupMediaAndPc();
    await endLiveCheckInSession(session.id).catch(() => {});
  };

  if (session.status === 'requested') {
    return (
      <div
        className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        onPointerDown={() => {
          unlockAudio();
          if (!ringMuted) {
            playLoudLiveAlertRing();
          }
        }}
      >
        <div className="w-full max-w-md rounded-2xl border-2 border-rose-500/80 bg-white dark:bg-[#131A2A] p-6 space-y-5 shadow-2xl shadow-rose-500/20">
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-300">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
              <span>{t.liveUrgentAlertBadge}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                unlockAudio();
                setRingMuted((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-slate-900/80 border border-rose-500/30 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-white dark:hover:bg-slate-900 cursor-pointer shrink-0"
            >
              {ringMuted ? (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>{t.liveUnmuteRingBtn}</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>{t.liveMuteRingBtn}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-500 shrink-0 animate-pulse">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.liveConsentModalTitle}
                </h2>
                <div className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  {session.adminName}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDecline}
              aria-label={t.liveDeclineBtn}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {session.adminName}
            </span>{' '}
            {t.liveConsentModalDesc}
          </p>

          {mediaError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-300 leading-relaxed"
            >
              {mediaError}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={joining}
              onClick={() => handleApprove('video_audio')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>{t.liveApproveCamMicBtn}</span>
            </button>

            <button
              type="button"
              disabled={joining}
              onClick={() => handleApprove('audio_only')}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>{t.liveApproveAudioOnlyBtn}</span>
            </button>

            <button
              type="button"
              disabled={joining}
              onClick={handleDecline}
              className="w-full px-4 py-2 text-xs font-semibold rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              {t.liveDeclineBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (session.status === 'active') {
    return (
      <div
        role="status"
        className="border-b border-rose-500/40 bg-rose-500/10 dark:bg-rose-950/50 px-4 py-2.5"
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-rose-700 dark:text-rose-200">
                {session.mediaMode === 'video_audio'
                  ? t.liveActiveBannerCamMic
                  : t.liveActiveBannerAudioOnly}
              </div>
              {(!session.adminCamEnabled || !session.adminMicEnabled) && (
                <div className="text-[11px] text-rose-600/80 dark:text-rose-300/80">
                  {t.liveAdminPausedMediaHint}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {hasVideoPreview && (
              <video
                ref={localPreviewRef}
                autoPlay
                muted
                playsInline
                className="w-16 h-10 rounded-md object-cover border border-rose-500/40 bg-slate-900"
              />
            )}
            <button
              type="button"
              onClick={handleStopSharing}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              <span>{t.liveStopSharingBtn}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
