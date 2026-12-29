import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bell,
  CheckCircle2,
  Download,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { Lang, StudySession, Subject, UserProfile } from '../types';
import { computeStudyXp, getScholarRank } from '../utils/scholarRank';
import { getSmartNotesStorageKey } from './expansion/SmartNotesSection';
import { getPlannerStorageKey } from './expansion/StudyPlannerSection';

type IntelTab = 'analytics' | 'reminders' | 'certificates' | 'search' | 'identity';

interface ActivityEntry {
  id: string;
  title: string;
  date: string;
}

interface ReminderEntry {
  id: string;
  title: string;
  time: string;
  done: boolean;
  notified: boolean;
}

interface CertificateRecord {
  id: string;
  name: string;
  course: string;
  date: string;
}

interface IdentityData {
  name: string;
  goal: string;
  subject: string;
  bio: string;
}

interface IntelStore {
  events: ActivityEntry[];
  reminders: ReminderEntry[];
  certificates: CertificateRecord[];
  identity: IdentityData;
}

interface SearchHit {
  kind: 'subject' | 'session' | 'note' | 'task' | 'flashcard';
  title: string;
  detail: string;
}

interface AsterIntelligenceHubProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
  profile: UserProfile;
  subjects: Subject[];
  sessions: StudySession[];
}

declare global {
  interface Window {
    AsterCore?: {
      track: (title: string) => void;
      getAnalytics: () => {
        xp: number;
        stars: number;
        level: number;
        events: number;
      };
    };
  }
}

function getIntelKey(uid: string): string {
  return `aster_intelligence_v2_${uid || 'guest'}`;
}

function loadIntelStore(uid: string): IntelStore {
  const empty: IntelStore = {
    events: [],
    reminders: [],
    certificates: [],
    identity: { name: '', goal: '', subject: '', bio: '' },
  };
  try {
    const raw = localStorage.getItem(getIntelKey(uid));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<IntelStore>;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      reminders: Array.isArray(parsed.reminders) ? parsed.reminders : [],
      certificates: Array.isArray(parsed.certificates) ? parsed.certificates : [],
      identity: {
        name: typeof parsed.identity?.name === 'string' ? parsed.identity.name : '',
        goal: typeof parsed.identity?.goal === 'string' ? parsed.identity.goal : '',
        subject: typeof parsed.identity?.subject === 'string' ? parsed.identity.subject : '',
        bio: typeof parsed.identity?.bio === 'string' ? parsed.identity.bio : '',
      },
    };
  } catch {
    return empty;
  }
}

