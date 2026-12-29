# كود إضافة الذكاء الاصطناعي: كله في ملف واحد

## 1) تعديلات صغيرة في ملفات موجودة

### `src/types.ts`
```ts
export type NavTab = 'arena' | 'subjects' | 'challenges' | 'activities' | 'break' | 'history' | 'coach';
```

### `src/i18n.ts` (ضيف السطر في 3 أماكن بجنب navHistory)
```ts
// في الـ interface
  navHistory: string;
  navCoach: string;

// في النسخة الإنجليزي
    navHistory: 'Community & Log',
    navCoach: 'AI Coach',

// في النسخة العربي
    navHistory: 'المجتمع والسجل',
    navCoach: 'المساعد الذكي',
```

### `src/components/TopBar.tsx` (جوه navItems)
```tsx
    { id: 'history', label: t.navHistory },
    { id: 'coach', label: t.navCoach },
```

### `src/App.tsx`
الـ import فوق مع باقي الـ imports:
```tsx
import { AICoachView } from './components/AICoachView';
```
وقبل `{activeTab === 'subjects' && (`:
```tsx
        {activeTab === 'coach' && (
          <AICoachView lang={lang} subjects={activeSubjects} />
        )}
```

### `package.json` (الـ scripts)
```json
"dev": "tsx server.ts",
"build": "vite build && esbuild server.ts --bundle --platform=node --format=esm --packages=external --outfile=server.js",
"start": "node server.js"
```

## 2) ملف جديد: `server.ts` (في الفولدر الرئيسي)
```ts
import express from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '100kb' }));
const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const clip = (v: unknown, n: number) => String(v ?? '').slice(0, n);

app.post('/api/coach', async (req, res) => {
  try {
    const lang = req.body.lang === 'ar' ? 'Arabic' : 'English';
    const subjects = (Array.isArray(req.body.subjects) ? req.body.subjects : []).slice(0, 20)
      .map((s: any) => `${clip(s.name, 60)} (${Number(s.topicsDone) || 0}/${Number(s.topicsTotal) || 0} topics)`).join('; ');
    const history = (Array.isArray(req.body.history) ? req.body.history : []).slice(-12)
      .map((m: any) => ({ role: m.role === 'model' ? 'model' : 'user', parts: [{ text: clip(m.text, 2000) }] }));
    history.push({ role: 'user', parts: [{ text: clip(req.body.message, 2000) }] });
    const r = await ai.models.generateContent({
      model: MODEL,
      contents: history,
      config: {
        systemInstruction: `You are a friendly study coach inside a study-challenge app. Reply in ${lang}. Be concise, explain step by step, and encourage the student. The student's subjects: ${subjects || 'none yet'}.`,
      },
    });
    res.json({ text: r.text ?? '' });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'AI request failed' });
  }
});

app.post('/api/quiz', async (req, res) => {
  try {
    const lang = req.body.lang === 'ar' ? 'Arabic' : 'English';
    const topic = clip(req.body.topic, 200);
    const count = Math.min(10, Math.max(1, Number(req.body.count) || 5));
    const r = await ai.models.generateContent({
      model: MODEL,
      contents: `Write ${count} multiple-choice questions in ${lang} about: ${topic}. Return ONLY a JSON array of objects: {"q": string, "options": [4 strings], "answer": index 0-3, "explain": short string}.`,
      config: { responseMimeType: 'application/json' },
    });
    const quiz = JSON.parse(r.text ?? '[]');
    res.json({ quiz: Array.isArray(quiz) ? quiz : [] });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'AI request failed' });
  }
});

async function start() {
  if (process.env.NODE_ENV === 'production') {
    const dist = path.resolve(process.cwd(), 'dist');
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }
  app.listen(PORT, '0.0.0.0', () => console.log(`http://localhost:${PORT}`));
}
start();
```

## 3) ملف جديد: `src/components/AICoachView.tsx`
```tsx
import { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { Lang, Subject } from '../types';

interface Props { lang: Lang; subjects: Subject[] }
interface Msg { role: 'user' | 'model'; text: string }
interface Q { q: string; options: string[]; answer: number; explain: string }

const L = {
  en: { title: 'AI Study Coach', ask: 'Ask anything about your studies…', send: 'Send', quiz: 'Quick quiz', topic: 'Topic (e.g. Photosynthesis)', make: 'Make quiz', err: 'Something went wrong. Try again.', hello: 'Hi! Ask me to explain a lesson or plan your revision.' },
  ar: { title: 'المساعد الذكي للمذاكرة', ask: 'اسأل أي حاجة عن مذاكرتك…', send: 'إرسال', quiz: 'كويز سريع', topic: 'الموضوع (مثلاً: البناء الضوئي)', make: 'اعمل كويز', err: 'حصل خطأ. جرّب تاني.', hello: 'أهلاً! اطلب مني أشرح درس أو أعملك خطة مراجعة.' },
};

async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error('bad');
  return r.json();
}

