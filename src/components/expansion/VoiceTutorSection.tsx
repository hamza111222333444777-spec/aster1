import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { auth } from '../../firebase';
import { Lang, Subject } from '../../types';
import {
  createGeminiSpeechController,
  GEMINI_VOICE_OPTIONS,
  GeminiSpeechController,
  GeminiVoiceName,
} from '../../utils/geminiSpeech';

interface VoiceTutorSectionProps {
  lang: Lang;
  subjects: Subject[];
  isSignedIn: boolean;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function VoiceTutorSection({ lang, subjects, isSignedIn }: VoiceTutorSectionProps) {
  const ar = lang === 'ar';
  const [input, setInput] = useState('');
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voice, setVoice] = useState<GeminiVoiceName>('Puck');
  const [error, setError] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechRef = useRef<GeminiSpeechController | null>(null);
  if (!speechRef.current) {
    speechRef.current = createGeminiSpeechController();
  }

  const defaultGreeting = ar
    ? 'إزيك؟ دوس على المايك أو اختار مادة تحت وهشرحهالك ببساطة.'
    : 'Hey! Tap the mic or pick a subject below and I will explain it simply.';
  const reply = aiReply ?? defaultGreeting;

  const micSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported = true;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      speechRef.current?.stop();
    };
  }, []);

  const speakText = (text: string) => {
    if (!speechRef.current) return;
    setSpeaking(true);
    void speechRef.current.speak(text, lang, {
      voice,
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
    });
  };

  const stopSpeaking = () => {
    speechRef.current?.stop();
    setSpeaking(false);
  };

  const askTutor = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed) return;
    setError('');

    if (!isSignedIn || !auth.currentUser) {
      setError(
        ar
          ? 'سجّل الدخول بحساب Google لتفعيل المدرس الصوتي المتصل بالذكاء الاصطناعي.'
          : 'Please sign in with Google to use the connected AI Voice Tutor.'
      );
      return;
    }

    setLoading(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const res = await fetch('/api/coach', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmed,
          lang,
          provider: 'gemini',
          subjects: subjects.map((s) => ({
            name: s.name,
            topicsDone: s.topicsDone,
            topicsTotal: s.topicsTotal,
          })),
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !data.text) {
        setError(data.error || (ar ? 'تعذّر الاتصال بالمدرس الآن.' : 'Could not reach the tutor.'));
        return;
      }
      setAiReply(data.text);
      if (autoSpeak) speakText(data.text);
    } catch {
      setError(ar ? 'حصل خطأ في الاتصال. جرّب مرة تانية.' : 'Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    setError('');
    try {
      const rec = new Ctor();
      rec.lang = ar ? 'ar-EG' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput(transcript);
          void askTutor(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setError(
          ar
            ? 'تعذّر استخدام الميكروفون. تأكد من صلاحية المايك في المتصفح.'
            : 'Could not access the microphone. Please check browser mic permissions.'
        );
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setError(
        ar
          ? 'الميكروفون غير متاح الآن. اكتب سؤالك أو جرّب مرة أخرى.'
          : 'Microphone unavailable right now. Type your question or try again.'
      );
    }
  };

  const quickSubjects = subjects.slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="aster-card rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-6 sm:p-8 text-center space-y-5">
        <div
          className={`mx-auto w-24 h-24 rounded-full flex items-center justify-center text-4xl border-2 transition-all ${
            listening
              ? 'border-rose-400 bg-rose-500/20 scale-110 animate-pulse'
              : speaking
              ? 'border-cyan-400 bg-cyan-500/20 scale-105'
              : 'border-violet-400/50 bg-violet-500/15'
          }`}
        >
          {listening ? '🎙️' : speaking ? '🔊' : '🤖'}
        </div>

        <div className="space-y-1">
          <h2 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            {ar ? 'المدرس الصوتي الذكي' : 'AI Voice Tutor'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar
              ? 'متصل بخدمة الذكاء الاصطناعي الآمنة في أستر للشرح والتفاعل الصوتي.'
              : 'Connected to Aster’s authenticated AI backend for spoken explanations.'}
          </p>
        </div>

        <div className="max-w-2xl mx-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0b1020] p-5 text-start text-sm leading-relaxed text-slate-800 dark:text-slate-100 whitespace-pre-wrap">
          {loading ? (
            <span className="inline-flex items-center gap-2 text-violet-500">
              <Loader2 className="w-4 h-4 animate-spin" />
              {ar ? 'جاري تجهيز الشرح...' : 'Preparing explanation...'}
            </span>
          ) : (
            reply
          )}
        </div>

        {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

        <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                const practicePrompt = ar
                  ? 'درّبني على محادثة إنجليزية قصيرة: ابدأ بتحية بسيطة وسؤال يومي ثم صحّح لي بلطف.'
                  : 'Let us practice a short English conversation: greet me simply, ask one daily question, and gently correct my reply.';
                setInput(practicePrompt);
                void askTutor(practicePrompt);
              }}
              className="px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-[11px] font-bold text-cyan-700 dark:text-cyan-300 transition-colors cursor-pointer disabled:opacity-50"
            >
              {ar ? '🗣️ تدريب محادثة إنجليزي' : '🗣️ English Speaking Practice'}
            </button>
            {quickSubjects.map((subj) => {
              const prompt = ar
                ? `اشرحلي أهم فكرة في مادة ${subj.name} باختصار وبأسلوب بسيط كأني أراجع للامتحان.`
                : `Briefly explain a key concept in ${subj.name} in simple exam-prep style.`;
              return (
                <button
                  key={subj.id}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setInput(prompt);
                    void askTutor(prompt);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-violet-500/25 bg-violet-500/10 hover:bg-violet-500/20 text-[11px] font-bold text-violet-700 dark:text-violet-200 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {ar ? `شرح سريع: ${subj.name}` : `Quick Brief: ${subj.name}`}
                </button>
              );
            })}
          </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {micSupported && (
            <button
              type="button"
              onClick={toggleMic}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                listening
                  ? 'bg-rose-500 text-white shadow-lg'
                  : 'aster-btn-pro'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              <span>
                {listening
                  ? ar
                    ? 'إيقاف التسجيل'
                    : 'Stop Listening'
                  : ar
                  ? 'تكلّم بسؤالك'
                  : 'Speak Question'}
              </span>
            </button>
          )}

          {ttsSupported && (
            <button
              type="button"
              onClick={() => (speaking ? stopSpeaking() : speakText(reply))}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>
                {speaking
                  ? ar
                    ? 'إيقاف الصوت'
                    : 'Stop Audio'
                  : ar
                  ? 'اقرأ الشرح بصوت'
                  : 'Read Aloud'}
              </span>
            </button>
          )}

          <select
            value={voice}
            onChange={(e) => setVoice(e.target.value as GeminiVoiceName)}
            aria-label={ar ? 'اختيار صوت Gemini' : 'Select Gemini voice'}
            className="px-3 py-2.5 rounded-xl text-[11px] font-semibold border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1020] text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-400 cursor-pointer"
          >
            {GEMINI_VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {ar ? v.ar : v.en}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setAutoSpeak((prev) => !prev)}
            className={`px-3.5 py-2.5 rounded-xl text-[11px] font-semibold border cursor-pointer ${
              autoSpeak
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-300 dark:border-white/15 text-slate-500'
            }`}
          >
            {ar
              ? autoSpeak
                ? 'القراءة التلقائية: شغالة'
                : 'القراءة التلقائية: مقفولة'
              : autoSpeak
              ? 'Auto-Speak: On'
              : 'Auto-Speak: Off'}
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void askTutor(input);
          }}
          className="max-w-2xl mx-auto flex gap-2.5 pt-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              ar
                ? 'اكتب سؤالك أو اضغط الميكروفون...'
                : 'Type your lesson question or tap the mic...'
            }
            className="flex-1 min-w-0 px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="aster-btn-pro inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{ar ? 'إرسال' : 'Ask'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
