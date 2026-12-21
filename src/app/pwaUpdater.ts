import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export const RELOAD_STORAGE_KEY = 'lifeos_sw_reloaded_at';
export const RELOAD_COOLDOWN_MS = 15_000;
export const UPDATE_CHECK_THROTTLE_MS = 30_000;
export const PERIODIC_CHECK_INTERVAL_MS = 30 * 60 * 1000;
export const STARTUP_GRACE_MS = 5_000;
export const IDLE_THRESHOLD_MS = 15_000;

export interface PwaUpdateState {
  updateAvailable: boolean;
  isUpdating: boolean;
}

let state: PwaUpdateState = {
  updateAvailable: false,
  isUpdating: false,
};

const subscribers = new Set<() => void>();

let initialized = false;
let isReloading = false;
let lastUpdateCheckAt = 0;
let appBootTime = Date.now();
let lastUserInteractionAt = 0;
let currentRegistration: ServiceWorkerRegistration | undefined;
let updateSwFn: ((reloadPage?: boolean) => Promise<void>) | undefined;
let periodicTimer: ReturnType<typeof setInterval> | undefined;

function notify(): void {
  subscribers.forEach((cb) => cb());
}

function setState(patch: Partial<PwaUpdateState>): void {
  state = { ...state, ...patch };
  notify();
}

/**
 * Checks whether a page reload is safe and not within the loop-prevention cooldown.
 */
export function canSafelyReload(now = Date.now()): boolean {
  if (isReloading) return false;
  if (typeof sessionStorage === 'undefined') return true;
  try {
    const raw = sessionStorage.getItem(RELOAD_STORAGE_KEY);
    if (!raw) return true;
    const lastReloadAt = Number(raw);
    if (!Number.isFinite(lastReloadAt)) return true;
    return now - lastReloadAt >= RELOAD_COOLDOWN_MS;
  } catch {
    return true;
  }
}

/**
 * Reloads the page at most once per cooldown window to prevent reload loops.
 */
export function performSafeReload(reloadFn?: () => void, now = Date.now()): boolean {
  if (!canSafelyReload(now)) return false;
  isReloading = true;
  if (typeof sessionStorage !== 'undefined') {
    try {
      sessionStorage.setItem(RELOAD_STORAGE_KEY, String(now));
    } catch {
      // Ignore restricted storage errors
    }
  }
  if (reloadFn) {
    reloadFn();
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
  return true;
}

/**
 * Returns true if the user is actively typing or recently interacted with the UI
 * after the initial startup grace period.
 */
export function isUserActivelyInteracting(now = Date.now()): boolean {
  if (typeof document !== 'undefined') {
    const active = document.activeElement as HTMLElement | null;
    if (active) {
      const tag = active.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        active.isContentEditable
      ) {
        return true;
      }
    }
  }

  if (now - appBootTime <= STARTUP_GRACE_MS) {
    return false;
  }

  return lastUserInteractionAt > 0 && now - lastUserInteractionAt < IDLE_THRESHOLD_MS;
}

/**
 * Checks for a newer service worker if online and outside the throttle window.
 * Network/offline errors are caught gracefully.
 */
export async function checkForPwaUpdate(force = false, now = Date.now()): Promise<boolean> {
  if (!currentRegistration) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (!force && now - lastUpdateCheckAt < UPDATE_CHECK_THROTTLE_MS) return false;

  lastUpdateCheckAt = now;
  try {
    await currentRegistration.update();
    return true;
  } catch {
    return false;
  }
}

/**
 * Activates a waiting service worker and reloads safely.
 */
export async function applyPwaUpdate(): Promise<void> {
  if (!updateSwFn) return;
  setState({ isUpdating: true });
  try {
    await updateSwFn(true);
  } catch {
    setState({ isUpdating: false });
  }
}

/**
 * Dismisses the update banner for the current session without affecting user data.
 */
export function dismissPwaUpdate(): void {
  setState({ updateAvailable: false, isUpdating: false });
}

/**
 * Resets internal module state (intended for unit tests only).
 */
export function resetPwaUpdaterForTests(): void {
  if (periodicTimer) {
    clearInterval(periodicTimer);
    periodicTimer = undefined;
  }
  initialized = false;
  isReloading = false;
  lastUpdateCheckAt = 0;
  appBootTime = Date.now();
  lastUserInteractionAt = 0;
  currentRegistration = undefined;
  updateSwFn = undefined;
  state = { updateAvailable: false, isUpdating: false };
  subscribers.clear();
}

/**
 * Sets internal test hooks (intended for unit tests only).
 */
export function setPwaUpdaterTestHooks(hooks: {
  registration?: ServiceWorkerRegistration;
  updateSw?: (reloadPage?: boolean) => Promise<void>;
  bootTime?: number;
  lastInteractionAt?: number;
}): void {
  if ('registration' in hooks) currentRegistration = hooks.registration;
  if ('updateSw' in hooks) updateSwFn = hooks.updateSw;
  if (typeof hooks.bootTime === 'number') appBootTime = hooks.bootTime;
  if (typeof hooks.lastInteractionAt === 'number') {
    lastUserInteractionAt = hooks.lastInteractionAt;
  }
}

/**
 * Initializes service worker registration, lifecycle update checks (focus, visibility,
 * online, periodic), and safe update activation.
 */
export function initPwaUpdater(): void {
  if (initialized || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }
  initialized = true;
  appBootTime = Date.now();

  const recordInteraction = () => {
    lastUserInteractionAt = Date.now();
  };
  window.addEventListener('pointerdown', recordInteraction, { passive: true });
  window.addEventListener('keydown', recordInteraction, { passive: true });
  window.addEventListener('input', recordInteraction, { passive: true });

  updateSwFn = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      currentRegistration = registration;
      void checkForPwaUpdate(true);

      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          void checkForPwaUpdate();
        }
      };
      const handleOnlineOrFocus = () => {
        void checkForPwaUpdate();
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('online', handleOnlineOrFocus);
      window.addEventListener('focus', handleOnlineOrFocus);

      if (!periodicTimer) {
        periodicTimer = setInterval(() => {
          void checkForPwaUpdate();
        }, PERIODIC_CHECK_INTERVAL_MS);
      }
    },
    onNeedRefresh() {
      if (!isUserActivelyInteracting() && canSafelyReload()) {
        void applyPwaUpdate();
      } else {
        setState({ updateAvailable: true, isUpdating: false });
      }
    },
    onNeedReload() {
      performSafeReload();
    },
    onRegisterError() {
      // Offline or restricted environments should continue working gracefully
    },
  });
}

export function usePwaUpdate() {
  const [snapshot, setSnapshot] = useState<PwaUpdateState>(state);

  useEffect(() => {
    const sync = () => setSnapshot(state);
    subscribers.add(sync);
    sync();
    return () => {
      subscribers.delete(sync);
    };
  }, []);

  return {
    updateAvailable: snapshot.updateAvailable,
    isUpdating: snapshot.isUpdating,
    applyUpdate: applyPwaUpdate,
    dismissUpdate: dismissPwaUpdate,
  };
}
