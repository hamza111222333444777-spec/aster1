import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, RotateCcw, Shield, Sparkles, Swords, XCircle } from 'lucide-react';
import { auth } from '../../firebase';
import { Lang, Subject } from '../../types';
import { BOSS_TIERS, BossQuestion, BossTier } from '../../utils/asterExpansion';
import { playBadgeUnlockSound, playTaskCompleteSound } from '../../utils/sound';

interface BossChallengesSectionProps {
  lang: Lang;
  subjects: Subject[];
  isSignedIn: boolean;
  soundEnabled: boolean;
}

export function BossChallengesSection({
  lang,
  subjects,
  isSignedIn,
  soundEnabled,
}: BossChallengesSectionProps) {
  const ar = lang === 'ar';
  const [topicInput, setTopicInput] = useState(subjects[0]?.name || '');
  const [activeBoss, setActiveBoss] = useState<BossTier | null>(null);
  const [questions, setQuestions] = useState<BossQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!activeBoss || finished || loading || timeLeft <= 0) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeBoss, finished, loading, timeLeft]);

  const startBoss = async (boss: BossTier) => {
    setActiveBoss(boss);
    setFinished(false);
    setIdx(0);
    setSelected(null);
    setCorrectCount(0);
    setNotice('');
    setTimeLeft(boss.timeLimitSec);

    const chosenTopic = topicInput.trim();
    if (isSignedIn && chosenTopic && auth.currentUser) {
      setLoading(true);
      try {
        const token = await auth.currentUser.getIdToken();
        const res = await fetch('/api/quiz', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            topic: chosenTopic,
            count: boss.hp,
            difficulty: boss.difficulty,
            lang,
            provider: 'gemini',
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { quiz?: BossQuestion[] };
          if (Array.isArray(data.quiz) && data.quiz.length > 0) {
            setQuestions(data.quiz.slice(0, boss.hp));
            setLoading(false);
            return;
          }
        }
        setNotice(
          ar
            ? 'استخدمنا أسئلة التحدي الجاهزة مؤقتاً.'
            : 'Using built-in challenge questions for this run.'
        );
      } catch {
        setNotice(
          ar
            ? 'استخدمنا أسئلة التحدي الجاهزة مؤقتاً.'
            : 'Using built-in challenge questions for this run.'
        );
      } finally {
        setLoading(false);
      }
    }

    setQuestions(ar ? boss.fallbackQuestionsAr : boss.fallbackQuestionsEn);
  };

  const handleAnswer = (choiceIdx: number) => {
    if (selected !== null || finished || !questions[idx]) return;
    setSelected(choiceIdx);
    const isCorrect = choiceIdx === questions[idx].answer;
    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      if (soundEnabled) playTaskCompleteSound();
    }
  };

  const handleNext = () => {
    if (idx + 1 >= questions.length) {
      setFinished(true);
      if (correctCount >= Math.ceil(questions.length * 0.6) && soundEnabled) {
        playBadgeUnlockSound();
      }
      return;
    }
    setIdx((prev) => prev + 1);
    setSelected(null);
  };

  if (activeBoss) {
    const total = Math.max(1, questions.length);
    const hpRemaining = Math.max(0, total - correctCount);
    const hpPct = Math.round((hpRemaining / total) * 100);
    const victory = finished && correctCount >= Math.ceil(total * 0.6);
    const currentQ = questions[idx];

    return (
      <div className="space-y-5">
        <div className="rounded-3xl border border-violet-500/35 bg-white dark:bg-[#13172d] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl leading-none">{activeBoss.emoji}</span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                  {ar ? activeBoss.nameAr : activeBoss.nameEn}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {ar ? `السؤال ${Math.min(idx + 1, total)} من ${total}` : `Question ${Math.min(idx + 1, total)} of ${total}`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                <Clock className="w-4 h-4" />
                {timeLeft}s
              </span>
              <button
                type="button"
                onClick={() => setActiveBoss(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ar ? 'رجوع' : 'Exit'}</span>
              </button>
            </div>
          </div>

          {/* Boss HP Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-[11px] font-mono font-bold tabular-nums text-rose-500">
              <span>{ar ? 'طاقة الخصم' : 'BOSS HP'}</span>
              <span>
                {hpRemaining} / {total}
              </span>
            </div>
            <div className="h-3 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-400 transition-all duration-500"
                style={{ width: `${hpPct}%` }}
              />
            </div>
          </div>

          {notice && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300">{notice}</p>
          )}
        </div>

        {loading ? (
          <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] py-16 flex flex-col items-center gap-3">
            <Loader2 className="w-7 h-7 animate-spin text-violet-500" />
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {ar ? 'جاري تجهيز أسئلة المعركة...' : 'Preparing battle questions...'}
            </p>
          </div>
        ) : finished ? (
          <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-8 text-center space-y-4">
            <div className="text-6xl leading-none">{victory ? '🏆' : '🛡️'}</div>
            <h3 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              {victory
                ? ar
                  ? 'انتصار أسطوري!'
                  : 'Boss Defeated!'
                : ar
                ? 'محاولة قوية! جرّب تاني'
                : 'Strong Attempt! Try Again'}
            </h3>
            <p className="font-mono text-base font-bold text-violet-600 dark:text-violet-300 tabular-nums">
              {correctCount} / {total} {ar ? 'إجابات صحيحة' : 'correct'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {ar
                ? 'كل معركة بترفع إتقانك! لزيادة الـ XP والنجوم الحقيقية ابدأ جلسة تركيز في ساحة التركيز.'
                : 'Battles sharpen mastery. Log real focus sessions in Focus Arena to earn unified XP & stars.'}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void startBoss(activeBoss)}
                className="aster-btn-pro px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {ar ? 'إعادة المعركة' : 'Rematch'}
              </button>
              <button
                type="button"
                onClick={() => setActiveBoss(null)}
                className="px-5 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-white/15 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                {ar ? 'اختيار تحدٍ آخر' : 'Choose Another Boss'}
              </button>
            </div>
          </div>
        ) : currentQ ? (
          <div className="rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-6 space-y-5">
            <h3 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {currentQ.q}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options.map((opt, optIdx) => {
                const picked = selected === optIdx;
                const isRight = optIdx === currentQ.answer;
                let cls =
                  'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] hover:border-violet-400 text-slate-900 dark:text-slate-100';
                if (selected !== null) {
                  if (isRight) {
                    cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200';
                  } else if (picked && !isRight) {
                    cls = 'border-rose-500 bg-rose-500/15 text-rose-800 dark:text-rose-200';
                  }
                }
                return (
                  <button
                    key={optIdx}
                    type="button"
                    disabled={selected !== null}
                    onClick={() => handleAnswer(optIdx)}
                    className={`rounded-2xl border p-4 text-start text-sm font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${cls}`}
                  >
                    <span>{opt}</span>
                    {selected !== null && isRight && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    {selected !== null && picked && !isRight && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <div className="rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 flex-1 min-w-[200px]">
                  <strong className="me-1">{ar ? 'التفسير:' : 'Explanation:'}</strong>
                  {currentQ.explain}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="aster-btn-pro px-4 py-2 rounded-xl text-xs font-bold cursor-pointer shrink-0"
                >
                  {idx + 1 >= total ? (ar ? 'عرض النتيجة' : 'Finish Battle') : ar ? 'السؤال التالي' : 'Next'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Optional AI Topic Input */}
      <div className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-5 space-y-3">
        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
          <Sparkles className="w-4 h-4 text-violet-500" />
          <span>{ar ? 'موضوع المعركة (اختياري بالذكاء الاصطناعي)' : 'Custom Battle Topic (Optional AI)'}</span>
        </div>
        <input
          type="text"
          value={topicInput}
          onChange={(e) => setTopicInput(e.target.value)}
          placeholder={
            ar
              ? 'مثال: الفيزياء، القواعد، المعادلات... (أو اتركه للأسئلة الجاهزة)'
              : 'e.g. Algebra, Photosynthesis, Grammar (or leave blank for built-in quiz)'
          }
          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {isSignedIn
            ? ar
              ? 'عند إدخال موضوع سيتم توليد أسئلة مخصصة عبر خادم AI المتصل بحسابك.'
              : 'With a topic, questions are generated via the connected AI service.'
            : ar
            ? 'سجّل الدخول لتوليد أسئلة مخصصة لأي درس، أو العب بالأسئلة الجاهزة الآن!'
            : 'Sign in for AI-generated lesson questions, or battle with built-in quizzes now!'}
        </p>
      </div>

      {/* Boss Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {BOSS_TIERS.map((boss) => (
          <div
            key={boss.id}
            className="au-world-card rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111626] p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-5xl leading-none select-none">{boss.emoji}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300">
                  <Shield className="w-3 h-3" />
                  {boss.hp} HP · {boss.timeLimitSec}s
                </span>
              </div>
              <h3 className="font-display text-xl font-extrabold text-slate-900 dark:text-white">
                {ar ? boss.nameAr : boss.nameEn}
              </h3>
              <p className="text-xs text-amber-600 dark:text-amber-300 font-semibold">
                {ar ? boss.rewardLabelAr : boss.rewardLabelEn}
              </p>
            </div>

            <button
              type="button"
              onClick={() => void startBoss(boss)}
              className="aster-btn-pro w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              <span>{ar ? 'ابدأ المعركة' : 'Start Battle'}</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
