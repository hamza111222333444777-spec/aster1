export type AccentThemeId = 'lavender' | 'ocean' | 'emerald' | 'sunset' | 'amber';
export type CompanionId = 'starbot' | 'astrocat' | 'moonowl' | 'cometfox';

export interface StudioPrefs {
  accentTheme: AccentThemeId;
  avatarEmoji: string; // '' means show user display initial
  companion: CompanionId;
}

const STORAGE_KEY = 'aster_studio_prefs_v1';

export const DEFAULT_STUDIO_PREFS: StudioPrefs = {
  accentTheme: 'lavender',
  avatarEmoji: '',
  companion: 'starbot',
};

export interface AccentThemeOption {
  id: AccentThemeId;
  labelAr: string;
  labelEn: string;
  swatch: string;
}

export const ACCENT_THEMES: AccentThemeOption[] = [
  { id: 'lavender', labelAr: 'لافندر أستر', labelEn: 'Aster Lavender', swatch: '#937bf5' },
  { id: 'ocean', labelAr: 'سماوي فضائي', labelEn: 'Cosmic Ocean', swatch: '#0ea5e9' },
  { id: 'emerald', labelAr: 'زمردي هادئ', labelEn: 'Nebula Mint', swatch: '#10b981' },
  { id: 'sunset', labelAr: 'وردي مجري', labelEn: 'Sunset Rose', swatch: '#ec4899' },
  { id: 'amber', labelAr: 'ذهبي نجومي', labelEn: 'Solar Gold', swatch: '#f59e0b' },
];

export const AVATAR_OPTIONS: { value: string; labelAr: string; labelEn: string }[] = [
  { value: '', labelAr: 'الحرف', labelEn: 'Initial' },
  { value: '🚀', labelAr: 'صاروخ', labelEn: 'Rocket' },
  { value: '🌟', labelAr: 'نجمة', labelEn: 'Star' },
  { value: '🪐', labelAr: 'كوكب', labelEn: 'Planet' },
  { value: '🦉', labelAr: 'بومة حكيمة', labelEn: 'Owl' },
  { value: '🦊', labelAr: 'ثعلب سريع', labelEn: 'Fox' },
  { value: '🐱', labelAr: 'قط فلكي', labelEn: 'Cat' },
  { value: '⚡', labelAr: 'طاقة', labelEn: 'Bolt' },
  { value: '🎓', labelAr: 'متفوق', labelEn: 'Scholar' },
];

export const COMPANION_OPTIONS: {
  id: CompanionId;
  emoji: string;
  nameAr: string;
  nameEn: string;
}[] = [
  { id: 'starbot', emoji: '🤖', nameAr: 'ستار بوت', nameEn: 'Star Bot' },
  { id: 'astrocat', emoji: '😺', nameAr: 'أسترو كات', nameEn: 'Astro Cat' },
  { id: 'moonowl', emoji: '🦉', nameAr: 'مون أول', nameEn: 'Moon Owl' },
  { id: 'cometfox', emoji: '🦊', nameAr: 'كوميت فوكس', nameEn: 'Comet Fox' },
];

export function loadStudioPrefs(): StudioPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STUDIO_PREFS;
    const parsed = JSON.parse(raw) as Partial<StudioPrefs>;
    const validAccent = ACCENT_THEMES.some((t) => t.id === parsed.accentTheme)
      ? (parsed.accentTheme as AccentThemeId)
      : 'lavender';
    const validCompanion = COMPANION_OPTIONS.some((c) => c.id === parsed.companion)
      ? (parsed.companion as CompanionId)
      : 'starbot';
    const validEmoji =
      typeof parsed.avatarEmoji === 'string' &&
      AVATAR_OPTIONS.some((a) => a.value === parsed.avatarEmoji)
        ? parsed.avatarEmoji
        : '';
    return {
      accentTheme: validAccent,
      avatarEmoji: validEmoji,
      companion: validCompanion,
    };
  } catch {
    return DEFAULT_STUDIO_PREFS;
  }
}

export function saveStudioPrefs(prefs: StudioPrefs): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function applyAccentThemeToDom(accentTheme: AccentThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-aster-accent', accentTheme);
}
