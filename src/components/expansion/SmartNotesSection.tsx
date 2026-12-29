import { useEffect, useState } from 'react';
import { BookOpen, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { Lang, Subject } from '../../types';

export interface SmartNote {
  id: string;
  title: string;
  body: string;
  subjectName?: string;
  createdAt: number;
}

interface SmartNotesSectionProps {
  lang: Lang;
  uid: string;
  subjects: Subject[];
  onAskTutor?: (prompt: string) => void;
}

export function getSmartNotesStorageKey(uid: string): string {
  return `aster_smart_notes_v1_${uid || 'guest'}`;
}

export function loadSmartNotesCount(uid: string): number {
  try {
    const raw = localStorage.getItem(getSmartNotesStorageKey(uid));
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function SmartNotesSection({
  lang,
  uid,
  subjects,
  onAskTutor,
}: SmartNotesSectionProps) {
  const ar = lang === 'ar';
  const storageKey = getSmartNotesStorageKey(uid);

  const [notes, setNotes] = useState<SmartNote[]>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setNotes(Array.isArray(parsed) ? parsed : []);
    } catch {
      setNotes([]);
    }
  }, [storageKey]);

  const persist = (next: SmartNote[]) => {
    setNotes(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore quota errors gracefully
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanBody = body.trim();
    if (!cleanTitle || !cleanBody) {
      setError(
        ar
          ? 'اكتب عنوان الملاحظة والمحتوى أولاً.'
          : 'Please enter both a title and note content.'
      );
      return;
    }
    setError('');
    const newNote: SmartNote = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title: cleanTitle,
      body: cleanBody,
      subjectName: subjectName || undefined,
      createdAt: Date.now(),
    };
    persist([newNote, ...notes]);
    setTitle('');
    setBody('');
  };

  const handleDelete = (id: string) => {
    persist(notes.filter((n) => n.id !== id));
  };

  const q = search.trim().toLowerCase();
  const filtered = q
    ? notes.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q) ||
          (n.subjectName || '').toLowerCase().includes(q)
      )
    : notes;

  return (
    <div className="space-y-6">
      <div className="aster-card rounded-3xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500/20 to-cyan-400/20 text-cyan-600 dark:text-cyan-300 border border-cyan-400/25">
              <BookOpen className="w-5 h-5" />
            </span>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {ar ? 'الملاحظات الذكية' : 'Aster Smart Notes'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'دفترك الدراسي السريع — محفوظ تلقائياً على حسابك بهذا الجهاز.'
                  : 'Your fast study notebook — saved automatically for your account on this device.'}
              </p>
            </div>
          </div>

          <span className="font-mono text-xs font-bold tabular-nums px-3 py-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
            {notes.length} {ar ? 'ملاحظة' : 'notes'}
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={ar ? 'عنوان الملاحظة...' : 'Note title...'}
              className="sm:col-span-2 w-full px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
            <select
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
            >
              <option value="">{ar ? 'بدون مادة محددة' : 'General / No Subject'}</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder={
              ar
                ? 'اكتب ملخص الدرس أو النقاط المهمة هنا...'
                : 'Write lesson summaries, formulas, or key takeaways...'
            }
            className="w-full px-4 py-3 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-y"
          />

          {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="submit"
              className="aster-btn-pro inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{ar ? 'حفظ الملاحظة' : 'Save Note'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Search & Notes List */}
      <div className="space-y-4">
        {notes.length > 0 && (
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={ar ? 'ابحث في ملاحظاتك...' : 'Search your notes...'}
              className="w-full ps-10 pe-4 py-2.5 text-base sm:text-sm rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-8 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {notes.length === 0
              ? ar
                ? 'لا توجد ملاحظات بعد. اكتب أول ملاحظة لتبدأ مكتبتك الدراسية.'
                : 'No notes yet. Save your first note to start building your study library.'
              : ar
                ? 'لا توجد ملاحظات مطابقة للبحث.'
                : 'No notes match your search.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((note) => (
              <div
                key={note.id}
                className="aster-card rounded-2xl border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#111626]/90 backdrop-blur-xl p-5 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white truncate">
                      {note.title}
                    </h3>
                    {note.subjectName && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-lg bg-violet-500/15 text-violet-700 dark:text-violet-200 text-[10px] font-bold">
                        {note.subjectName}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(note.id)}
                    aria-label={ar ? 'حذف الملاحظة' : 'Delete note'}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                  {note.body}
                </p>

                <div className="mt-auto pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 dark:border-white/10">
                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                    {new Date(note.createdAt).toLocaleDateString(ar ? 'ar-EG' : 'en-US')}
                  </span>

                  {onAskTutor && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskTutor(
                          ar
                            ? `لخّص الملاحظة التالية واختبرني في أهم 3 أسئلة منها:\nالعنوان: ${note.title}\n${note.body.slice(0, 600)}`
                            : `Summarize this note and quiz me with 3 key questions:\nTitle: ${note.title}\n${note.body.slice(0, 600)}`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-700 dark:text-cyan-300 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>{ar ? 'لخّص واختبرني بالذكاء' : 'Summarize & Quiz'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
