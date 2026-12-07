import {
  Activity,
  BookOpen,
  Brain,
  CheckSquare,
  FileText,
  Lock,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { getNextFocusIndexForTab } from '../app/welcomeFlow';

interface WelcomeAreaItem {
  label: string;
  icon: LucideIcon;
}

const WELCOME_AREAS: WelcomeAreaItem[] = [
  { label: 'Physical Health', icon: Activity },
  { label: 'Mental Health', icon: Brain },
  { label: 'Learning', icon: BookOpen },
  { label: 'Finance', icon: Wallet },
  { label: 'Discipline', icon: CheckSquare },
  { label: 'Docs', icon: FileText },
];

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface WelcomeModalProps {
  onGetStarted: () => void;
}

export function WelcomeModal({ onGetStarted }: WelcomeModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const getStartedButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (getStartedButtonRef.current) {
      getStartedButtonRef.current.focus();
    } else {
      dialogRef.current?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        // Escape must not dismiss the first-run welcome modal
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (event.key !== 'Tab') return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      const currentIndex = active ? focusables.indexOf(active) : -1;
      const nextIndex = getNextFocusIndexForTab(
        currentIndex,
        focusables.length,
        event.shiftKey,
      );

      event.preventDefault();
      focusables[nextIndex]?.focus();
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        aria-describedby="welcome-modal-description"
        tabIndex={-1}
        className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-blue-600 text-white font-display text-xs font-bold"
              aria-hidden="true"
            >
              L
            </span>
            <span>LifeOS</span>
          </div>
          <h2
            id="welcome-modal-title"
            className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Welcome to LifeOS
          </h2>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Your personal growth tracker
          </p>
        </div>

        <p
          id="welcome-modal-description"
          className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
        >
          Track five areas of your life in one place, and keep your guides in Docs.
        </p>

        <ul aria-label="Areas included in LifeOS" className="grid grid-cols-2 gap-2.5">
          {WELCOME_AREAS.map((area) => {
            const Icon = area.icon;
            return (
              <li
                key={area.label}
                className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200"
              >
                <Icon
                  className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400"
                  aria-hidden="true"
                />
                <span className="truncate">{area.label}</span>
              </li>
            );
          })}
        </ul>

        <p className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <Lock
            className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <span>Private: your data stays on this device. No account needed.</span>
        </p>

        <div className="pt-1">
          <button
            ref={getStartedButtonRef}
            type="button"
            onClick={onGetStarted}
            className="w-full min-h-[44px] inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            Get started
          </button>
        </div>
      </div>
    </div>
  );
}
