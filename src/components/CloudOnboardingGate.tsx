import { useMemo, useState } from 'react';
import { AlertTriangle, Globe, Moon, Sun, Users } from 'lucide-react';
import { Dictionary } from '../i18n';
import { Lang, ThemeMode } from '../types';

interface CloudOnboardingGateProps {
  t: Dictionary;
  lang: Lang;
  theme: ThemeMode;
  initialName: string;
  isConnecting: boolean;
  errorMessage?: string | null;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onConnectWithName: (name: string) => void;
  onPreviewOffline: (name: string) => void;
}

export function CloudOnboardingGate({
  t,
  lang,
  theme,
  initialName,
  isConnecting,
  errorMessage,
  onToggleLang,
  onToggleTheme,
  onConnectWithName,
  onPreviewOffline,
}: CloudOnboardingGateProps) {
  const [name, setName] = useState(initialName);
  const [imgFailed, setImgFailed] = useState(false);

  const isInAppBrowser = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /FBAN|FBAV|Instagram|WhatsApp|Snapchat|Line|MicroMessenger|;\s*wv\)/i.test(
      navigator.userAgent || ''
    );
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) return;
    onConnectWithName(cleaned);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-transparent dark:text-slate-100">
      {/* Minimal Header */}
      <header className="border-b border-slate-200 dark:border-violet-500/20 bg-white/95 dark:bg-[#0d1428]/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <span className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            {t.brandTitle}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'العربية' : 'English'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {theme === 'dark' ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Onboarding */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-6 py-6 sm:py-10">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch aster-card aster-fade-up border border-slate-200 dark:border-violet-500/25 bg-white dark:bg-[#121a30]/85 overflow-hidden">
          <div className="lg:col-span-6 p-5 sm:p-10 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                <Users className="w-4 h-4" />
                <span>{t.cloudSyncedLabel}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 text-balance">
                {t.onboardingTitle}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.onboardingSubtitle}
              </p>
            </div>

            {isInAppBrowser && (
              <div
                role="status"
                className="rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200 leading-relaxed"
              >
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{t.inAppBrowserNotice}</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-600 dark:text-rose-300 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="scholar-name-input"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  {t.yourNameLabel}
                </label>
                <input
                  id="scholar-name-input"
                  type="text"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.yourNamePlaceholder}
                  className="w-full px-4 py-3 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <button
                type="submit"
                disabled={isConnecting || !name.trim()}
                className="aster-btn-pro w-full px-5 py-3 text-sm font-semibold rounded-xl disabled:opacity-50 cursor-pointer"
              >
                {t.enterCloudDashboardBtn}
              </button>
            </form>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
              <button
                type="button"
                onClick={() => onPreviewOffline(name.trim() || 'Aster Scholar')}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline underline-offset-4 cursor-pointer"
              >
                {t.previewOfflineBtn}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[420px] bg-slate-900">
            {!imgFailed ? (
              <img
                src="/src/assets/images/hero_astral_study_1797075651062.jpg"
                alt="Astral study desk overlooking midnight stars"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-slate-900 via-[#131A2A] to-slate-800" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent flex flex-col justify-end p-8">
              <p className="text-base font-semibold text-white text-balance">
                {t.heroTitle}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
