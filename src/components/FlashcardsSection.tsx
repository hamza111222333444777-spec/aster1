import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { auth } from '../firebase';
import { Lang, Subject } from '../types';

export type FlashcardStatus = 'new' | 'review' | 'mastered';

export interface FlashcardItem {
  id: string;
  subjectId: string;
  subjectName: string;
  front: string;
  back: string;
  status: FlashcardStatus;
  createdAt: number;
  lastReviewedAt?: number;
}

interface FlashcardsSectionProps {
  lang: Lang;
  subjects: Subject[];
  currentUid?: string;
}

function storageKeyFor(uid?: string): string {
  return `aster_flashcards_v1_${uid || auth.currentUser?.uid || 'guest_local'}`;
}

function loadCards(uid?: string): FlashcardItem[] {
  try {
    const raw = localStorage.getItem(storageKeyFor(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is FlashcardItem =>
          Boolean(c) &&
          typeof c.id === 'string' &&
          typeof c.front === 'string' &&
          typeof c.back === 'string'
      )
      .slice(0, 200);
  } catch {
    return [];
  }
}

function saveCards(uid: string | undefined, cards: FlashcardItem[]): void {
  try {
    localStorage.setItem(storageKeyFor(uid), JSON.stringify(cards.slice(0, 200)));
  } catch {
    // ignore storage quota errors
  }
}

export function FlashcardsSection({
  lang,
  subjects,
  currentUid,
}: FlashcardsSectionProps) {
  const ar = lang === 'ar';
  const [cards, setCards] = useState<FlashcardItem[]>(() => loadCards(currentUid));
  const [filterSubjectId, setFilterSubjectId] = useState<string>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [newSubjectId, setNewSubjectId] = useState<string>(subjects[0]?.id || 'general');
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCards(loadCards(currentUid));
  }, [currentUid]);

  useEffect(() => {
    saveCards(currentUid, cards);
  }, [currentUid, cards]);

  useEffect(() => {
    if (subjects.length > 0 && newSubjectId === 'general') {
      setNewSubjectId(subjects[0].id);
    }
  }, [subjects, newSubjectId]);

  const filteredCards = useMemo(() => {
    if (filterSubjectId === 'all') return cards;
    return cards.filter((c) => c.subjectId === filterSubjectId);
  }, [cards, filterSubjectId]);

  const safeIndex =
    filteredCards.length === 0 ? 0 : Math.min(activeIndex, filteredCards.length - 1);
  const activeCard = filteredCards[safeIndex] || null;

  const stats = useMemo(() => {
    const mastered = cards.filter((c) => c.status === 'mastered').length;
    const review = cards.filter((c) => c.status === 'review').length;
    const pct = cards.length > 0 ? Math.round((mastered / cards.length) * 100) : 0;
    return { total: cards.length, mastered, review, pct };
  }, [cards]);

  const handleAddCard = () => {
    const front = newFront.trim().slice(0, 260);
    const back = newBack.trim().slice(0, 420);
    if (!front || !back) return;
    const subj = subjects.find((s) => s.id === newSubjectId);
    const item: FlashcardItem = {
      id: `fc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      subjectId: subj?.id || 'general',
      subjectName: subj?.name || (ar ? 'عام' : 'General'),
      front,
      back,
      status: 'new',
      createdAt: Date.now(),
    };
    setCards((prev) => [item, ...prev].slice(0, 200));
    setFilterSubjectId('all');
    setActiveIndex(0);
    setFlipped(false);
    setNewFront('');
    setNewBack('');
  };

  const handleRateCard = (status: FlashcardStatus) => {
    if (!activeCard) return;
    setCards((prev) =>
      prev.map((c) =>
        c.id === activeCard.id ? { ...c, status, lastReviewedAt: Date.now() } : c
      )
    );
    setFlipped(false);
    if (filteredCards.length > 1) {
      setActiveIndex((prev) => (prev + 1) % filteredCards.length);
    }
  };

  const handleDeleteCard = (id: string) => {
    setCards((prev) => prev.filter((c) => c.id !== id));
    setFlipped(false);
    setActiveIndex(0);
  };

  const handleGenerateAiCards = async () => {
    const cleanTopic = aiTopic.trim();
    if (!cleanTopic || aiBusy) return;
    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError(
        ar
          ? 'سجّل دخول بحساب Google الأول لتوليد بطاقات بالذكاء الاصطناعي.'
          : 'Please sign in with Google first to generate AI flashcards.'
      );
      return;
    }
    setError('');
    setAiBusy(true);
    try {
      const idToken = await currentUser.getIdToken();
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          topic: cleanTopic,
          lang,
          count: 5,
          difficulty: 'medium',
          provider: 'auto',
          excludeQuestions: [],
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(payload.quiz)) {
        throw new Error(
          typeof payload?.error === 'string'
            ? payload.error
            : ar
              ? 'تعذّر توليد البطاقات الآن.'
              : 'Could not generate flashcards right now.'
        );
      }
      const subj =
        subjects.find((s) => s.id === newSubjectId) ||
        subjects.find((s) =>
          s.name.toLowerCase().includes(cleanTopic.toLowerCase())
        );
      const generated: FlashcardItem[] = payload.quiz
        .slice(0, 6)
        .map((q: { q?: string; options?: string[]; answer?: number; explain?: string }, i: number) => {
          const answerText =
            Array.isArray(q.options) && typeof q.answer === 'number'
              ? q.options[q.answer] || ''
              : '';
          const back = [answerText, q.explain].filter(Boolean).join('\n\n').trim();
          return {
            id: `fc_ai_${Date.now()}_${i}`,
            subjectId: subj?.id || 'general',
            subjectName: subj?.name || cleanTopic.slice(0, 40),
            front: String(q.q || '').trim().slice(0, 260),
            back: back.slice(0, 420),
            status: 'new' as FlashcardStatus,
            createdAt: Date.now() + i,
          };
        })
        .filter((c: FlashcardItem) => Boolean(c.front && c.back));

      if (generated.length === 0) {
        throw new Error(
          ar ? 'لم ترجع بطاقات صالحة، جرّب موضوعًا أوضح.' : 'No valid cards returned. Try a clearer topic.'
        );
      }
      setCards((prev) => [...generated, ...prev].slice(0, 200));
      setFilterSubjectId('all');
      setActiveIndex(0);
      setFlipped(false);
      setAiTopic('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : ar
            ? 'حصل خطأ أثناء توليد البطاقات.'
            : 'Failed to generate flashcards.'
      );
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Compact Mastery Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/80 p-3.5 text-center">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {ar ? 'إجمالي البطاقات' : 'Total Cards'}
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white mt-1">
            {stats.total}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/80 p-3.5 text-center">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {ar ? 'تحتاج مراجعة' : 'Needs Review'}
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400 mt-1">
            {stats.review}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121a30]/80 p-3.5 text-center">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {ar ? 'الإتقان' : 'Mastery'}
          </div>
          <div className="font-mono text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {stats.pct}%
          </div>
        </div>
      </div>

      {/* Interactive 3D Flip Deck */}
      <section className="rounded-3xl border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {ar ? 'البطاقات الذكية للمراجعة السريعة' : 'Smart Review Flashcards'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? 'اضغط على البطاقة لقلبها، وحدد مستواك في كل سؤال.'
                : 'Tap the card to flip and rate your recall.'}
            </p>
          </div>

          {subjects.length > 0 && (
            <select
              aria-label={ar ? 'تصفية حسب المادة' : 'Filter by subject'}
              value={filterSubjectId}
              onChange={(e) => {
                setFilterSubjectId(e.target.value);
                setActiveIndex(0);
                setFlipped(false);
              }}
              className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100"
            >
              <option value="all">{ar ? 'كل المواد' : 'All Subjects'}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {activeCard ? (
          <div className="space-y-4">
            <div style={{ perspective: '1000px' }}>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="relative w-full min-h-[190px] sm:min-h-[210px] rounded-2xl border border-slate-200 dark:border-white/15 bg-gradient-to-br from-slate-50 to-violet-50/60 dark:from-[#181d38] dark:to-[#11172d] p-6 text-center transition-transform duration-300 cursor-pointer flex flex-col items-center justify-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                style={{
                  transform: flipped ? 'rotateX(6deg) scale(1.01)' : 'none',
                }}
              >
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {activeCard.subjectName} · {safeIndex + 1} / {filteredCards.length} ·{' '}
                  {flipped
                    ? ar
                      ? 'الإجابة'
                      : 'Answer'
                    : ar
                      ? 'السؤال (اضغط للقلب)'
                      : 'Question (tap to flip)'}
                </div>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed max-w-2xl whitespace-pre-wrap">
                  {flipped ? activeCard.back : activeCard.front}
                </p>
                <div className="text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                  {activeCard.status === 'mastered'
                    ? ar
                      ? '✓ متقن'
                      : '✓ Mastered'
                    : activeCard.status === 'review'
                      ? ar
                        ? '↻ للمراجعة'
                        : '↻ Needs Review'
                      : ar
                        ? 'جديد'
                        : 'New'}
                </div>
              </button>
            </div>

            {/* Recall Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setActiveIndex((prev) =>
                      prev === 0 ? filteredCards.length - 1 : prev - 1
                    );
                  }}
                  aria-label={ar ? 'السابق' : 'Previous'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  {ar ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFlipped(false);
                    setActiveIndex((prev) => (prev + 1) % filteredCards.length);
                  }}
                  aria-label={ar ? 'التالي' : 'Next'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  {ar ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCard(activeCard.id)}
                  aria-label={ar ? 'حذف البطاقة' : 'Delete card'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRateCard('review')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-xs font-bold text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{ar ? 'راجعها تاني' : 'Review Again'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRateCard('mastered')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{ar ? 'حفظتها تمام' : 'Mastered'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-1.5">
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              {ar ? 'مفيش بطاقات مراجعة لحد دلوقتي' : 'No flashcards yet'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? 'اعمل أول بطاقة يدويًا أو ولّد 5 بطاقات بالذكاء الاصطناعي من تحت.'
                : 'Create your first card manually or generate 5 AI flashcards below.'}
            </p>
          </div>
        )}
      </section>

      {/* AI Flashcard Generator + Manual Add */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="rounded-2xl border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Sparkles className="w-4 h-4 text-violet-500" />
            <span>{ar ? 'توليد بطاقات بالذكاء الاصطناعي' : 'Generate AI Flashcards'}</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {ar
              ? 'اكتب اسم الدرس وهيتم إنشاء 5 بطاقات سؤال وإجابة جاهزة للمراجعة.'
              : 'Enter a lesson topic to generate 5 ready-to-flip study cards.'}
          </p>
          <div className="flex gap-2">
            <input
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  void handleGenerateAiCards();
                }
              }}
              placeholder={ar ? 'مثلاً: قوانين نيوتن، البناء الضوئي' : 'e.g. Newton laws, Photosynthesis'}
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={aiBusy || !aiTopic.trim()}
              onClick={() => void handleGenerateAiCards()}
              className="aster-btn-pro rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {aiBusy ? (ar ? 'جارٍ التوليد...' : 'Generating...') : ar ? 'ولّد 5 بطاقات' : 'Generate 5'}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
              <Plus className="w-4 h-4 text-emerald-500" />
              {ar ? 'إضافة بطاقة يدويًا' : 'Add Custom Card'}
            </span>
            {subjects.length > 0 && (
              <select
                value={newSubjectId}
                onChange={(e) => setNewSubjectId(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-800 dark:text-slate-100"
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <input
            value={newFront}
            onChange={(e) => setNewFront(e.target.value)}
            placeholder={ar ? 'السؤال (الوجه الأمامي)' : 'Question (front)'}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100"
          />
          <div className="flex gap-2">
            <input
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  handleAddCard();
                }
              }}
              placeholder={ar ? 'الإجابة المختصرة (الوجه الخلفي)' : 'Answer (back)'}
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddCard}
              disabled={!newFront.trim() || !newBack.trim()}
              className="rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              {ar ? 'إضافة' : 'Add'}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
