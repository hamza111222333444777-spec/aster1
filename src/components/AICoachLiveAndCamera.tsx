import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Lang } from '../types';
import {
  createGeminiSpeechController,
  GEMINI_VOICE_OPTIONS,
  GeminiSpeechController,
  GeminiVoiceName,
} from '../utils/geminiSpeech';

export interface CapturedPageImage {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((e?: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function encodeCanvasToJpeg(
  source: HTMLVideoElement | HTMLImageElement,
  srcW: number,
  srcH: number
): CapturedPageImage {
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH, 1));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable');
  }
  ctx.drawImage(source, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
  const commaIdx = dataUrl.indexOf(',');
  return {
    dataUrl,
    base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
    mimeType: 'image/jpeg',
  };
}

export async function compressImageFile(file: File): Promise<CapturedPageImage> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const result = encodeCanvasToJpeg(img, img.naturalWidth, img.naturalHeight);
        resolve(result);
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image'));
    };
    img.src = objectUrl;
  });
}



interface CameraCaptureModalProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onCaptured: (img: CapturedPageImage) => void;
}

export function CameraCaptureModal({
  open,
  lang,
  onClose,
  onCaptured,
}: CameraCaptureModalProps) {
  const ar = lang === 'ar';
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [camError, setCamError] = useState('');
  const [camReady, setCamReady] = useState(false);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCamReady(false);
  };

  useEffect(() => {
    if (!open) {
      stopStream();
      return;
    }
    let active = true;
    setCamError('');
    setCamReady(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError(
        ar
          ? 'الكاميرا غير متاحة في هذا المتصفح. يمكنك اختيار صورة من جهازك.'
          : 'Camera is unavailable in this browser. You can upload a photo instead.'
      );
      return;
    }

    navigator.mediaDevices
      .getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
        setCamReady(true);
      })
      .catch(() => {
        if (!active) return;
        setCamError(
          ar
            ? 'تعذّر فتح الكاميرا. تأكد من السماح بالصلاحية أو اختر صورة من المعرض.'
            : 'Could not access the camera. Allow permission or upload a photo from your device.'
        );
      });

    return () => {
      active = false;
      stopStream();
    };
  }, [open, ar]);

  if (!open) return null;

  const handleSnap = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    try {
      const captured = encodeCanvasToJpeg(video, video.videoWidth, video.videoHeight);
      stopStream();
      onCaptured(captured);
      onClose();
    } catch {
      setCamError(ar ? 'فشل التقاط الصورة. جرّب مرة أخرى.' : 'Failed to capture image.');
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const captured = await compressImageFile(file);
      stopStream();
      onCaptured(captured);
      onClose();
    } catch {
      setCamError(ar ? 'تعذّر قراءة الصورة المختارة.' : 'Could not read selected image.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'تصوير صفحة الدرس' : 'Scan Lesson Page'}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 backdrop-blur-lg p-3 sm:p-6"
    >
      <div className="w-full max-w-xl rounded-3xl border border-cyan-400/30 bg-white dark:bg-[#0d1326] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-cyan-500" />
            <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
              {ar ? 'صوّر صفحة الدرس أو المسألة' : 'Snap a Textbook Page'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopStream();
              onClose();
            }}
            aria-label={ar ? 'إغلاق' : 'Close'}
            className="p-1.5 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative bg-slate-950 aspect-[4/3] w-full flex items-center justify-center overflow-hidden">
          {!camError ? (
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="w-full h-full object-cover"
            />
          ) : (
            <p className="px-6 text-center text-sm text-slate-200 leading-relaxed">
              {camError}
            </p>
          )}
          {!camReady && !camError && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 text-white gap-2 text-xs font-bold">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{ar ? 'جارٍ تشغيل الكاميرا...' : 'Starting camera...'}</span>
            </div>
          )}
        </div>

        <div className="px-5 py-4 flex flex-wrap items-center justify-center gap-3 bg-slate-50 dark:bg-[#090e1f]">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void handleFilePick(e)}
          />

          <button
            type="button"
            disabled={!camReady}
            onClick={handleSnap}
            className="aster-btn-pro inline-flex items-center gap-2 px-6 py-2.5 rounded-2xl text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-4 h-4" />
            <span>{ar ? 'التقاط الصورة الآن' : 'Capture Page'}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 hover:border-cyan-400 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>{ar ? 'اختر صورة من الجهاز' : 'Upload Photo'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface AILiveOverlayProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onAskLive: (text: string, image?: CapturedPageImage) => Promise<string>;
}

