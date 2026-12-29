import { ReactNode, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Coffee,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { Dictionary } from '../i18n';
import { Lang } from '../types';
import {
  playCompletionChime,
  triggerAlertVibration,
  unlockAudio,
} from '../utils/sound';

interface BreakViewProps {
  t: Dictionary;
  lang: Lang;
  onBackToStudy: () => void;
  onBreakComplete: () => void;
}

type BreakCategory = 'all' | 'video' | 'music' | 'social';

interface EntertainmentPlatform {
  id: string;
  category: Exclude<BreakCategory, 'all'>;
  url: string;
  domain: string;
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  btnEn: string;
  btnAr: string;
  iconBgClass: string;
  hoverBorderClass: string;
  ctaClass: string;
  icon: ReactNode;
}

const BREAK_PRESETS = [5, 10, 15] as const;

const PLATFORMS: EntertainmentPlatform[] = [
  {
    id: 'spotify',
    category: 'music',
    url: 'https://open.spotify.com',
    domain: 'open.spotify.com',
    titleEn: 'Spotify',
    titleAr: 'سبوتيفاي (Spotify)',
    descEn: 'Listen to your favorite songs, chill playlists, or podcasts during your break.',
    descAr: 'اسمع أغانيك المفضلة أو قوائم استرخاء أو بودكاست خفيف في وقت راحتك.',
    btnEn: 'Open Spotify',
    btnAr: 'افتح سبوتيفاي',
    iconBgClass: 'bg-[#1DB954] text-slate-950',
    hoverBorderClass: 'hover:border-[#1DB954]/60 hover:shadow-emerald-500/10',
    ctaClass: 'bg-[#1DB954] text-slate-950 group-hover:bg-[#1ed760]',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M6.2 9.4c3.9-1.15 8.5-.92 11.95 1.13"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M7.1 12.8c3.1-.88 6.8-.68 9.6 1"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M8 16c2.4-.66 5.2-.48 7.35.8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'tiktok',
    category: 'video',
    url: 'https://www.tiktok.com',
    domain: 'tiktok.com',
    titleEn: 'TikTok',
    titleAr: 'تيك توك (TikTok)',
    descEn: 'Watch quick, fun clips while taking a short breather between study blocks.',
    descAr: 'شاهد مقاطع سريعة وافصل ذهنك شوية قبل ما ترجع للمذاكرة.',
    btnEn: 'Open TikTok',
    btnAr: 'افتح تيك توك',
    iconBgClass: 'bg-slate-950 text-white border border-slate-800',
    hoverBorderClass: 'hover:border-cyan-500/60 hover:shadow-cyan-500/10',
    ctaClass:
      'bg-slate-950 text-white dark:bg-white dark:text-slate-950 group-hover:bg-cyan-500 group-hover:text-slate-950',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M15.75 3.5c.6 1.98 2.02 3.43 4 3.9v2.9a7.12 7.12 0 0 1-4-1.28v5.53a5.45 5.45 0 1 1-4.73-5.4v3.01a2.52 2.52 0 1 0 1.82 2.42V3.5h2.91Z"
          fill="#25F4EE"
          transform="translate(-0.7 -0.4)"
        />
        <path
          d="M15.75 3.5c.6 1.98 2.02 3.43 4 3.9v2.9a7.12 7.12 0 0 1-4-1.28v5.53a5.45 5.45 0 1 1-4.73-5.4v3.01a2.52 2.52 0 1 0 1.82 2.42V3.5h2.91Z"
          fill="#FE2C55"
          transform="translate(0.7 0.4)"
        />
        <path
          d="M15.75 3.5c.6 1.98 2.02 3.43 4 3.9v2.9a7.12 7.12 0 0 1-4-1.28v5.53a5.45 5.45 0 1 1-4.73-5.4v3.01a2.52 2.52 0 1 0 1.82 2.42V3.5h2.91Z"
          fill="#FFFFFF"
        />
      </svg>
    ),
  },
  {
    id: 'youtube',
    category: 'video',
    url: 'https://www.youtube.com',
    domain: 'youtube.com',
    titleEn: 'YouTube',
    titleAr: 'يوتيوب (YouTube)',
    descEn: 'Watch a light video, music mix, or quick explanation during your break.',
    descAr: 'شاهد فيديو خفيف أو ملخص سريع أثناء وقت راحتك.',
    btnEn: 'Open YouTube',
    btnAr: 'افتح يوتيوب',
    iconBgClass: 'bg-[#FF0000] text-white',
    hoverBorderClass: 'hover:border-rose-500/60 hover:shadow-rose-500/10',
    ctaClass: 'bg-rose-600 text-white group-hover:bg-rose-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.8 12 4.8 12 4.8s-5.93 0-7.64.45a2.75 2.75 0 0 0-1.94 1.94C2 8.9 2 12 2 12s0 3.1.42 4.81a2.75 2.75 0 0 0 1.94 1.94c1.71.45 7.64.45 7.64.45s5.93 0 7.64-.45a2.75 2.75 0 0 0 1.94-1.94C22 15.1 22 12 22 12s0-3.1-.42-4.81Z"
          fill="#FFFFFF"
          fillOpacity="0.22"
        />
        <path d="M10 8.8 15.6 12 10 15.2V8.8Z" fill="#FFFFFF" />
      </svg>
    ),
  },
  {
    id: 'instagram',
    category: 'social',
    url: 'https://www.instagram.com',
    domain: 'instagram.com',
    titleEn: 'Instagram',
    titleAr: 'إنستجرام (Instagram)',
    descEn: 'Browse Reels, stories, and updates from friends while resting your mind.',
    descAr: 'تصفح الريلز والستوريز وأخبار أصحابك في وقت الاستراحة.',
    btnEn: 'Open Instagram',
    btnAr: 'افتح إنستجرام',
    iconBgClass:
      'bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white',
    hoverBorderClass: 'hover:border-pink-500/60 hover:shadow-pink-500/10',
    ctaClass: 'bg-pink-600 text-white group-hover:bg-pink-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <rect
          x="3.5"
          y="3.5"
          width="17"
          height="17"
          rx="5"
          stroke="currentColor"
          strokeWidth="2"
        />
        <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="2" />
        <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'netflix',
    category: 'video',
    url: 'https://www.netflix.com',
    domain: 'netflix.com',
    titleEn: 'Netflix',
    titleAr: 'نتفليكس (Netflix)',
    descEn: 'Catch part of an episode, documentary, or comedy special when taking a longer break.',
    descAr: 'شاهد حلقة من مسلسلك أو فيلم قصير في وقت الراحة الطويلة.',
    btnEn: 'Open Netflix',
    btnAr: 'افتح نتفليكس',
    iconBgClass: 'bg-[#141414] text-[#E50914] border border-slate-800',
    hoverBorderClass: 'hover:border-red-600/60 hover:shadow-red-600/10',
    ctaClass: 'bg-[#E50914] text-white group-hover:bg-red-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path d="M6.5 4h3v16h-3V4Z" fill="#B20710" />
        <path d="M14.5 4h3v16h-3V4Z" fill="#B20710" />
        <path d="M6.5 4h3l8 16h-3L6.5 4Z" fill="#E50914" />
      </svg>
    ),
  },
  {
    id: 'shahid',
    category: 'video',
    url: 'https://shahid.mbc.net',
    domain: 'shahid.mbc.net',
    titleEn: 'Shahid',
    titleAr: 'شاهد (Shahid)',
    descEn: 'Watch Arabic series, movies, sports highlights, and entertainment shows.',
    descAr: 'تابع المسلسلات والأفلام العربية والبرامج الترفيهية بسهولة.',
    btnEn: 'Open Shahid',
    btnAr: 'افتح شاهد',
    iconBgClass: 'bg-emerald-600 text-white',
    hoverBorderClass: 'hover:border-emerald-500/60 hover:shadow-emerald-500/10',
    ctaClass: 'bg-emerald-600 text-white group-hover:bg-emerald-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <rect
          x="3"
          y="5"
          width="18"
          height="14"
          rx="4"
          fill="currentColor"
          fillOpacity="0.2"
        />
        <path d="M9.5 8.5 16 12l-6.5 3.5V8.5Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    id: 'anghami',
    category: 'music',
    url: 'https://play.anghami.com',
    domain: 'play.anghami.com',
    titleEn: 'Anghami',
    titleAr: 'أنغامي (Anghami)',
    descEn: 'Stream Arabic & international music mixes, playlists, and podcasts.',
    descAr: 'استمع لأشهر الأغاني العربية والعالمية وقوائم المزيكا والبودكاست.',
    btnEn: 'Open Anghami',
    btnAr: 'افتح أنغامي',
    iconBgClass: 'bg-indigo-600 text-white',
    hoverBorderClass: 'hover:border-indigo-500/60 hover:shadow-indigo-500/10',
    ctaClass: 'bg-indigo-600 text-white group-hover:bg-indigo-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M12 4.5a7.5 7.5 0 1 0 7.5 7.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="3.4" fill="currentColor" />
        <path
          d="M16.5 5.5v6.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'soundcloud',
    category: 'music',
    url: 'https://soundcloud.com',
    domain: 'soundcloud.com',
    titleEn: 'SoundCloud',
    titleAr: 'ساوند كلاود (SoundCloud)',
    descEn: 'Discover indie tracks, remixes, lo-fi mixes, and uploaded audio sessions.',
    descAr: 'اسمع تراكات وريمكسات وموسيقى هادئة أو بودكاست متنوع.',
    btnEn: 'Open SoundCloud',
    btnAr: 'افتح ساوند كلاود',
    iconBgClass: 'bg-[#FF5500] text-white',
    hoverBorderClass: 'hover:border-orange-500/60 hover:shadow-orange-500/10',
    ctaClass: 'bg-[#FF5500] text-white group-hover:bg-orange-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M11.5 16.5h6.7a2.8 2.8 0 0 0 .3-5.58A4.2 4.2 0 0 0 10.6 9.5v7h.9Z"
          fill="currentColor"
        />
        <path
          d="M4.5 13.5v3M7 11.5v5M9.2 10.5v6"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'twitch',
    category: 'video',
    url: 'https://www.twitch.tv',
    domain: 'twitch.tv',
    titleEn: 'Twitch',
    titleAr: 'تويتش (Twitch)',
    descEn: 'Watch live gaming streams, esports tournaments, and interactive creators.',
    descAr: 'شاهد البثوث المباشرة والألعاب وصناع المحتوى لايف.',
    btnEn: 'Open Twitch',
    btnAr: 'افتح تويتش',
    iconBgClass: 'bg-[#9146FF] text-white',
    hoverBorderClass: 'hover:border-violet-500/60 hover:shadow-violet-500/10',
    ctaClass: 'bg-[#9146FF] text-white group-hover:bg-violet-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M5 4h14v9.5l-3.5 3.5H12l-2.5 2.5V17H5V4Z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M11 8.5v3.5M15 8.5v3.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'facebook',
    category: 'social',
    url: 'https://www.facebook.com',
    domain: 'facebook.com',
    titleEn: 'Facebook',
    titleAr: 'فيسبوك (Facebook)',
    descEn: 'Check reels, groups, and quick posts from friends and communities.',
    descAr: 'شاهد الفيديوهات والريلز وتابع أصحابك والجروبات في راحتك.',
    btnEn: 'Open Facebook',
    btnAr: 'افتح فيسبوك',
    iconBgClass: 'bg-[#1877F2] text-white',
    hoverBorderClass: 'hover:border-blue-500/60 hover:shadow-blue-500/10',
    ctaClass: 'bg-[#1877F2] text-white group-hover:bg-blue-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M13.5 20v-7h2.4l.4-2.8h-2.8V8.4c0-.8.25-1.4 1.45-1.4H16.4V4.5c-.26-.04-1.15-.12-2.18-.12-2.16 0-3.64 1.32-3.64 3.74v2.08H8.2V13h2.38v7h2.92Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    id: 'x',
    category: 'social',
    url: 'https://x.com',
    domain: 'x.com',
    titleEn: 'X (Twitter)',
    titleAr: 'إكس / تويتر (X)',
    descEn: 'Catch trending topics, sports updates, and quick laughs between sessions.',
    descAr: 'تابع الترندات وأخبار الكورة والميمز السريعة بين الجلسات.',
    btnEn: 'Open X',
    btnAr: 'افتح X',
    iconBgClass: 'bg-slate-900 text-white border border-slate-700',
    hoverBorderClass: 'hover:border-slate-500/60 hover:shadow-slate-500/10',
    ctaClass:
      'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 group-hover:bg-slate-700 dark:group-hover:bg-white',
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none" aria-hidden="true">
        <path
          d="M4.5 4.5h3.8l4.1 5.6 4.7-5.6h2.4l-6 7.1 6.4 8h-3.8l-4.4-6-5 6H4.3l6.3-7.5-6.1-7.6Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
  {
    id: 'discord',
    category: 'social',
    url: 'https://discord.com/app',
    domain: 'discord.com',
    titleEn: 'Discord',
    titleAr: 'ديسكورد (Discord)',
    descEn: 'Jump into voice servers or chat with friends and gaming communities.',
    descAr: 'دردش مع أصحابك أو ادخل سيرفرات الألعاب والمجتمعات الصوتية.',
    btnEn: 'Open Discord',
    btnAr: 'افتح ديسكورد',
    iconBgClass: 'bg-[#5865F2] text-white',
    hoverBorderClass: 'hover:border-indigo-400/60 hover:shadow-indigo-500/10',
    ctaClass: 'bg-[#5865F2] text-white group-hover:bg-indigo-500',
    icon: (
      <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none" aria-hidden="true">
        <path
          d="M19 6.5A14.4 14.4 0 0 0 15.2 5.3l-.2.4a13 13 0 0 1 3.3 1.4 10.6 10.6 0 0 0-12.6 0A13 13 0 0 1 9 5.7l-.2-.4A14.4 14.4 0 0 0 5 6.5C3.4 9.2 3 12 3.2 14.8a14.6 14.6 0 0 0 4.4 2.2l.9-1.4c-.6-.2-1.1-.5-1.6-.8l.4-.3a10.4 10.4 0 0 0 9.4 0l.4.3c-.5.3-1 .6-1.6.8l.9 1.4a14.6 14.6 0 0 0 4.4-2.2c.3-3.2-.4-6-1.8-8.3ZM9.4 13.4c-.8 0-1.5-.8-1.5-1.7s.7-1.7 1.5-1.7c.9 0 1.5.8 1.5 1.7s-.6 1.7-1.5 1.7Zm5.2 0c-.8 0-1.5-.8-1.5-1.7s.6-1.7 1.5-1.7c.8 0 1.5.8 1.5 1.7s-.7 1.7-1.5 1.7Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
];

export function BreakView({
  t,
  lang,
  onBackToStudy,
  onBreakComplete,
}: BreakViewProps) {
  const [category, setCategory] = useState<BreakCategory>('all');
  const [presetMinutes, setPresetMinutes] = useState<number>(5);
  const [secondsLeft, setSecondsLeft] = useState<number>(5 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [endAtMs, setEndAtMs] = useState<number | null>(null);
  const completingRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isRunning || endAtMs === null) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0 && !completingRef.current) {
        completingRef.current = true;
        setIsRunning(false);
        setEndAtMs(null);
        playCompletionChime();
        triggerAlertVibration();
        onBreakComplete();
      }
    };

    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [isRunning, endAtMs, onBreakComplete]);

  const handleSelectPreset = (mins: number) => {
    completingRef.current = false;
    setIsRunning(false);
    setEndAtMs(null);
    setPresetMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleToggleTimer = () => {
    if (isRunning) {
      if (endAtMs !== null) {
        const remaining = Math.max(0, Math.ceil((endAtMs - Date.now()) / 1000));
        setSecondsLeft(remaining);
      }
      setIsRunning(false);
      setEndAtMs(null);
      return;
    }

    unlockAudio();
    completingRef.current = false;
    const baseSeconds = secondsLeft > 0 ? secondsLeft : presetMinutes * 60;
    setSecondsLeft(baseSeconds);
    setEndAtMs(Date.now() + baseSeconds * 1000);
    setIsRunning(true);
  };

  const handleResetTimer = () => {
    completingRef.current = false;
    setIsRunning(false);
    setEndAtMs(null);
    setSecondsLeft(presetMinutes * 60);
  };

  const filteredPlatforms =
    category === 'all'
      ? PLATFORMS
      : PLATFORMS.filter((item) => item.category === category);

  const filterTabs: { id: BreakCategory; label: string }[] = [
    { id: 'all', label: t.breakFilterAll },
    { id: 'music', label: t.breakFilterMusic },
    { id: 'video', label: t.breakFilterVideo },
    { id: 'social', label: t.breakFilterSocial },
  ];

  const minsDisplay = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsDisplay = String(secondsLeft % 60).padStart(2, '0');
  const progressPct = Math.min(
    100,
    Math.max(
      0,
      ((presetMinutes * 60 - secondsLeft) / Math.max(1, presetMinutes * 60)) * 100
    )
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Coffee className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {t.breakPageTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
              {t.breakPageSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToStudy}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.breakBackToStudyBtn}</span>
        </button>
      </section>

      {/* Entertainment Platforms Grid */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {t.breakAppsTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.breakAppsSubtitle}
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 self-start">
            {filterTabs.map((tab) => {
              const active = category === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#131A2A] text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlatforms.map((item) => {
            const title = lang === 'ar' ? item.titleAr : item.titleEn;
            const desc = lang === 'ar' ? item.descAr : item.descEn;
            const btnLabel = lang === 'ar' ? item.btnAr : item.btnEn;
            const safeHref = item.url.startsWith('https://') ? item.url : '#';

            return (
              <a
                key={item.id}
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                className={`group aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-5 flex flex-col justify-between gap-5 ${item.hoverBorderClass}`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform ${item.iconBgClass}`}
                  >
                    {item.icon}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {desc}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80 gap-2">
                  <span
                    dir="ltr"
                    className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate"
                  >
                    {item.domain}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${item.ctaClass}`}
                  >
                    <span>{btnLabel}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* Break Countdown Timer */}
      <section className="aster-card aster-fade-up border border-slate-200 dark:border-violet-500/20 bg-white dark:bg-[#121a30]/80 p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {t.breakTimerTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t.breakTimerSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {BREAK_PRESETS.map((mins) => {
              const active = presetMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => handleSelectPreset(mins)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {mins} {t.minsUnit}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-2">
          <div className="space-y-3 flex-1">
            <div
              dir="ltr"
              className="text-5xl sm:text-6xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-100"
            >
              {minsDisplay}:{secsDisplay}
            </div>
            <div className="w-full max-w-md aster-progress bg-slate-100 dark:bg-[#26314b]">
              <div
                className="aster-progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleToggleTimer}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>{t.breakPauseBtn}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>{t.breakStartBtn}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetTimer}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.breakResetBtn}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
