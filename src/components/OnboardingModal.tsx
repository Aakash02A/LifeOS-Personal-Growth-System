import { ArrowLeft, ArrowRight, Check, Download, HardDrive, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSettings } from '../app/useSettings';
import type { ThemeMode, WeekStartDay } from '../types/common';
import { SUPPORTED_CURRENCIES, type CurrencyCode } from '../utils/format';

export function OnboardingModal() {
  const { settings, updateSettings } = useSettings();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [profileName, setProfileName] = useState(
    settings.profileName === 'Personal' ? '' : settings.profileName,
  );
  const [theme, setTheme] = useState<ThemeMode>(settings.theme);
  const [weekStartDay, setWeekStartDay] = useState<WeekStartDay>(settings.weekStartDay);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.defaultCurrency);

  const [calories, setCalories] = useState(String(settings.dailyCalorieTarget));
  const [water, setWater] = useState(String(settings.dailyWaterTargetMl));
  const [sleep, setSleep] = useState(String(settings.dailySleepTargetHours));
  const [meditation, setMeditation] = useState(
    String(settings.dailyMeditationTargetMinutes),
  );
  const [study, setStudy] = useState(String(settings.dailyStudyTargetMinutes));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        updateSettings({ onboardingCompleted: true });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [updateSettings]);

  const handleThemePreview = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    updateSettings({ theme: nextTheme });
  };

  const handleStep1Next = () => {
    setError(null);
    setStep(2);
  };

  const validateAndSaveTargets = (): boolean => {
    const calNum = Math.round(Number(calories));
    const waterNum = Math.round(Number(water));
    const sleepNum = Number(sleep);
    const medNum = Math.round(Number(meditation));
    const studyNum = Math.round(Number(study));

    if (!Number.isFinite(calNum) || calNum < 500 || calNum > 10000) {
      setError('Daily calories must be between 500 and 10,000 kcal.');
      return false;
    }
    if (!Number.isFinite(waterNum) || waterNum < 250 || waterNum > 10000) {
      setError('Daily water target must be between 250 and 10,000 ml.');
      return false;
    }
    if (!Number.isFinite(sleepNum) || sleepNum < 3 || sleepNum > 16) {
      setError('Daily sleep target must be between 3 and 16 hours.');
      return false;
    }
    if (!Number.isFinite(medNum) || medNum < 1 || medNum > 180) {
      setError('Daily meditation target must be between 1 and 180 minutes.');
      return false;
    }
    if (!Number.isFinite(studyNum) || studyNum < 5 || studyNum > 720) {
      setError('Daily study target must be between 5 and 720 minutes.');
      return false;
    }

    setError(null);
    return true;
  };

  const handleStep2Next = () => {
    if (!validateAndSaveTargets()) return;
    setStep(3);
  };

  const handleFinish = (event: FormEvent) => {
    event.preventDefault();
    if (!validateAndSaveTargets()) {
      setStep(2);
      return;
    }

    updateSettings({
      profileName: profileName.trim() || 'Personal',
      theme,
      weekStartDay,
      defaultCurrency: currency,
      dailyCalorieTarget: Math.round(Number(calories)),
      dailyWaterTargetMl: Math.round(Number(water)),
      dailySleepTargetHours: Number(Number(sleep).toFixed(1)),
      dailyMeditationTargetMinutes: Math.round(Number(meditation)),
      dailyStudyTargetMinutes: Math.round(Number(study)),
      onboardingCompleted: true,
    });
  };

  const handleSkip = () => {
    updateSettings({ onboardingCompleted: true });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        aria-hidden="true"
      />
      <form
        onSubmit={handleFinish}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xl space-y-6 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Welcome Setup · Step {step} of 3
            </span>
            <h2
              id="onboarding-title"
              className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100"
            >
              {step === 1
                ? 'Set up your personal workspace'
                : step === 2
                  ? 'Choose your daily targets'
                  : 'Your data & backup promise'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            aria-label="Skip welcome setup"
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Step progress bar */}
        <div className="grid grid-cols-3 gap-2" aria-hidden="true">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= step ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-800'
              }`}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="onboarding-name"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Your Name (for dashboard greeting)
              </label>
              <input
                id="onboarding-name"
                type="text"
                maxLength={80}
                autoFocus
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="e.g. Alex (defaults to Personal)"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Theme
                </span>
                <div
                  role="group"
                  aria-label="Theme preference"
                  className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
                >
                  {(['light', 'dark'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleThemePreview(mode)}
                      aria-pressed={theme === mode}
                      className={`py-2 text-sm font-medium rounded-md transition-colors ${
                        theme === mode
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {mode === 'light' ? 'Light' : 'Dark'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Week Starts On
                </span>
                <div
                  role="group"
                  aria-label="Week start day"
                  className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
                >
                  {(['monday', 'sunday'] as const).map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setWeekStartDay(day)}
                      aria-pressed={weekStartDay === day}
                      className={`py-2 text-sm font-medium rounded-md transition-colors ${
                        weekStartDay === day
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {day === 'monday' ? 'Monday' : 'Sunday'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="onboarding-currency"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Default Currency
              </label>
              <select
                id="onboarding-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full sm:w-44 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SUPPORTED_CURRENCIES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              These daily goals power your five-pillar scores on the Dashboard. You can change them anytime in Settings.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="onboarding-calories"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Daily Calories (kcal)
                </label>
                <input
                  id="onboarding-calories"
                  type="number"
                  min={500}
                  max={10000}
                  step={50}
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-water"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Daily Water (ml)
                </label>
                <input
                  id="onboarding-water"
                  type="number"
                  min={250}
                  max={10000}
                  step={100}
                  value={water}
                  onChange={(e) => setWater(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-sleep"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Daily Sleep (hours)
                </label>
                <input
                  id="onboarding-sleep"
                  type="number"
                  min={3}
                  max={16}
                  step={0.5}
                  value={sleep}
                  onChange={(e) => setSleep(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="onboarding-meditation"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Daily Meditation (min)
                </label>
                <input
                  id="onboarding-meditation"
                  type="number"
                  min={1}
                  max={180}
                  step={1}
                  value={meditation}
                  onChange={(e) => setMeditation(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="onboarding-study"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                >
                  Daily Study Time (minutes)
                </label>
                <input
                  id="onboarding-study"
                  type="number"
                  min={5}
                  max={720}
                  step={5}
                  value={study}
                  onChange={(e) => setStudy(e.target.value)}
                  className="w-full sm:w-52 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {error && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3.5 text-sm">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 flex items-start gap-3">
              <HardDrive
                className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  100% Local Browser Storage
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  LifeOS never uploads your entries, finances, or journal to any server. Everything lives inside this browser on your device and works offline.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 flex items-start gap-3">
              <Download
                className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  Export JSON Backups Regularly
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Clearing browser site data or switching devices will wipe local storage. Use{' '}
                  <strong className="text-slate-800 dark:text-slate-200">
                    Settings → Backup &amp; Restore
                  </strong>{' '}
                  to download a portable JSON backup anytime (LifeOS also reminds you after 14 days).
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 flex items-start gap-3">
              <ShieldCheck
                className="h-5 w-5 text-slate-600 dark:text-slate-300 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                  Optional Screen Lock &amp; Sample Data
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  You can set a PIN screen lock or load 1 year of sample data to explore charts and reports anytime in Settings.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          >
            Skip setup
          </button>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </button>
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={handleStep1Next}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Next
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={handleStep2Next}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                Next
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {step === 3 && (
              <button
                type="submit"
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Start Using LifeOS
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
