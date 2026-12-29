import { auth } from '../firebase';
import { Lang } from '../types';

export type GeminiVoiceName = 'Puck' | 'Kore' | 'Charon' | 'Zephyr' | 'Fenrir';

export const GEMINI_VOICE_OPTIONS: { id: GeminiVoiceName; ar: string; en: string }[] = [
  { id: 'Puck', ar: 'طبيعي هادي (Puck)', en: 'Natural (Puck)' },
  { id: 'Kore', ar: 'صوت ناعم واضح (Kore)', en: 'Clear Soft (Kore)' },
  { id: 'Charon', ar: 'صوت رزين (Charon)', en: 'Calm Deep (Charon)' },
  { id: 'Zephyr', ar: 'صوت ودود (Zephyr)', en: 'Warm (Zephyr)' },
];

export function cleanTextForSpeech(text: string): string {
  return text
    .replace(/[*_`#>~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 550);
}

export interface GeminiSpeechController {
  speak: (
    text: string,
    lang: Lang,
    options?: {
      voice?: GeminiVoiceName;
      onStart?: () => void;
      onEnd?: () => void;
      onSource?: (source: 'gemini' | 'browser') => void;
    }
  ) => Promise<void>;
  stop: () => void;
}

export function createGeminiSpeechController(): GeminiSpeechController {
  let activeAudio: HTMLAudioElement | null = null;
  let activeRequestId = 0;

  const stop = () => {
    activeRequestId += 1;
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio.src = '';
      } catch {
        // Ignore cleanup errors
      }
      activeAudio = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const fallbackBrowserSpeak = (
    cleaned: string,
    lang: Lang,
    requestId: number,
    onStart?: () => void,
    onEnd?: () => void,
    onSource?: (source: 'gemini' | 'browser') => void
  ) => {
    if (requestId !== activeRequestId) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onEnd?.();
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(cleaned);
    utter.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
    utter.rate = 0.98;
    utter.onstart = () => {
      if (requestId === activeRequestId) {
        onSource?.('browser');
        onStart?.();
      }
    };
    utter.onend = () => {
      if (requestId === activeRequestId) onEnd?.();
    };
    utter.onerror = () => {
      if (requestId === activeRequestId) onEnd?.();
    };
    window.speechSynthesis.speak(utter);
  };

  const speak: GeminiSpeechController['speak'] = async (text, lang, options) => {
    const cleaned = cleanTextForSpeech(text);
    if (!cleaned) {
      options?.onEnd?.();
      return;
    }

    stop();
    const requestId = activeRequestId;

    const user = auth.currentUser;
    if (user) {
      try {
        const token = await user.getIdToken();
        if (requestId !== activeRequestId) return;
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            text: cleaned,
            lang,
            voice: options?.voice || 'Puck',
          }),
        });
        if (requestId !== activeRequestId) return;
        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64?: string;
            mimeType?: string;
          };
          if (data.audioBase64 && requestId === activeRequestId) {
            const mime = data.mimeType || 'audio/wav';
            const audio = new Audio(`data:${mime};base64,${data.audioBase64}`);
            activeAudio = audio;
            audio.onplay = () => {
              if (requestId === activeRequestId) {
                options?.onSource?.('gemini');
                options?.onStart?.();
              }
            };
            audio.onended = () => {
              if (activeAudio === audio) activeAudio = null;
              if (requestId === activeRequestId) options?.onEnd?.();
            };
            audio.onerror = () => {
              if (activeAudio === audio) activeAudio = null;
              fallbackBrowserSpeak(
                cleaned,
                lang,
                requestId,
                options?.onStart,
                options?.onEnd,
                options?.onSource
              );
            };
            await audio.play();
            return;
          }
        }
      } catch {
        // Fall through cleanly to browser speech if network or autoplay fails
      }
    }

    fallbackBrowserSpeak(
      cleaned,
      lang,
      requestId,
      options?.onStart,
      options?.onEnd,
      options?.onSource
    );
  };

  return { speak, stop };
}