export function AICoachView({ lang, subjects }: Props) {
  const x = L[lang];
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'model', text: x.hello }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [topic, setTopic] = useState('');
  const [quiz, setQuiz] = useState<Q[]>([]);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [error, setError] = useState('');

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    setInput(''); setError(''); setBusy(true);
    const history = msgs.slice(1);
    setMsgs(m => [...m, { role: 'user', text }]);
    try {
      const d = await post('/api/coach', { message: text, history, lang, subjects });
      setMsgs(m => [...m, { role: 'model', text: d.text }]);
    } catch { setError(x.err); }
    setBusy(false);
  }

  async function makeQuiz() {
    if (!topic.trim() || busy) return;
    setError(''); setBusy(true); setPicked({}); setQuiz([]);
    try { setQuiz((await post('/api/quiz', { topic, lang, count: 5 })).quiz); } catch { setError(x.err); }
    setBusy(false);
  }

  const card = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-4';
  const field = 'flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-slate-100';
  const btn = 'inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-900 disabled:opacity-50 cursor-pointer';

  return (
    <div className="space-y-6">
      <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-slate-100"><Sparkles size={20} />{x.title}</h2>
      {error && <p role="alert" className="text-sm text-rose-500">{error}</p>}

      <section className={card}>
        <div className="max-h-96 space-y-3 overflow-y-auto pb-3">
          {msgs.map((m, i) => (
            <div key={i} className={m.role === 'user' ? 'text-end' : 'text-start'}>
              <span className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === 'user' ? 'bg-amber-500 text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'}`}>{m.text}</span>
            </div>
          ))}
          {busy && <p className="text-sm text-slate-500">…</p>}
        </div>
        <div className="flex gap-2">
          <input className={field} value={input} placeholder={x.ask} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} />
          <button type="button" className={btn} onClick={send} disabled={busy}><Send size={16} />{x.send}</button>
        </div>
      </section>

      <section className={card}>
        <h3 className="mb-3 font-semibold text-slate-900 dark:text-slate-100">{x.quiz}</h3>
        <div className="flex gap-2">
          <input className={field} list="coach-subjects" value={topic} placeholder={x.topic} onChange={e => setTopic(e.target.value)} />
          <datalist id="coach-subjects">{subjects.map(s => <option key={s.id} value={s.name} />)}</datalist>
          <button type="button" className={btn} onClick={makeQuiz} disabled={busy}>{x.make}</button>
        </div>
        <div className="mt-4 space-y-4">
          {quiz.map((q, qi) => (
            <div key={qi}>
              <p className="mb-2 text-sm font-medium text-slate-900 dark:text-slate-100">{qi + 1}. {q.q}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((o, oi) => {
                  const chosen = picked[qi] !== undefined, right = oi === q.answer;
                  const tone = !chosen ? 'border-slate-300 dark:border-slate-700' : right ? 'border-emerald-500 bg-emerald-500/10' : picked[qi] === oi ? 'border-rose-500 bg-rose-500/10' : 'border-slate-300 dark:border-slate-700';
                  return <button key={oi} type="button" disabled={chosen} onClick={() => setPicked(p => ({ ...p, [qi]: oi }))} className={`rounded-lg border px-3 py-2 text-start text-sm text-slate-900 dark:text-slate-100 cursor-pointer ${tone}`}>{o}</button>;
                })}
              </div>
              {picked[qi] !== undefined && <p className="mt-2 text-xs text-slate-500">{q.explain}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
```

## ملحوظة
لازم `GEMINI_API_KEY` يكون متضاف في Secrets بتاعة AI Studio عشان السيرفر يشتغل.
