export interface CompanionEvolution {
  level: number;
  nameEn: string;
  nameAr: string;
  emoji: string;
  xpRequired: number;
  perkEn: string;
  perkAr: string;
  glow: string;
}

export const COMPANION_EVOLUTIONS: CompanionEvolution[] = [
  {
    level: 1,
    nameEn: 'Baby Bot',
    nameAr: 'روبوت البداية',
    emoji: '🤖',
    xpRequired: 0,
    perkEn: 'Warm study greetings & focus reminders',
    perkAr: 'تحيات تشجيعية وتنبيهات بداية الجلسات',
    glow: '#38bdf8',
  },
  {
    level: 2,
    nameEn: 'Smart Bot',
    nameAr: 'الروبوت الذكي',
    emoji: '🦾',
    xpRequired: 200,
    perkEn: 'Unlocked after your first energy surge',
    perkAr: 'يفتح مع أول دفعة طاقة في المذاكرة',
    glow: '#34d399',
  },
  {
    level: 3,
    nameEn: 'Explorer Bot',
    nameAr: 'روبوت الاستكشاف',
    emoji: '🛰️',
    xpRequired: 600,
    perkEn: 'Charts planets inside Knowledge Galaxy',
    perkAr: 'يرصد كواكب مجرة المعرفة ومستويات الإتقان',
    glow: '#a78bfa',
  },
  {
    level: 4,
    nameEn: 'Galaxy Bot',
    nameAr: 'روبوت المجرة',
    emoji: '🛸',
    xpRequired: 1200,
    perkEn: 'Cosmic shield during Boss Challenges',
    perkAr: 'درع كوني أثناء معارك الأسئلة الصعبة',
    glow: '#f472b6',
  },
  {
    level: 5,
    nameEn: 'Aster Guardian',
    nameAr: 'حارس أستر الأسطوري',
    emoji: '👑',
    xpRequired: 2500,
    perkEn: 'Ultimate companion crown & aura',
    perkAr: 'التاج الأسطوري وهالة أستر القصوى',
    glow: '#fbbf24',
  },
];

export function getCompanionEvolution(xp: number): CompanionEvolution {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  for (let i = COMPANION_EVOLUTIONS.length - 1; i >= 0; i--) {
    if (safe >= COMPANION_EVOLUTIONS[i].xpRequired) {
      return COMPANION_EVOLUTIONS[i];
    }
  }
  return COMPANION_EVOLUTIONS[0];
}

export function getNextCompanionEvolution(xp: number): CompanionEvolution | null {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  return COMPANION_EVOLUTIONS.find((e) => safe < e.xpRequired) || null;
}

export interface RoomDecorItem {
  id: string;
  emoji: string;
  labelEn: string;
  labelAr: string;
  xpRequired: number;
  category: 'desk' | 'lighting' | 'trophy' | 'science';
}

export const ROOM_DECOR_ITEMS: RoomDecorItem[] = [
  { id: 'desk', emoji: '🖥️', labelEn: 'Focus Workstation', labelAr: 'مكتب التركيز', xpRequired: 0, category: 'desk' },
  { id: 'books', emoji: '📚', labelEn: 'Scholar Bookshelf', labelAr: 'مكتبة الطالب', xpRequired: 0, category: 'desk' },
  { id: 'plant', emoji: '🪴', labelEn: 'Calm Study Plant', labelAr: 'نبتة الهدوء', xpRequired: 0, category: 'lighting' },
  { id: 'lamp', emoji: '💡', labelEn: 'Neon Study Lamp', labelAr: 'مصباح النيون', xpRequired: 500, category: 'lighting' },
  { id: 'coffee', emoji: '☕', labelEn: 'Warm Cocoa Bar', labelAr: 'ركن المشروبات', xpRequired: 1000, category: 'desk' },
  { id: 'telescope', emoji: '🔭', labelEn: 'Galaxy Telescope', labelAr: 'تلسكوب المجرة', xpRequired: 1500, category: 'science' },
  { id: 'holo', emoji: '🌐', labelEn: 'Hologram Globe', labelAr: 'الكرة الهولوجرافية', xpRequired: 2000, category: 'science' },
  { id: 'trophy', emoji: '🏆', labelEn: 'Champion Cup', labelAr: 'كأس التفوق', xpRequired: 3000, category: 'trophy' },
  { id: 'crown', emoji: '👑', labelEn: 'Aster Legend Relic', labelAr: 'تاج أسطورة أستر', xpRequired: 5000, category: 'trophy' },
];

export type RoomAmbianceId = 'nebula' | 'cyber' | 'forest' | 'gold';

