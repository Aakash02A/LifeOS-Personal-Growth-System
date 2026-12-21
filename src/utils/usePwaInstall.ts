import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function checkIsInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandaloneMatch =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const isNavigatorStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isStandaloneMatch || isNavigatorStandalone;
}

function checkIsIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isLegacyIOS = /iphone|ipad|ipod/.test(ua);
  const isIPadOS =
    ua.includes('macintosh') &&
    typeof window.navigator.maxTouchPoints === 'number' &&
    window.navigator.maxTouchPoints > 1;
  return isLegacyIOS || isIPadOS;
}

function checkIsEmbedded(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

let deferredPromptStore: BeforeInstallPromptEvent | null = null;
let installedStore = checkIsInstalled();
let listenersInitialized = false;
const subscribers = new Set<() => void>();

function notifySubscribers() {
  subscribers.forEach((cb) => cb());
}

/**
 * Registers global beforeinstallprompt / appinstalled / display-mode listeners once at app startup
 * so install prompts fired before Settings opens are captured reliably in memory.
 */
export function initPwaInstallCapture(): void {
  if (listenersInitialized || typeof window === 'undefined') return;
  listenersInitialized = true;
  installedStore = checkIsInstalled();

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    deferredPromptStore = event as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    installedStore = true;
    deferredPromptStore = null;
    notifySubscribers();
  });

  if (typeof window.matchMedia === 'function') {
    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const onDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        installedStore = true;
        deferredPromptStore = null;
        notifySubscribers();
      }
    };
    mediaQuery.addEventListener('change', onDisplayModeChange);
  }
}

initPwaInstallCapture();

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [isIOS] = useState<boolean>(checkIsIOS);
  const [isEmbedded] = useState<boolean>(checkIsEmbedded);

  useEffect(() => {
    initPwaInstallCapture();
    const forceUpdate = () => setTick((t) => t + 1);
    subscribers.add(forceUpdate);
    // Sync in case standalone status changed prior to subscribe
    if (!installedStore && checkIsInstalled()) {
      installedStore = true;
      deferredPromptStore = null;
    }
    return () => {
      subscribers.delete(forceUpdate);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    if (!deferredPromptStore) return false;
    await deferredPromptStore.prompt();
    const { outcome } = await deferredPromptStore.userChoice;
    if (outcome === 'accepted') {
      installedStore = true;
    }
    deferredPromptStore = null;
    notifySubscribers();
    return outcome === 'accepted';
  }, []);

  const isInstalled = installedStore;
  const canInstall = Boolean(deferredPromptStore) && !isInstalled;

  return {
    canInstall,
    isInstalled,
    isIOS,
    isEmbedded,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
