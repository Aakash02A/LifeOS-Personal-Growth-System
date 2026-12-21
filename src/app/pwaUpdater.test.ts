import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockRegisterSW } = vi.hoisted(() => ({
  mockRegisterSW: vi.fn(),
}));

vi.mock('virtual:pwa-register', () => ({
  registerSW: mockRegisterSW,
}));

import {
  applyPwaUpdate,
  canSafelyReload,
  checkForPwaUpdate,
  dismissPwaUpdate,
  IDLE_THRESHOLD_MS,
  initPwaUpdater,
  isUserActivelyInteracting,
  performSafeReload,
  RELOAD_COOLDOWN_MS,
  RELOAD_STORAGE_KEY,
  resetPwaUpdaterForTests,
  setPwaUpdaterTestHooks,
  UPDATE_CHECK_THROTTLE_MS,
} from './pwaUpdater';

function createMockStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('pwaUpdater', () => {
  beforeEach(() => {
    resetPwaUpdaterForTests();
    vi.clearAllMocks();
    vi.stubGlobal('sessionStorage', createMockStorage());
    vi.stubGlobal('localStorage', createMockStorage());
  });

  afterEach(() => {
    resetPwaUpdaterForTests();
    vi.unstubAllGlobals();
  });

  it('prevents reload loops within the cooldown window and leaves localStorage intact', () => {
    localStorage.setItem('lifeos.tasks', JSON.stringify([{ id: 't1', title: 'Keep me' }]));

    const reloadSpy = vi.fn();
    const t0 = 1_000_000;

    expect(canSafelyReload(t0)).toBe(true);
    expect(performSafeReload(reloadSpy, t0)).toBe(true);
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(RELOAD_STORAGE_KEY)).toBe(String(t0));

    // Second call on same page lifecycle is blocked
    expect(canSafelyReload(t0 + 1000)).toBe(false);
    expect(performSafeReload(reloadSpy, t0 + 1000)).toBe(false);
    expect(reloadSpy).toHaveBeenCalledTimes(1);

    // Even after a fresh module state, cooldown in sessionStorage blocks rapid reloads
    resetPwaUpdaterForTests();
    expect(canSafelyReload(t0 + RELOAD_COOLDOWN_MS - 1000)).toBe(false);
    expect(canSafelyReload(t0 + RELOAD_COOLDOWN_MS + 1)).toBe(true);

    // User data in localStorage is untouched
    expect(localStorage.getItem('lifeos.tasks')).toBe(
      JSON.stringify([{ id: 't1', title: 'Keep me' }]),
    );
  });

  it('skips update checks when offline, throttles rapid checks, and handles errors gracefully', async () => {
    const updateMock = vi.fn().mockResolvedValue(undefined);
    setPwaUpdaterTestHooks({
      registration: { update: updateMock } as unknown as ServiceWorkerRegistration,
    });

    vi.stubGlobal('navigator', { onLine: false });
    expect(await checkForPwaUpdate(true, 10_000)).toBe(false);
    expect(updateMock).not.toHaveBeenCalled();

    vi.stubGlobal('navigator', { onLine: true });
    expect(await checkForPwaUpdate(false, 50_000)).toBe(true);
    expect(updateMock).toHaveBeenCalledTimes(1);

    // Throttled within UPDATE_CHECK_THROTTLE_MS
    expect(await checkForPwaUpdate(false, 50_000 + UPDATE_CHECK_THROTTLE_MS - 1)).toBe(false);
    expect(updateMock).toHaveBeenCalledTimes(1);

    // Allowed after throttle expires
    expect(await checkForPwaUpdate(false, 50_000 + UPDATE_CHECK_THROTTLE_MS + 1)).toBe(true);
    expect(updateMock).toHaveBeenCalledTimes(2);

    // Network failure during update() is caught gracefully
    updateMock.mockRejectedValueOnce(new Error('Network error'));
    expect(await checkForPwaUpdate(true, 200_000)).toBe(false);
  });

  it('detects active user interaction accurately', () => {
    const bootTime = 100_000;
    setPwaUpdaterTestHooks({
      bootTime,
      lastInteractionAt: bootTime + 1_000,
    });

    // During startup grace period, not considered interrupting
    expect(isUserActivelyInteracting(bootTime + 2_000)).toBe(false);

    // After startup grace period, recent interaction blocks immediate reload
    expect(isUserActivelyInteracting(bootTime + 6_000)).toBe(true);

    // Once idle past IDLE_THRESHOLD_MS, safe to auto-apply
    expect(isUserActivelyInteracting(bootTime + 1_000 + IDLE_THRESHOLD_MS + 1)).toBe(false);

    // Focused form input always counts as active interaction
    vi.stubGlobal('document', {
      activeElement: { tagName: 'INPUT', isContentEditable: false },
    });
    expect(isUserActivelyInteracting(bootTime + 100_000)).toBe(true);
  });

  it('registers SW with lifecycle update checks and handles manual update/dismiss', async () => {
    const updateMock = vi.fn().mockResolvedValue(undefined);
    const updateSwMock = vi.fn().mockResolvedValue(undefined);
    const docListeners = new Map<string, EventListener>();
    const winListeners = new Map<string, EventListener>();

    vi.stubGlobal('navigator', {
      onLine: true,
      serviceWorker: {},
    });
    vi.stubGlobal('document', {
      visibilityState: 'visible',
      activeElement: null,
      addEventListener: (ev: string, cb: EventListener) => docListeners.set(ev, cb),
      removeEventListener: (ev: string) => docListeners.delete(ev),
    });
    vi.stubGlobal('window', {
      location: { reload: vi.fn() },
      addEventListener: (ev: string, cb: EventListener) => winListeners.set(ev, cb),
      removeEventListener: (ev: string) => winListeners.delete(ev),
    });

    mockRegisterSW.mockImplementation((opts: {
      onRegisteredSW?: (url: string, reg: ServiceWorkerRegistration) => void;
    }) => {
      opts.onRegisteredSW?.('/sw.js', { update: updateMock } as unknown as ServiceWorkerRegistration);
      return updateSwMock;
    });

    initPwaUpdater();
    expect(mockRegisterSW).toHaveBeenCalledTimes(1);
    expect(updateMock).toHaveBeenCalledTimes(1);
    expect(docListeners.has('visibilitychange')).toBe(true);
    expect(winListeners.has('online')).toBe(true);
    expect(winListeners.has('focus')).toBe(true);

    await applyPwaUpdate();
    expect(updateSwMock).toHaveBeenCalledWith(true);
    dismissPwaUpdate();
  });
});