type LivePhase = 'idle' | 'listening' | 'thinking' | 'speaking';

export function AILiveOverlay({
  open,
  lang,
  onClose,
  onAskLive,
}: AILiveOverlayProps) {
  const ar = lang === 'ar';
  const [phase, setPhase] = useState<LivePhase>('idle');
  const [muted, setMuted] = useState(false);
  const [lastUser, setLastUser] = useState('');
  const [lastReply, setLastReply] = useState('');
  const [error, setError] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [pendingPage, setPendingPage] = useState<CapturedPageImage | null>(null);
  const [voice, setVoice] = useState<GeminiVoiceName>('Puck');
  const [voiceSource, setVoiceSource] = useState<'gemini' | 'browser' | null>(null);

  const activeRef = useRef(false);
  const mutedRef = useRef(false);
  const phaseRef = useRef<LivePhase>('idle');
  const voiceRef = useRef<GeminiVoiceName>('Puck');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRef = useRef<GeminiSpeechController | null>(null);
  if (!speechRef.current) {
    speechRef.current = createGeminiSpeechController();
  }
  const restartTimerRef = useRef<number | null>(null);

  mutedRef.current = muted;
  phaseRef.current = phase;
  voiceRef.current = voice;

  const micSupported = Boolean(getSpeechRecognitionCtor());

  const clearTimers = () => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const stopAudioAndMic = () => {
    clearTimers();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    recognitionRef.current = null;
    speechRef.current?.stop();
  };

  const startListening = () => {
    if (!activeRef.current || mutedRef.current) {
      setPhase('idle');
      return;
    }
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setPhase('idle');
      setError(
        ar
          ? 'المتصفح الحالي لا يدعم التعرّف الصوتي المباشر. استخدم زر التصوير أو الدردشة النصية.'
          : 'Live speech recognition is unavailable in this browser. Use camera or text chat.'
      );
      return;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    try {
      const rec = new Ctor();
      rec.lang = ar ? 'ar-EG' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript?.trim() || '';
        if (transcript && activeRef.current) {
          void handleLiveTurn(transcript);
        }
      };
      rec.onerror = (ev) => {
        if (!activeRef.current) return;
        if (ev?.error === 'not-allowed' || ev?.error === 'service-not-allowed') {
          setError(
            ar
              ? 'يرجى السماح بصلاحية الميكروفون للتحدث لايف.'
              : 'Please allow microphone permission to use AI Live.'
          );
          setMuted(true);
          setPhase('idle');
          return;
        }
        if (phaseRef.current === 'listening' && !mutedRef.current) {
          clearTimers();
          restartTimerRef.current = window.setTimeout(() => {
            if (activeRef.current && phaseRef.current !== 'thinking' && phaseRef.current !== 'speaking') {
              startListening();
            }
          }, 800);
        }
      };
      rec.onend = () => {
        if (
          activeRef.current &&
          !mutedRef.current &&
          phaseRef.current === 'listening'
        ) {
          clearTimers();
          restartTimerRef.current = window.setTimeout(() => {
            if (activeRef.current && !mutedRef.current && phaseRef.current === 'listening') {
              startListening();
            }
          }, 600);
        }
      };
      recognitionRef.current = rec;
      setPhase('listening');
      rec.start();
    } catch {
      setPhase('idle');
    }
  };

  const speakAndResume = (text: string) => {
    if (!activeRef.current || !speechRef.current) return;
    setPhase('speaking');
    void speechRef.current.speak(text, lang, {
      voice: voiceRef.current,
      onSource: (src) => {
        if (activeRef.current) setVoiceSource(src);
      },
      onStart: () => {
        if (activeRef.current) setPhase('speaking');
      },
      onEnd: () => {
        if (!activeRef.current) return;
        clearTimers();
        restartTimerRef.current = window.setTimeout(() => {
          if (activeRef.current && !mutedRef.current) startListening();
          else setPhase('idle');
        }, 120);
      },
    });
  };

  const handleLiveTurn = async (spokenText: string, image?: CapturedPageImage) => {
    clearTimers();
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    speechRef.current?.stop();
    setError('');
    setLastUser(spokenText);
    setPhase('thinking');
    try {
      const answer = await onAskLive(spokenText, image);
      if (!activeRef.current) return;
      setLastReply(answer);
      speakAndResume(answer);
    } catch (err) {
      if (!activeRef.current) return;
      setError(
        err instanceof Error && err.message
          ? err.message
          : ar
            ? 'تعذّر الاتصال بالمساعد الآن.'
            : 'Could not reach AI Live right now.'
      );
      setPhase('idle');
    }
  };

  useEffect(() => {
    if (!open) {
      activeRef.current = false;
      stopAudioAndMic();
      setPhase('idle');
      setPendingPage(null);
      return;
    }
    activeRef.current = true;
    setError('');
    setMuted(false);
    setLastUser('');
    setLastReply(
      ar
        ? 'إزيك، أنا سامعك. قولي نذاكر إيه أو صوّر الصفحة اللي واقفة معاك.'
        : 'Welcome to Aster Live! Speak freely or snap any page you want explained.'
    );
    const introTimer = window.setTimeout(() => {
      if (activeRef.current && micSupported) startListening();
    }, 350);
    return () => {
      window.clearTimeout(introTimer);
      activeRef.current = false;
      stopAudioAndMic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ar]);

  if (!open) return null;

  const statusText =
    phase === 'listening'
      ? ar
        ? 'أستمع إليك الآن...'
        : 'Listening to you...'
      : phase === 'thinking'
        ? ar
          ? 'أفكر في الشرح...'
          : 'Thinking...'
        : phase === 'speaking'
          ? ar
            ? 'أتحدث الآن...'
            : 'Speaking...'
          : muted
            ? ar
              ? 'المايك مكتوم'
              : 'Microphone muted'
            : ar
              ? 'اضغط المايك لبدء الحديث'
              : 'Tap mic to start talking';

  const orbClasses =
    phase === 'listening'
      ? 'from-rose-500 via-fuchsia-500 to-cyan-400 scale-105 shadow-[0_0_60px_rgba(244,63,94,0.45)] animate-pulse'
      : phase === 'speaking'
        ? 'from-cyan-400 via-violet-500 to-purple-500 scale-105 shadow-[0_0_60px_rgba(53,217,255,0.45)]'
        : phase === 'thinking'
          ? 'from-amber-400 via-purple-500 to-indigo-600 shadow-[0_0_45px_rgba(152,103,255,0.4)]'
          : 'from-slate-600 via-slate-700 to-slate-800';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'المحادثة المباشرة مع أستر' : 'Aster AI Live'}
      className="fixed inset-0 z-[75] flex flex-col items-center justify-between bg-[#070b1a]/95 backdrop-blur-2xl text-white p-5 sm:p-8 overflow-y-auto"
    >
      {/* Top Bar */}
      <div className="w-full max-w-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-xs font-extrabold">
            <span className="w-2 h-2 rounded-full bg-rose-400 animate-pulse" />
            <span>{ar ? 'AI LIVE مباشر' : 'AI LIVE'}</span>
          </div>
          {voiceSource === 'gemini' && (
            <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-[10px] font-bold">
              {ar ? 'صوت Gemini' : 'Gemini Voice'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value as GeminiVoiceName)}
            aria-label={ar ? 'اختيار الصوت' : 'Select voice'}
            className="rounded-xl border border-white/20 bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 cursor-pointer"
          >
            {GEMINI_VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id} className="text-slate-900">
                {ar ? v.ar : v.en}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              activeRef.current = false;
              stopAudioAndMic();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-bold cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{ar ? 'إغلاق' : 'Close'}</span>
          </button>
        </div>
      </div>

      {/* Center Animated Voice Orb */}
      <div className="w-full max-w-2xl my-auto py-8 flex flex-col items-center text-center gap-6">
        <div
          className={`w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-gradient-to-br ${orbClasses} flex items-center justify-center transition-all duration-300 border-2 border-white/25`}
        >
          {phase === 'thinking' ? (
            <Loader2 className="w-12 h-12 animate-spin text-white" />
          ) : phase === 'speaking' ? (
            <Volume2 className="w-14 h-14 text-white" />
          ) : phase === 'listening' ? (
            <Mic className="w-14 h-14 text-white" />
          ) : (
            <MicOff className="w-12 h-12 text-white/80" />
          )}
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-black">{statusText}</h2>
          <p className="text-xs text-slate-300">
            {ar
              ? 'اسأل بصوتك أو صوّر صفحة وقول «اشرح» أو «حل الصفحة»'
              : 'Speak freely or snap a page and say "explain" or "solve"'}
          </p>
        </div>

        {pendingPage && (
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/35 bg-white/10 p-3 flex flex-col gap-3">
            <img
              src={pendingPage.dataUrl}
              alt={ar ? 'الصفحة المصوّرة' : 'Captured page'}
              className="w-full max-h-40 object-contain rounded-xl bg-black/40"
            />
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const img = pendingPage;
                  setPendingPage(null);
                  void handleLiveTurn(
                    ar ? 'اشرح لي هذه الصفحة بالتفصيل وبأسلوب بسيط.' : 'Explain this page clearly.',
                    img
                  );
                }}
                className="aster-btn-pro px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                {ar ? '📖 اشرح الصفحة' : '📖 Explain Page'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const img = pendingPage;
                  setPendingPage(null);
                  void handleLiveTurn(
                    ar
                      ? 'حل جميع الأسئلة والمسائل في هذه الصفحة خطوة بخطوة مع الإجابة النهائية.'
                      : 'Solve all exercises and questions on this page step by step.',
                    img
                  );
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
              >
                {ar ? '✅ حل الصفحة' : '✅ Solve Page'}
              </button>
              <button
                type="button"
                onClick={() => setPendingPage(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 cursor-pointer"
                aria-label={ar ? 'إلغاء الصورة' : 'Cancel image'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="w-full space-y-3">
          {lastUser && (
            <div className="rounded-2xl bg-violet-500/20 border border-violet-400/30 px-4 py-3 text-xs sm:text-sm text-violet-100 text-start">
              <span className="font-bold opacity-75">{ar ? 'أنت: ' : 'You: '}</span>
              {lastUser}
            </div>
          )}
          {lastReply && (
            <div className="max-h-48 overflow-y-auto rounded-2xl bg-white/[0.07] border border-white/15 px-4 py-3.5 text-xs sm:text-sm text-slate-100 leading-relaxed text-start whitespace-pre-wrap">
              {lastReply}
            </div>
          )}
          {error && (
            <p className="text-xs font-semibold text-rose-300">{error}</p>
          )}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="w-full max-w-2xl flex flex-wrap items-center justify-center gap-3 pb-2">
        <button
          type="button"
          onClick={() => {
            if (muted) {
              setMuted(false);
              mutedRef.current = false;
              startListening();
            } else {
              setMuted(true);
              mutedRef.current = true;
              try {
                recognitionRef.current?.stop();
              } catch {
                // Ignore
              }
              setPhase(phase === 'speaking' ? 'speaking' : 'idle');
            }
          }}
          className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-extrabold cursor-pointer transition-all ${
            muted
              ? 'bg-slate-700 hover:bg-slate-600 text-white'
              : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
          }`}
        >
          {muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          <span>{muted ? (ar ? 'تشغيل المايك' : 'Unmute') : ar ? 'كتم المايك' : 'Mute'}</span>
        </button>

        <button
          type="button"
          onClick={() => setCameraOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-extrabold bg-violet-600 hover:bg-violet-500 text-white cursor-pointer"
        >
          <Camera className="w-4 h-4" />
          <span>{ar ? 'صوّر صفحة' : 'Snap Page'}</span>
        </button>

        {phase === 'speaking' && (
          <button
            type="button"
            onClick={() => {
              speechRef.current?.stop();
              if (!mutedRef.current) startListening();
              else setPhase('idle');
            }}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold bg-white/15 hover:bg-white/25 cursor-pointer"
          >
            <VolumeX className="w-4 h-4" />
            <span>{ar ? 'إيقاف الصوت' : 'Interrupt'}</span>
          </button>
        )}

        {phase !== 'speaking' && lastReply && (
          <button
            type="button"
            onClick={() => speakAndResume(lastReply)}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{ar ? 'إعادة الصوت' : 'Replay'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            activeRef.current = false;
            stopAudioAndMic();
            onClose();
          }}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-extrabold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
          <span>{ar ? 'إنهاء اللايف' : 'End Live'}</span>
        </button>
      </div>

      <CameraCaptureModal
        open={cameraOpen}
        lang={lang}
        onClose={() => setCameraOpen(false)}
        onCaptured={(img) => setPendingPage(img)}
      />
    </div>
  );
}
