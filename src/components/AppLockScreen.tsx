import { Lock, ShieldAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSettings } from '../app/useSettings';

export function AppLockScreen() {
  const { settings, unlockApp } = useSettings();
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!pin.trim()) {
      setError('Enter your PIN to unlock.');
      return;
    }

    setSubmitting(true);
    try {
      const ok = await unlockApp(pin.trim());
      if (!ok) {
        setError('Incorrect PIN. Please try again.');
        setPin('');
      } else {
        setError(null);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900/60 flex items-center justify-center text-blue-600 dark:text-blue-400">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              LifeOS Screen Lock
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Enter your PIN for <span className="font-medium text-slate-800 dark:text-slate-200">{settings.profileName}</span> to unlock the app and journal content.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="app-lock-pin-input"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              PIN
            </label>
            <input
              id="app-lock-pin-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={8}
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, ''));
                if (error) setError(null);
              }}
              placeholder="••••"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-center font-mono text-lg tracking-[0.4em] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {error && (
              <p className="text-xs font-medium text-red-600 dark:text-red-400 text-center">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || !pin}
            className="w-full min-h-[44px] rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {submitting ? 'Checking…' : 'Unlock'}
          </button>
        </form>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
          <ShieldAlert className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              Screen lock only (not encryption):
            </span>{' '}
            Your PIN hides the interface and journal entries on load; local browser storage itself remains unencrypted JSON.
          </p>
        </div>
      </div>
    </div>
  );
}