function downloadCertificatePng(cert: CertificateRecord, ar: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 1400;
  canvas.height = 920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Classic cream certificate background with double violet border
  ctx.fillStyle = '#f8f4e9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#6d4aff';
  ctx.lineWidth = 14;
  ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

  ctx.strokeStyle = '#987bce';
  ctx.lineWidth = 4;
  ctx.strokeRect(58, 58, canvas.width - 116, canvas.height - 116);

  ctx.direction = ar ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';

  ctx.fillStyle = '#6d4aff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('ASTER PRO', canvas.width / 2, 165);

  ctx.fillStyle = '#3b2478';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(ar ? 'شهادة إنجاز' : 'Certificate of Achievement', canvas.width / 2, 265);

  ctx.fillStyle = '#475569';
  ctx.font = '32px sans-serif';
  ctx.fillText(
    ar ? 'تشهد منصة Aster Pro بأن' : 'This certifies that',
    canvas.width / 2,
    355
  );

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(cert.name, canvas.width / 2, 450);

  ctx.fillStyle = '#475569';
  ctx.font = '30px sans-serif';
  ctx.fillText(
    ar ? 'قد أتم بنجاح إنجاز:' : 'has successfully completed:',
    canvas.width / 2,
    535
  );

  ctx.fillStyle = '#0e7490';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText(cert.course, canvas.width / 2, 620);

  ctx.fillStyle = '#64748b';
  ctx.font = '26px sans-serif';
  ctx.fillText(
    `${ar ? 'تاريخ الإنجاز: ' : 'Date: '}${cert.date}`,
    canvas.width / 2,
    720
  );

  ctx.fillStyle = '#6d4aff';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText('✦ ASTER PRO · LEARNING UNIVERSE ✦', canvas.width / 2, 815);

  const link = document.createElement('a');
  link.download = `aster-certificate-${cert.date}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function AsterIntelligenceHub({
  open,
  onClose,
  lang,
  profile,
  subjects,
  sessions,
}: AsterIntelligenceHubProps) {
  const ar = lang === 'ar';
  const storageKey = getIntelKey(profile.uid);
  const unifiedXp = computeStudyXp(profile);
  const scholarRank = getScholarRank(profile.totalMinutes);

  const [tab, setTab] = useState<IntelTab>('analytics');
  const [store, setStore] = useState<IntelStore>(() => loadIntelStore(profile.uid));
  const [feedback, setFeedback] = useState('');

  // Form states
  const [activityTitle, setActivityTitle] = useState('');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [certName, setCertName] = useState(profile.displayName || '');
  const [certCourse, setCertCourse] = useState('');
  const [certDate, setCertDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activeCert, setActiveCert] = useState<CertificateRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchHit[] | null>(null);
  const [identityDraft, setIdentityDraft] = useState<IdentityData>(
    () => loadIntelStore(profile.uid).identity
  );

  useEffect(() => {
    const loaded = loadIntelStore(profile.uid);
    setStore(loaded);
    setIdentityDraft(loaded.identity);
    if (!certName && profile.displayName) {
      setCertName(profile.displayName);
    }
  }, [profile.uid, profile.displayName]);

  const persist = (next: IntelStore) => {
    setStore(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === msg ? '' : curr));
    }, 3500);
  };

  // Safe activity-only bridge (NEVER mutates real Firestore XP or stars)
  useEffect(() => {
    window.AsterCore = {
      track: (title: string) => {
        const clean = String(title || '').trim();
        if (!clean) return;
        setStore((prev) => {
          const next: IntelStore = {
            ...prev,
            events: [
              { id: `${Date.now()}`, title: clean, date: new Date().toISOString() },
              ...prev.events,
            ].slice(0, 100),
          };
          try {
            localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            // Ignore
          }
          return next;
        });
      },
      getAnalytics: () => ({
        xp: unifiedXp,
        stars: profile.stars,
        level: scholarRank.level,
        events: store.events.length,
      }),
    };
  }, [storageKey, unifiedXp, profile.stars, scholarRank.level, store.events.length]);

  // Background reminder check every 15s
  useEffect(() => {
    const timer = window.setInterval(() => {
      setStore((prev) => {
        let changed = false;
        const now = Date.now();
        const reminders = prev.reminders.map((r) => {
          if (!r.done && !r.notified && new Date(r.time).getTime() <= now) {
            changed = true;
            if ('Notification' in window && Notification.permission === 'granted') {
              try {
                new Notification(ar ? 'تذكير أستر' : 'Aster Reminder', { body: r.title });
              } catch {
                // Ignore blocked notifications
              }
            }
            return { ...r, notified: true };
          }
          return r;
        });
        if (!changed) return prev;
        const next = { ...prev, reminders };
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [ar, storageKey]);

  const activeDays = useMemo(() => {
    const set = new Set<string>();
    sessions.forEach((s) => {
      if (s.studyDate) set.add(s.studyDate);
    });
    store.events.forEach((e) => {
      if (e.date) set.add(e.date.slice(0, 10));
    });
    return set.size;
  }, [sessions, store.events]);

  if (!open) return null;

  const tabs: { id: IntelTab; labelAr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'analytics', labelAr: 'التحليلات', labelEn: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'reminders', labelAr: 'التذكيرات', labelEn: 'Reminders', icon: <Bell className="w-4 h-4" /> },
    { id: 'certificates', labelAr: 'الشهادات', labelEn: 'Certificates', icon: <Award className="w-4 h-4" /> },
    { id: 'search', labelAr: 'البحث الذكي', labelEn: 'Smart Search', icon: <Search className="w-4 h-4" /> },
    { id: 'identity', labelAr: 'هويتي', labelEn: 'Identity', icon: <User className="w-4 h-4" /> },
  ];

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = activityTitle.trim();
    if (!clean) return;
    persist({
      ...store,
      events: [
        { id: `${Date.now()}`, title: clean, date: new Date().toISOString() },
        ...store.events,
      ].slice(0, 100),
    });
    setActivityTitle('');
    flash(ar ? 'تم تسجيل النشاط في يومياتك.' : 'Activity logged to your journal.');
  };

  const handleEnableNotifications = () => {
    if (!('Notification' in window)) {
      flash(
        ar
          ? 'المتصفح الحالي لا يدعم الإشعارات.'
          : 'This browser does not support notifications.'
      );
      return;
    }
    Notification.requestPermission()
      .then((perm) => {
        flash(
          perm === 'granted'
            ? ar
              ? 'تم تفعيل إشعارات المتصفح بنجاح.'
              : 'Browser notifications enabled.'
            : ar
              ? 'لم يتم السماح بالإشعارات.'
              : 'Notification permission was not granted.'
        );
      })
      .catch(() => {
        flash(ar ? 'تعذّر تفعيل الإشعارات.' : 'Could not enable notifications.');
      });
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reminderTitle.trim();
    if (!clean || !reminderTime) {
      flash(
        ar
          ? 'أدخل عنوان المهمة وموعدها أولاً.'
          : 'Please enter a task title and future time.'
      );
      return;
    }
    const ts = new Date(reminderTime).getTime();
    if (!Number.isFinite(ts) || ts <= Date.now()) {
      flash(ar ? 'اختر موعداً في المستقبل.' : 'Please choose a future time.');
      return;
    }
    persist({
      ...store,
      reminders: [
        {
          id: `${Date.now()}`,
          title: clean,
          time: new Date(ts).toISOString(),
          done: false,
          notified: false,
        },
        ...store.reminders,
      ],
    });
    setReminderTitle('');
    setReminderTime('');
    flash(ar ? 'تمت إضافة التذكير.' : 'Reminder added.');
  };

  const handleCreateCert = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = certName.trim();
    const cleanCourse = certCourse.trim();
    if (!cleanName || !cleanCourse) {
      flash(ar ? 'أدخل الاسم واسم الإنجاز.' : 'Enter both name and achievement.');
      return;
    }
    const record: CertificateRecord = {
      id: `${Date.now()}`,
      name: cleanName,
      course: cleanCourse,
      date: certDate || new Date().toISOString().slice(0, 10),
    };
    setActiveCert(record);
    persist({
      ...store,
      certificates: [record, ...store.certificates].slice(0, 20),
    });
    flash(ar ? 'تم إنشاء الشهادة بنجاح!' : 'Certificate generated!');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const hits: SearchHit[] = [];

    subjects.forEach((s) => {
      if (s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)) {
        hits.push({
          kind: 'subject',
          title: s.name,
          detail: `${s.topicsDone}/${s.topicsTotal} ${ar ? 'دروس' : 'topics'}`,
        });
      }
    });

    sessions.forEach((s) => {
      if (
        s.subjectName.toLowerCase().includes(q) ||
        s.goalNote.toLowerCase().includes(q)
      ) {
        hits.push({
          kind: 'session',
          title: s.subjectName,
          detail: `${s.durationMinutes}m · ${s.studyDate}`,
        });
      }
    });

    // Safe structured search in Smart Notes, Study Planner, and Flashcards for THIS user only
    try {
      const notesRaw = localStorage.getItem(getSmartNotesStorageKey(profile.uid));
      const notes = notesRaw ? (JSON.parse(notesRaw) as { title?: string; body?: string }[]) : [];
      if (Array.isArray(notes)) {
        notes.forEach((n) => {
          const text = `${n.title || ''} ${n.body || ''}`.toLowerCase();
          if (text.includes(q)) {
            hits.push({
              kind: 'note',
              title: n.title || (ar ? 'ملاحظة' : 'Note'),
              detail: (n.body || '').slice(0, 120),
            });
          }
        });
      }
    } catch {
      // Ignore
    }

    try {
      const tasksRaw = localStorage.getItem(getPlannerStorageKey(profile.uid));
      const tasks = tasksRaw ? (JSON.parse(tasksRaw) as { name?: string; time?: string }[]) : [];
      if (Array.isArray(tasks)) {
        tasks.forEach((t) => {
          if ((t.name || '').toLowerCase().includes(q)) {
            hits.push({
              kind: 'task',
              title: t.name || '',
              detail: t.time || (ar ? 'مهمة بدون وقت' : 'Scheduled task'),
            });
          }
        });
      }
    } catch {
      // Ignore
    }

    try {
      const cardsRaw = localStorage.getItem(`aster_flashcards_v1_${profile.uid || 'guest'}`);
      const cards = cardsRaw ? (JSON.parse(cardsRaw) as { front?: string; back?: string }[]) : [];
      if (Array.isArray(cards)) {
        cards.forEach((c) => {
          if (`${c.front || ''} ${c.back || ''}`.toLowerCase().includes(q)) {
            hits.push({
              kind: 'flashcard',
              title: (c.front || '').slice(0, 80),
              detail: (c.back || '').slice(0, 120),
            });
          }
        });
      }
    } catch {
      // Ignore
    }

    setSearchResults(hits.slice(0, 30));
  };

  const handleSaveIdentity = (e: React.FormEvent) => {
    e.preventDefault();
    persist({
      ...store,
      identity: {
        name: identityDraft.name.trim(),
        goal: identityDraft.goal.trim(),
        subject: identityDraft.subject.trim(),
        bio: identityDraft.bio.trim(),
      },
    });
    flash(ar ? 'تم حفظ هويتك التعليمية بنجاح.' : 'Your learning identity has been saved.');
  };

  const kindLabel: Record<SearchHit['kind'], string> = {
    subject: ar ? 'مادة' : 'Subject',
    session: ar ? 'جلسة' : 'Session',
    note: ar ? 'ملاحظة' : 'Note',
    task: ar ? 'مهمة' : 'Task',
    flashcard: ar ? 'بطاقة' : 'Flashcard',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ar ? 'مركز ذكاء أستر' : 'Aster Intelligence Hub'}
      className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/85 backdrop-blur-xl text-slate-900 dark:text-slate-100 p-3 sm:p-6"
    >
      <div className="max-w-5xl mx-auto rounded-3xl border border-cyan-400/25 bg-slate-50 dark:bg-[#090e1f] shadow-2xl p-4 sm:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-500 text-white shadow-lg">
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-extrabold bg-gradient-to-r from-violet-500 via-purple-400 to-cyan-400 bg-clip-text text-transparent truncate">
                ASTER INTELLIGENCE HUB
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'مركز التحكم الشخصي للتعلم · مرتبط بنظام XP الحقيقي (كل 20 نجمة = 500 XP)'
                  : 'Personal learning command center · synced to real XP (20 stars = 500 XP)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-rose-400 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{ar ? 'إغلاق' : 'Close'}</span>
          </button>
        </div>

        {/* Inline Feedback */}
        {feedback && (
          <div
            role="status"
            className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 px-4 py-2.5 text-xs font-bold text-cyan-800 dark:text-cyan-200"
          >
            {feedback}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  active
                    ? 'border-cyan-400/50 bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-md'
                    : 'border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 hover:border-violet-400'
                }`}
              >
                {item.icon}
                <span>{ar ? item.labelAr : item.labelEn}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Analytics (Unified Real XP) */}
        {tab === 'analytics' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-4">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {ar ? 'إجمالي XP الموحد' : 'Unified XP'}
                </div>
                <div className="font-mono text-2xl font-extrabold text-cyan-600 dark:text-cyan-400 tabular-nums mt-1">
                  {unifiedXp.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-4">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {ar ? 'النجوم الحقيقية' : 'Real Stars'}
                </div>
                <div className="font-mono text-2xl font-extrabold text-amber-500 tabular-nums mt-1">
                  {profile.stars.toLocaleString()} ★
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-4">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {ar ? 'أيام النشاط' : 'Active Days'}
                </div>
                <div className="font-mono text-2xl font-extrabold text-emerald-500 tabular-nums mt-1">
                  {activeDays}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-4">
                <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  {ar ? 'المستوى الحالي' : 'Scholar Rank'}
                </div>
                <div className="font-mono text-2xl font-extrabold text-violet-500 tabular-nums mt-1">
                  Lv {scholarRank.level}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>
                  {ar
                    ? `التقدم نحو المستوى التالي (${scholarRank.titleAr})`
                    : `Progress (${scholarRank.titleEn})`}
                </span>
                <span className="font-mono tabular-nums text-cyan-600 dark:text-cyan-300">
                  {scholarRank.progressPct}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500"
                  style={{ width: `${scholarRank.progressPct}%` }}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? `لديك ${sessions.length} جلسة موثقة و${store.events.length} ملاحظة نشاط مسجلة. يتم احتساب XP رسمياً من جلسات المذاكرة والمهام الموثقة فقط.`
                  : `You have ${sessions.length} verified study sessions and ${store.events.length} journal entries. Official XP is calculated only from verified sessions and missions.`}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-3">
              <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {ar ? 'يوميات إنجازاتك السريعة' : 'Quick Study Journal'}
              </h3>
              <form onSubmit={handleLogActivity} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={activityTitle}
                  onChange={(e) => setActivityTitle(e.target.value)}
                  placeholder={
                    ar ? 'مثال: أنهيت مراجعة درس الرياضيات' : 'e.g. Finished reviewing algebra chapter'
                  }
                  className="flex-1 px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                <button
                  type="submit"
                  disabled={!activityTitle.trim()}
                  className="aster-btn-pro inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>{ar ? 'تسجيل' : 'Log Entry'}</span>
                </button>
              </form>

              {store.events.length > 0 && (
                <ul className="space-y-2 pt-2 max-h-48 overflow-y-auto">
                  {store.events.slice(0, 12).map((ev) => (
                    <li
                      key={ev.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2 text-xs"
                    >
                      <span className="font-semibold truncate">{ev.title}</span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {new Date(ev.date).toLocaleDateString(ar ? 'ar-EG' : 'en-US')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Smart Reminders */}
        {tab === 'reminders' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                    {ar ? 'التذكيرات الذكية' : 'Smart Reminders'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ar
                      ? 'تعمل الإشعارات أثناء بقاء الصفحة مفتوحة في المتصفح.'
                      : 'Browser alerts trigger while this tab stays open.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="rounded-xl border border-cyan-500/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-2 text-xs font-bold text-cyan-700 dark:text-cyan-300 cursor-pointer"
                >
                  {ar ? 'تفعيل الإشعارات' : 'Enable Alerts'}
                </button>
              </div>

              <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={reminderTitle}
                  onChange={(e) => setReminderTitle(e.target.value)}
                  placeholder={ar ? 'ما المهمة التي تريد تذكيرك بها؟' : 'Reminder task...'}
                  className="sm:col-span-6 px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                <input
                  type="datetime-local"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="sm:col-span-4 px-3 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                <button
                  type="submit"
                  className="sm:col-span-2 aster-btn-pro px-4 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {ar ? '+ إضافة' : '+ Add'}
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-2.5">
              {store.reminders.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                  {ar ? 'لا توجد تذكيرات بعد.' : 'No reminders scheduled yet.'}
                </p>
              ) : (
                store.reminders.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-3.5"
                  >
                    <div className="min-w-0">
                      <div className={`text-sm font-bold ${r.done ? 'line-through opacity-60' : ''}`}>
                        {r.title}
                      </div>
                      <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        {new Date(r.time).toLocaleString(ar ? 'ar-EG' : 'en-US')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${
                          r.done
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'bg-violet-500/15 text-violet-700 dark:text-violet-200'
                        }`}
                      >
                        {r.done ? (ar ? 'مكتمل' : 'Done') : ar ? 'قادم' : 'Upcoming'}
                      </span>
                      {!r.done && (
                        <button
                          type="button"
                          onClick={() =>
                            persist({
                              ...store,
                              reminders: store.reminders.map((item) =>
                                item.id === r.id ? { ...item, done: true } : item
                              ),
                            })
                          }
                          aria-label={ar ? 'إتمام التذكير' : 'Complete reminder'}
                          className="p-1.5 rounded-lg text-emerald-500 hover:bg-emerald-500/10 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          persist({
                            ...store,
                            reminders: store.reminders.filter((item) => item.id !== r.id),
                          })
                        }
                        aria-label={ar ? 'حذف التذكير' : 'Delete reminder'}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Printable & Downloadable Certificates */}
        {tab === 'certificates' && (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-5">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {ar ? 'شهادات إنجاز أستر' : 'Aster Certificates'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'أنشئ شهادة إنجاز شخصية وحمّلها كصورة PNG عالية الدقة أو اطبعها مباشرة.'
                  : 'Generate a personal achievement certificate to download as PNG or print.'}
              </p>
            </div>

            <form onSubmit={handleCreateCert} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder={ar ? 'اسم الطالب' : 'Student name'}
                className="px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <input
                type="text"
                value={certCourse}
                onChange={(e) => setCertCourse(e.target.value)}
                placeholder={ar ? 'اسم المادة أو الإنجاز' : 'Subject or milestone'}
                className="px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <input
                type="date"
                value={certDate}
                onChange={(e) => setCertDate(e.target.value)}
                className="px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  className="aster-btn-pro px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  {ar ? 'إنشاء الشهادة' : 'Generate Certificate'}
                </button>
              </div>
            </form>

            {activeCert && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#f8f4e9] text-[#1c2140] border-4 border-double border-[#987bce] px-6 py-9 text-center space-y-2.5 shadow-inner">
                  <div className="text-xs tracking-[0.3em] font-bold text-[#6d4aff]">
                    ASTER PRO
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-[#45278a]">
                    {ar ? 'شهادة إنجاز' : 'Certificate of Achievement'}
                  </div>
                  <p className="text-sm text-slate-600">
                    {ar ? 'تشهد منصة Aster Pro بأن' : 'This certifies that'}
                  </p>
                  <div className="text-xl sm:text-2xl font-extrabold">{activeCert.name}</div>
                  <p className="text-sm text-slate-600">
                    {ar ? 'قد أتم إنجاز:' : 'has completed:'}
                  </p>
                  <div className="text-lg sm:text-xl font-extrabold text-cyan-800">
                    {activeCert.course}
                  </div>
                  <div className="text-xs text-slate-500 pt-1">
                    {ar ? `تاريخ الإنجاز: ${activeCert.date}` : `Date: ${activeCert.date}`}
                  </div>
                  <div className="text-xs font-bold text-[#6d4aff] pt-3">
                    ✦ ASTER PRO · LEARNING UNIVERSE ✦
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadCertificatePng(activeCert, ar)}
                    className="aster-btn-pro inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{ar ? 'تحميل صورة PNG' : 'Download PNG'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{ar ? 'طباعة' : 'Print'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Smart Cross-App Search */}
        {tab === 'search' && (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {ar ? 'البحث الذكي داخل أستر' : 'Aster Knowledge Search'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'ابحث في موادك، جلساتك، ملاحظاتك الذكية، مهامك، وبطاقات المراجعة.'
                  : 'Search across your subjects, study sessions, smart notes, planner tasks, and flashcards.'}
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ar ? 'اكتب كلمة أو اسماً للبحث...' : 'Search keyword or topic...'}
                className="flex-1 px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
              <button
                type="submit"
                className="aster-btn-pro inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{ar ? 'بحث' : 'Search'}</span>
              </button>
            </form>

            {searchResults !== null && (
              <div className="space-y-2.5">
                {searchResults.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                    {ar ? 'لم يتم العثور على نتائج مطابقة.' : 'No matching items found.'}
                  </p>
                ) : (
                  searchResults.map((hit, idx) => (
                    <div
                      key={`${hit.kind}-${idx}`}
                      className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-4 py-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold truncate">{hit.title}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 text-[10px] font-bold shrink-0">
                          {kindLabel[hit.kind]}
                        </span>
                      </div>
                      {hit.detail && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                          {hit.detail}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Learning Identity */}
        {tab === 'identity' && (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#11182c] p-5 space-y-4">
            <div>
              <h3 className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                {ar ? 'هويتي التعليمية' : 'Aster Identity'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ar
                  ? 'ملفك الدراسي الشخصي المحفوظ على جهازك.'
                  : 'Your personal learning card saved on this device.'}
              </p>
            </div>

            <form onSubmit={handleSaveIdentity} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={identityDraft.name}
                  onChange={(e) =>
                    setIdentityDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder={ar ? 'اسمك' : 'Your name'}
                  className="px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                <input
                  type="text"
                  value={identityDraft.goal}
                  onChange={(e) =>
                    setIdentityDraft((prev) => ({ ...prev, goal: e.target.value }))
                  }
                  placeholder={ar ? 'هدفك الدراسي' : 'Study goal'}
                  className="px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
                <input
                  type="text"
                  value={identityDraft.subject}
                  onChange={(e) =>
                    setIdentityDraft((prev) => ({ ...prev, subject: e.target.value }))
                  }
                  placeholder={ar ? 'المادة المفضلة' : 'Favorite subject'}
                  className="px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>

              <textarea
                rows={3}
                value={identityDraft.bio}
                onChange={(e) =>
                  setIdentityDraft((prev) => ({ ...prev, bio: e.target.value }))
                }
                placeholder={
                  ar
                    ? 'اكتب نبذة قصيرة عن رحلتك التعليمية...'
                    : 'Write a short note about your learning journey...'
                }
                className="w-full px-4 py-2.5 text-base sm:text-sm rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-[#0b1020] text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-y"
              />

              <button
                type="submit"
                className="aster-btn-pro px-5 py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                {ar ? 'حفظ الهوية' : 'Save Identity'}
              </button>
            </form>

            {store.identity.name && (
              <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/[0.06] p-4 space-y-1">
                <div className="font-display text-base font-extrabold text-slate-900 dark:text-white">
                  {ar ? `مرحباً ${store.identity.name}!` : `Welcome, ${store.identity.name}!`}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {ar ? 'الهدف: ' : 'Goal: '}
                  {store.identity.goal || (ar ? 'غير محدد بعد' : 'Not set yet')}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {ar ? 'المادة المفضلة: ' : 'Favorite Subject: '}
                  {store.identity.subject || (ar ? 'غير محددة' : 'Not set')}
                </div>
                {store.identity.bio && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-1 whitespace-pre-wrap">
                    {store.identity.bio}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
