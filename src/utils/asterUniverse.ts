export interface UniverseWorld {
  id: string;
  index: number;
  icon: string;
  xpRequired: number;
  nameEn: string;
  nameAr: string;
  tagEn: string;
  tagAr: string;
  descEn: string;
  descAr: string;
  storyEn: string;
  storyAr: string;
  missionsEn: string[];
  missionsAr: string[];
  rewardEn: string;
  rewardAr: string;
  glowColor: string;
  accentGradient: string;
}

export const ASTER_UNIVERSE_WORLDS: UniverseWorld[] = [
  {
    id: 'starter',
    index: 0,
    icon: '🏝️',
    xpRequired: 0,
    nameEn: 'Starter Island',
    nameAr: 'جزيرة البداية',
    tagEn: 'STARTER WORLD',
    tagAr: 'عالم البداية',
    descEn: 'Your adventure begins here.',
    descAr: 'هنا تبدأ رحلتك الدراسية في كون أستر.',
    storyEn:
      'Every legendary scholar starts with a single focused session. Build your first study momentum on Starter Island and prepare to launch toward Neon City.',
    storyAr:
      'كل طالب أسطوري يبدأ بجلسة تركيز واحدة. ابنِ انطلاقتك الأولى على جزيرة البداية واستعد للانطلاق نحو مدينة النيون.',
    missionsEn: [
      'Complete your first 25-minute focus sprint',
      'Add your active subjects inside Subjects',
      'Reach 60 total minutes to earn 20 stars (500 XP) & unlock Neon City',
    ],
    missionsAr: [
      'أكمل أول جلسة تركيز لمدة 25 دقيقة',
      'أضف موادك الدراسية في صفحة المواد',
      'اجمع 60 دقيقة لتربح 20 نجمة (500 XP) وتفتح مدينة النيون',
    ],
    rewardEn: 'Starter Explorer Pass',
    rewardAr: 'بطاقة المستكشف الأول',
    glowColor: '#34d399',
    accentGradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
  },
  {
    id: 'neon',
    index: 1,
    icon: '🌃',
    xpRequired: 500,
    nameEn: 'Neon City',
    nameAr: 'مدينة النيون',
    tagEn: 'CYBERPUNK ZONE',
    tagAr: 'منطقة السايبر',
    descEn: 'A city full of challenges.',
    descAr: 'مدينة مضيئة مليئة بالتحديات والتركيز السريع.',
    storyEn:
      'Powered by your first wave of real study energy. Inside Neon City, focus streaks shine brighter and weekly challenges fuel your climb.',
    storyAr:
      'تشتعل هذه المدينة بطاقة مذاكرتك الحقيقية. في مدينة النيون تصبح سلاسل التركيز والتحديات أسرع وأكثر حماسًا.',
    missionsEn: [
      'Stay consistent for 3 consecutive study days',
      'Join a community or friend challenge',
      'Hit 1,500 XP to warp into Galaxy Zone',
    ],
    missionsAr: [
      'حافظ على المذاكرة 3 أيام متتالية',
      'شارك في تحدي مجتمع أو تحدي أصدقاء',
      'اوصل إلى 1,500 XP لفتح منطقة المجرة',
    ],
    rewardEn: 'Neon Focus Aura',
    rewardAr: 'هالة تركيز النيون',
    glowColor: '#22d3ee',
    accentGradient: 'from-cyan-500/20 via-blue-500/10 to-transparent',
  },
  {
    id: 'galaxy',
    index: 2,
    icon: '🪐',
    xpRequired: 1500,
    nameEn: 'Galaxy Zone',
    nameAr: 'منطقة المجرة',
    tagEn: 'SPACE ZONE',
    tagAr: 'منطقة الفضاء',
    descEn: 'Discover the mysteries of space.',
    descAr: 'اكتشف أسرار الفضاء مع ساعات التركيز العميق.',
    storyEn:
      'You have escaped ordinary distractions. Orbit through deep-work sessions, test yourself with AI Coach quizzes, and expand your knowledge.',
    storyAr:
      'لقد تجاوزت المشتتات العادية. حلّق في جلسات التركيز العميق واختبر نفسك مع المساعد الذكي لتوسّع معرفتك.',
    missionsEn: [
      'Run a Deep Work session of 50 minutes or more',
      'Generate a summary quiz in AI Coach',
      'Hit 3,000 XP to enter the Quantum Realm',
    ],
    missionsAr: [
      'أنجز جلسة تركيز عميق لمدة 50 دقيقة أو أكثر',
      'أنشئ اختبار مراجعة سريع في المساعد الذكي',
      'اوصل إلى 3,000 XP لدخول عالم الكوانتم',
    ],
    rewardEn: 'Orbital Scholar Crest',
    rewardAr: 'وسام الباحث المداري',
    glowColor: '#a78bfa',
    accentGradient: 'from-violet-500/25 via-purple-500/10 to-transparent',
  },
  {
    id: 'quantum',
    index: 3,
    icon: '💠',
    xpRequired: 3000,
    nameEn: 'Quantum Realm',
    nameAr: 'عالم الكوانتم',
    tagEn: 'QUANTUM DIMENSION',
    tagAr: 'بُعد الكوانتم',
    descEn: 'Only the strongest minds reach here.',
    descAr: 'لا يصل إلى هنا إلا أصحاب العزيمة والانضباط العالي.',
    storyEn:
      'Precision, mastery, and deep curiosity define the Quantum Realm. Every topic you finish sharpens your command over difficult exams.',
    storyAr:
      'الدقة والإتقان والفضول العميق هم عنوان عالم الكوانتم. كل درس تنهيه يقرّبك أكثر من التفوق الكامل.',
    missionsEn: [
      'Complete at least 5 study sessions in a week',
      'Push a subject past 50% topic progress',
      'Hit 5,000 XP to claim Aster Core',
    ],
    missionsAr: [
      'أكمل 5 جلسات مذاكرة على الأقل في أسبوع واحد',
      'ارفع إنجاز إحدى موادك فوق 50%',
      'اوصل إلى 5,000 XP لفتح نواة أستر',
    ],
    rewardEn: 'Quantum Mind Badge',
    rewardAr: 'شارة العقل الكمي',
    glowColor: '#38bdf8',
    accentGradient: 'from-sky-500/25 via-indigo-500/10 to-transparent',
  },
  {
    id: 'core',
    index: 4,
    icon: '👑',
    xpRequired: 5000,
    nameEn: 'Aster Core',
    nameAr: 'نواة أستر',
    tagEn: 'FINAL DESTINATION',
    tagAr: 'الوجهة النهائية',
    descEn: 'The ultimate learning destination.',
    descAr: 'الوجهة الأسطورية النهائية لروّاد التميز في أستر.',
    storyEn:
      'Welcome to the radiant heart of Aster Universe. You proved that steady daily focus conquers any goal. Keep rising to stay at the pinnacle.',
    storyAr:
      'مرحباً بك في القلب المضيء لكون أستر. أثبتَّ أن الاستمرار والتركيز اليومي يصنعان المعجزات. استمر في التقدّم لتحافظ على القمة.',
    missionsEn: [
      'Lead the weekly study leaderboard',
      'Maintain your daily focus goal & 30-min rest habit',
      'Keep collecting 20 stars (500 XP) from study hours & challenges',
    ],
    missionsAr: [
      'تصدّر لوحة المتصدرين الأسبوعية',
      'حافظ على هدفك اليومي وراحة النص ساعة',
      'استمر في جمع 20 نجمة (500 XP) من المذاكرة والتحديات',
    ],
    rewardEn: 'Aster Legend Crown',
    rewardAr: 'تاج أسطورة أستر',
    glowColor: '#fbbf24',
    accentGradient: 'from-amber-500/25 via-yellow-500/10 to-transparent',
  },
];

export function getUnlockedWorldsCount(xp: number): number {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  return ASTER_UNIVERSE_WORLDS.filter((w) => safe >= w.xpRequired).length;
}

export function getNextLockedWorld(xp: number): UniverseWorld | null {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  return ASTER_UNIVERSE_WORLDS.find((w) => safe < w.xpRequired) || null;
}

export function dispatchAsterXpEvent(amount: number, source: 'study-session' | 'external' = 'study-session'): void {
  if (typeof window === 'undefined' || !Number.isFinite(amount) || amount <= 0) return;
  try {
    window.dispatchEvent(
      new CustomEvent('aster:xp', {
        detail: { amount, source },
      })
    );
  } catch {
    // ignore event dispatch errors
  }
}