export interface PersonalSpacePrefs {
  ambiance: RoomAmbianceId;
  placedIds: string[];
  motto: string;
}

export const ROOM_AMBIANCES: {
  id: RoomAmbianceId;
  labelEn: string;
  labelAr: string;
  surfaceClass: string;
}[] = [
  {
    id: 'nebula',
    labelEn: 'Nebula Night',
    labelAr: 'ليلة السديم',
    surfaceClass: 'from-[#171a3a] via-[#22194c] to-[#0e1934]',
  },
  {
    id: 'cyber',
    labelEn: 'Neon Cyber',
    labelAr: 'سايبر نيون',
    surfaceClass: 'from-[#0d1f38] via-[#132b4f] to-[#091628]',
  },
  {
    id: 'forest',
    labelEn: 'Calm Emerald',
    labelAr: 'هدوء زمردي',
    surfaceClass: 'from-[#0d2724] via-[#123332] to-[#091a1c]',
  },
  {
    id: 'gold',
    labelEn: 'Royal Amber',
    labelAr: 'كهرمان ملكي',
    surfaceClass: 'from-[#2e1e0f] via-[#342318] to-[#1a131c]',
  },
];

export function loadPersonalSpacePrefs(uid: string): PersonalSpacePrefs {
  const defaults: PersonalSpacePrefs = {
    ambiance: 'nebula',
    placedIds: ['desk', 'books', 'plant'],
    motto: '',
  };
  try {
    const raw = localStorage.getItem(`aster_personal_space_v1_${uid}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersonalSpacePrefs>;
    const ambiance = ROOM_AMBIANCES.some((a) => a.id === parsed.ambiance)
      ? (parsed.ambiance as RoomAmbianceId)
      : 'nebula';
    const placedIds = Array.isArray(parsed.placedIds)
      ? parsed.placedIds.filter((id): id is string => typeof id === 'string')
      : defaults.placedIds;
    return {
      ambiance,
      placedIds,
      motto: typeof parsed.motto === 'string' ? parsed.motto.slice(0, 100) : '',
    };
  } catch {
    return defaults;
  }
}

export function savePersonalSpacePrefs(uid: string, prefs: PersonalSpacePrefs): void {
  try {
    localStorage.setItem(`aster_personal_space_v1_${uid}`, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export interface BossQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface BossTier {
  id: string;
  emoji: string;
  nameEn: string;
  nameAr: string;
  difficulty: 'medium' | 'hard' | 'exam';
  hp: number;
  timeLimitSec: number;
  rewardLabelEn: string;
  rewardLabelAr: string;
  fallbackQuestionsAr: BossQuestion[];
  fallbackQuestionsEn: BossQuestion[];
}

export const BOSS_TIERS: BossTier[] = [
  {
    id: 'focus_golem',
    emoji: '🧠',
    nameEn: 'Distraction Golem',
    nameAr: 'عملاق التشتت',
    difficulty: 'medium',
    hp: 4,
    timeLimitSec: 90,
    rewardLabelEn: 'Focus Fighter Title',
    rewardLabelAr: 'لقب محارب التركيز',
    fallbackQuestionsAr: [
      {
        q: 'ما هو أفضل أسلوب لتقسيم المذاكرة وتقليل الإجهاد؟',
        options: ['بومودورو (25 د تركيز + 5 د راحة)', 'المذاكرة 6 ساعات بلا توقف', 'مراجعة ليلة الامتحان فقط', 'تبديل المادة كل 3 دقائق'],
        answer: 0,
        explain: 'طريقة بومودورو تحافظ على تركيز الدماغ وتقلل الإرهاق الذهني.',
      },
      {
        q: 'أي من الآتي يساعد أكثر على تثبيت المعلومة في الذاكرة طويلة المدى؟',
        options: ['القراءة السلبية مرة واحدة', 'الاسترجاع النشط وحل الأسئلة', 'تلوين الصفحة بالكامل', 'السهر طوال الليل'],
        answer: 1,
        explain: 'الاسترجاع النشط (اختبار نفسك) يقوّي الروابط العصبية للمعلومة.',
      },
      {
        q: 'ماذا يُفضّل أن تفعل فور إنهاء تحديك اليومي في أستر؟',
        options: ['الاستمرار بلا نوم', 'أخذ استراحة نص ساعة لتجديد الطاقة', 'إلغاء جدول الغد', 'مسح كل الملاحظات'],
        answer: 1,
        explain: 'الراحة المخططة ترفع جودة الاستيعاب وتمنع الاحتراق الدراسي.',
      },
      {
        q: 'في أستر برو، ماذا تحصل عليه مقابل كل 20 نجمة؟',
        options: ['50 XP فقط', '100 XP فقط', '500 XP', 'لا شيء'],
        answer: 2,
        explain: 'كل 20 نجمة (من المذاكرة أو التحديات) تمنحك 500 XP موحّدة في كل الموقع.',
      },
    ],
    fallbackQuestionsEn: [
      {
        q: 'Which technique best sustains focus while preventing mental fatigue?',
        options: ['Pomodoro (25m focus + 5m break)', 'Studying 6 hours nonstop', 'Cramming only the night before', 'Switching subjects every 3 minutes'],
        answer: 0,
        explain: 'Structured focus/break cycles keep attention sharp.',
      },
      {
        q: 'What boosts long-term retention the most?',
        options: ['Passive re-reading once', 'Active recall & practice quizzing', 'Highlighting entire pages', 'Skipping sleep'],
        answer: 1,
        explain: 'Testing yourself strengthens memory pathways far better than passive reading.',
      },
      {
        q: 'What should you do right after finishing your daily target in Aster?',
        options: ['Stay up forever', 'Take a planned 30-minute rest', 'Delete tomorrow’s plan', 'Ignore breaks'],
        answer: 1,
        explain: 'Rest consolidates learning and keeps motivation steady.',
      },
      {
        q: 'In Aster Pro, what does every 20 stars award?',
        options: ['50 XP only', '100 XP only', '500 XP', 'Nothing'],
        answer: 2,
        explain: 'Every 20 stars (from focus sessions or challenges) awards 500 unified XP.',
      },
    ],
  },
  {
    id: 'logic_dragon',
    emoji: '🐉',
    nameEn: 'Logic Dragon',
    nameAr: 'تنين المنطق',
    difficulty: 'hard',
    hp: 5,
    timeLimitSec: 120,
    rewardLabelEn: 'Dragon Slayer Crest',
    rewardLabelAr: 'وسام قاهر التنين',
    fallbackQuestionsAr: [
      {
        q: 'إذا كان متوسط 3 أعداد يساوي 10، فما مجموع هذه الأعداد؟',
        options: ['13', '20', '30', '10'],
        answer: 2,
        explain: 'المجموع = المتوسط × العدد = 10 × 3 = 30.',
      },
      {
        q: 'أي من المصادر التالية يُعدّ طاقة متجددة؟',
        options: ['الفحم', 'البترول', 'الطاقة الشمسية', 'الغاز الطبيعي'],
        answer: 2,
        explain: 'الطاقة الشمسية تتجدد باستمرار ولا تنفد مقارنة بالوقود الأحفوري.',
      },
      {
        q: 'إذا تحرك جسم بسرعة ثابتة 12 م/ث لمدة 5 ثوانٍ، ما المسافة المقطوعة؟',
        options: ['17 متر', '60 متر', '24 متر', '120 متر'],
        answer: 1,
        explain: 'المسافة = السرعة × الزمن = 12 × 5 = 60 مترًا.',
      },
      {
        q: 'ما ناتج: (4 × 5) + (12 ÷ 3)؟',
        options: ['24', '20', '28', '16'],
        answer: 0,
        explain: 'نحسب الضرب والقسمة أولاً: 20 + 4 = 24.',
      },
      {
        q: 'أي عضية في الخلية مسؤولة عن إنتاج معظم طاقة الخلية (ATP)؟',
        options: ['النواة', 'الميتوكوندريا', 'الفجوة العصارية', 'الجدار الخلوي'],
        answer: 1,
        explain: 'الميتوكوندريا هي مصنع الطاقة داخل الخلية.',
      },
    ],
    fallbackQuestionsEn: [
      {
        q: 'If the average of 3 numbers is 10, what is their sum?',
        options: ['13', '20', '30', '10'],
        answer: 2,
        explain: 'Sum = Average × Count = 10 × 3 = 30.',
      },
      {
        q: 'Which of the following is a renewable energy source?',
        options: ['Coal', 'Petroleum', 'Solar energy', 'Natural gas'],
        answer: 2,
        explain: 'Solar energy naturally replenishes itself unlike fossil fuels.',
      },
      {
        q: 'An object moves at 12 m/s for 5 seconds. How far does it travel?',
        options: ['17 m', '60 m', '24 m', '120 m'],
        answer: 1,
        explain: 'Distance = Speed × Time = 12 × 5 = 60 m.',
      },
      {
        q: 'Evaluate: (4 × 5) + (12 ÷ 3)',
        options: ['24', '20', '28', '16'],
        answer: 0,
        explain: 'Order of operations: 20 + 4 = 24.',
      },
      {
        q: 'Which organelle produces most cellular energy (ATP)?',
        options: ['Nucleus', 'Mitochondria', 'Vacuole', 'Cell wall'],
        answer: 1,
        explain: 'Mitochondria act as the powerhouse of the cell.',
      },
    ],
  },
  {
    id: 'aster_titan',
    emoji: '👑',
    nameEn: 'Aster Titan',
    nameAr: 'عملاق أستر',
    difficulty: 'exam',
    hp: 5,
    timeLimitSec: 120,
    rewardLabelEn: 'Titan Conqueror Badge',
    rewardLabelAr: 'شارة قاهر العمالقة',
    fallbackQuestionsAr: [
      {
        q: 'وفق قاعدة أستر برو الحالية، كم نقطة XP تساويها كل 20 نجمة؟',
        options: ['100 XP', '250 XP', '500 XP', '50 XP'],
        answer: 2,
        explain: 'كل 20 نجمة من المذاكرة أو التحديات تمنحك 500 XP موحّدة في كل الموقع.',
      },
      {
        q: 'عندما تتسارع سرعة جسم بمعدل ثابت، ما الذي يتغير مع الزمن؟',
        options: ['الكتلة فقط', 'السرعة', 'لون الجسم', 'الكثافة دائمًا'],
        answer: 1,
        explain: 'التسارع هو معدل تغيّر السرعة بالنسبة للزمن.',
      },
      {
        q: 'أي مما يلي يعبّر عن أسلوب المراجعة المتباعدة (Spaced Repetition)؟',
        options: ['مراجعة الدرس مرة واحدة قبل النوم فقط', 'مراجعة الدرس على فترات متزايدة لتثبيته', 'حذف الأسئلة الصعبة', 'قراءة الفهرس فقط'],
        answer: 1,
        explain: 'توزيع المراجعة على أيام متباعدة يقلل النسيان ويثبت المعلومة بعمق.',
      },
      {
        q: 'إذا أنهيت هدفك اليومي في أستر وربحت 20 نجمة، كم XP تضاف لحسابك؟',
        options: ['500 XP', '200 XP', '100 XP', '75 XP'],
        answer: 0,
        explain: 'إكمال كل 20 نجمة يضيف 500 XP فورًا إلى رصيدك الموحّد.',
      },
      {
        q: 'في خطة المذاكرة الذكية، ما الخطوة الأفضل قبل حل اختبار صعب؟',
        options: ['حفظ الإجابات فقط', 'تحديد نقاط الضعف ومراجعتها بنشاط', 'تجاهل القوانين الأساسية', 'الاستعجال بلا قراءة السؤال'],
        answer: 1,
        explain: 'التركيز على نقاط الضعف يرفع نتيجتك بسرعة أكبر من تكرار ما تتقنه.',
      },
    ],
    fallbackQuestionsEn: [
      {
        q: 'Under the current Aster Pro rule, how much XP does every 20 stars award?',
        options: ['100 XP', '250 XP', '500 XP', '50 XP'],
        answer: 2,
        explain: 'Every 20 stars from focus sessions or challenges awards 500 unified XP.',
      },
      {
        q: 'When an object has constant non-zero acceleration, what changes over time?',
        options: ['Only mass', 'Velocity', 'Color', 'Density always'],
        answer: 1,
        explain: 'Acceleration is the rate of change of velocity with respect to time.',
      },
      {
        q: 'Which habit best describes spaced repetition?',
        options: ['Cramming once the night before', 'Reviewing material at increasing intervals', 'Skipping hard questions', 'Reading only the table of contents'],
        answer: 1,
        explain: 'Spacing reviews over time strengthens memory durability and reduces forgetting.',
      },
      {
        q: 'If completing your daily goal earns 20 stars, how much XP is added?',
        options: ['500 XP', '200 XP', '100 XP', '75 XP'],
        answer: 0,
        explain: 'Every 20 stars earned immediately grants 500 unified XP.',
      },
      {
        q: 'What is the smartest step before attempting a hard exam-level quiz?',
        options: ['Memorize answer letters', 'Target your weakest topics with active recall', 'Skip core formulas', 'Rush without reading prompts'],
        answer: 1,
        explain: 'Addressing weak spots yields the biggest jump in exam performance.',
      },
    ],
  },
];

export interface WorldEventItem {
  id: string;
  icon: string;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  metric: 'weeklyMinutes' | 'streakDays' | 'sessions';
  target: number;
  rewardEn: string;
  rewardAr: string;
  accent: string;
}

export const WORLD_EVENTS: WorldEventItem[] = [
  {
    id: 'reading_week',
    icon: '📚',
    titleEn: 'Knowledge Sprint Week',
    titleAr: 'أسبوع الانطلاقة المعرفية',
    descEn: 'Focus for 180 minutes this week to shine on the event board.',
    descAr: 'اجمع 180 دقيقة مذاكرة هذا الأسبوع لإتمام الحدث الموسمي.',
    metric: 'weeklyMinutes',
    target: 180,
    rewardEn: 'Sprint Champion Emblem',
    rewardAr: 'شعار بطل الانطلاقة',
    accent: 'from-violet-500/20 to-indigo-500/5 border-violet-500/30',
  },
  {
    id: 'streak_fest',
    icon: '🔥',
    titleEn: 'Momentum Streak Festival',
    titleAr: 'مهرجان سلسلة الالتزام',
    descEn: 'Keep your study streak alive for 5 consecutive days.',
    descAr: 'حافظ على استمراريتك في المذاكرة لمدة 5 أيام متتالية.',
    metric: 'streakDays',
    target: 5,
    rewardEn: 'Eternal Flame Badge',
    rewardAr: 'شارة الشعلة المستمرة',
    accent: 'from-amber-500/20 to-orange-500/5 border-amber-500/30',
  },
  {
    id: 'science_lab',
    icon: '🔬',
    titleEn: 'Deep Discovery Marathon',
    titleAr: 'ماراثون الاكتشاف العميق',
    descEn: 'Complete 6 logged study sessions to unlock the discovery crest.',
    descAr: 'أكمل 6 جلسات مذاكرة مسجلة لفتح وسام الاستكشاف العلمي.',
    metric: 'sessions',
    target: 6,
    rewardEn: 'Discovery Crest',
    rewardAr: 'وسام الاستكشاف العلمي',
    accent: 'from-cyan-500/20 to-teal-500/5 border-cyan-500/30',
  },
];

// Shared window.Aster event bus synced strictly to Aster Pro's single real XP source
interface AsterGlobalApi {
  events: EventTarget;
  emit: (eventName: string, detail?: Record<string, unknown>) => void;
  on: (eventName: string, callback: EventListenerOrEventListenerObject) => () => void;
  onStudyXP: (amount: number, source?: string) => void;
  unlockAchievement: (achievementId: string) => void;
}

interface AsterCompanionApi {
  getLevel: () => CompanionEvolution;
  getExperience: () => number;
  syncFromRealXp: (realXp: number) => void;
}

declare global {
  interface Window {
    Aster?: AsterGlobalApi;
    AsterCompanion?: AsterCompanionApi;
  }
}

let currentMirroredXp = 0;

export function initAsterGlobalBridge(realXp: number): void {
  if (typeof window === 'undefined') return;
  const safeXp = Math.max(0, Number.isFinite(realXp) ? realXp : 0);

  if (!window.Aster) {
    const events = new EventTarget();
    window.Aster = {
      events,
      emit: (eventName: string, detail: Record<string, unknown> = {}) => {
        events.dispatchEvent(new CustomEvent(eventName, { detail }));
      },
      on: (eventName: string, callback: EventListenerOrEventListenerObject) => {
        events.addEventListener(eventName, callback);
        return () => events.removeEventListener(eventName, callback);
      },
      onStudyXP: (amount: number, source = 'study') => {
        if (!Number.isFinite(amount) || amount <= 0) return;
        events.dispatchEvent(
          new CustomEvent('xp:earned', {
            detail: { amount, source, timestamp: Date.now() },
          })
        );
      },
      unlockAchievement: (achievementId: string) => {
        events.dispatchEvent(
          new CustomEvent('achievement:unlocked', {
            detail: { id: achievementId, timestamp: Date.now() },
          })
        );
      },
    };
  }

  const prevLevel = getCompanionEvolution(currentMirroredXp).level;
  currentMirroredXp = safeXp;
  const nextLevel = getCompanionEvolution(currentMirroredXp);

  if (!window.AsterCompanion) {
    window.AsterCompanion = {
      getLevel: () => getCompanionEvolution(currentMirroredXp),
      getExperience: () => currentMirroredXp,
      syncFromRealXp: (xp: number) => {
        currentMirroredXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
      },
    };
  }

  if (nextLevel.level > prevLevel && prevLevel > 0) {
    window.Aster.emit('companion:evolved', { ...nextLevel });
  }
  window.Aster.emit('companion:updated', {
    experience: currentMirroredXp,
    level: nextLevel,
  });
}
