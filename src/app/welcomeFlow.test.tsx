import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WelcomeModal } from '../components/WelcomeModal';
import {
  STORAGE_KEYS,
  collectionArraySchema,
  createDefaultSettings,
  createMemoryStorageBackend,
  createStorageClient,
  metaSchema,
  runMigrations,
  settingsSchema,
} from '../storage';
import { generateId } from '../utils/id';
import { getActiveWelcomeModal, getNextFocusIndexForTab } from './welcomeFlow';

describe('first-run welcome modal flow', () => {
  it('shows the welcome modal only when hasSeenWelcome is false', () => {
    expect(
      getActiveWelcomeModal({ hasSeenWelcome: false, onboardingCompleted: false }),
    ).toBe('welcome');

    // Replay case: even if setup is already done, setting hasSeenWelcome=false shows WelcomeModal
    expect(
      getActiveWelcomeModal({ hasSeenWelcome: false, onboardingCompleted: true }),
    ).toBe('welcome');

    // Once hasSeenWelcome is true, WelcomeModal does not show
    expect(
      getActiveWelcomeModal({ hasSeenWelcome: true, onboardingCompleted: true }),
    ).toBeNull();
    expect(
      getActiveWelcomeModal({ hasSeenWelcome: true, onboardingCompleted: false }),
    ).not.toBe('welcome');
  });

  it('stores hasSeenWelcome=true through the storage module when Get started is completed', () => {
    const backend = createMemoryStorageBackend();
    const client = createStorageClient(backend);
    runMigrations(client);

    const initialSettings = client.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
    expect(initialSettings.hasSeenWelcome).toBe(false);
    expect(getActiveWelcomeModal(initialSettings)).toBe('welcome');

    // Simulate clicking "Get started" -> updates hasSeenWelcome through storage module
    const updated = client.update(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
      (current) => ({
        ...current,
        hasSeenWelcome: true,
        updatedAt: new Date().toISOString(),
      }),
    );

    expect(updated.hasSeenWelcome).toBe(true);

    const reloaded = client.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
    expect(reloaded.hasSeenWelcome).toBe(true);
  });

  it('opens the 3-step setup after Get started only when onboardingCompleted is false', () => {
    // Incomplete setup -> opens 3-step setup right after Get started
    expect(
      getActiveWelcomeModal({ hasSeenWelcome: true, onboardingCompleted: false }),
    ).toBe('setup');

    // Completed setup (e.g. replayed welcome tour) -> stays on Dashboard (null)
    expect(
      getActiveWelcomeModal({ hasSeenWelcome: true, onboardingCompleted: true }),
    ).toBeNull();
  });

  it('skips the welcome modal during v9 migration for existing users with data or completed setup', () => {
    const now = '2026-12-06T10:00:00.000Z';

    // Case 1: Existing v8 user with logged data (even if onboardingCompleted was false)
    const userWithDataBackend = createMemoryStorageBackend();
    const userWithDataClient = createStorageClient(userWithDataBackend);
    userWithDataClient.set(STORAGE_KEYS.META, metaSchema, {
      schemaVersion: 8,
      updatedAt: now,
      lastExportAt: null,
    });
    const baseSettings = createDefaultSettings();
    userWithDataClient.set(STORAGE_KEYS.SETTINGS, settingsSchema, baseSettings);
    userWithDataClient.set(STORAGE_KEYS.TASKS, collectionArraySchema, [
      {
        id: generateId(),
        title: 'Existing task',
        priority: 'medium',
        dueDate: '2026-12-06',
        status: 'todo',
        goalId: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    runMigrations(userWithDataClient);
    const migratedWithData = userWithDataClient.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
    expect(migratedWithData.hasSeenWelcome).toBe(true);
    expect(getActiveWelcomeModal(migratedWithData)).toBe('setup');

    // Case 2: Existing v8 user who already completed setup (no collections yet)
    const completedSetupBackend = createMemoryStorageBackend();
    const completedSetupClient = createStorageClient(completedSetupBackend);
    completedSetupClient.set(STORAGE_KEYS.META, metaSchema, {
      schemaVersion: 8,
      updatedAt: now,
      lastExportAt: null,
    });
    completedSetupClient.set(STORAGE_KEYS.SETTINGS, settingsSchema, {
      ...createDefaultSettings(),
      onboardingCompleted: true,
    });

    runMigrations(completedSetupClient);
    const migratedCompleted = completedSetupClient.get(
      STORAGE_KEYS.SETTINGS,
      settingsSchema,
      createDefaultSettings(),
    );
    expect(migratedCompleted.hasSeenWelcome).toBe(true);
    expect(getActiveWelcomeModal(migratedCompleted)).toBeNull();
  });

  it('renders accessible WelcomeModal with required content and without close or sample data buttons', () => {
    const html = renderToStaticMarkup(<WelcomeModal onGetStarted={() => {}} />);

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('LifeOS');
    expect(html).toContain('Welcome to LifeOS');
    expect(html).toContain('Your personal growth tracker');
    expect(html).toContain(
      'Track five areas of your life in one place, and keep your guides in Docs.',
    );
    expect(html).toContain('Physical Health');
    expect(html).toContain('Mental Health');
    expect(html).toContain('Learning');
    expect(html).toContain('Finance');
    expect(html).toContain('Discipline');
    expect(html).toContain('Docs');
    expect(html).toContain('Private: your data stays on this device. No account needed.');
    expect(html).toContain('Get started');

    // Must not have a close button or sample data button
    expect(html.toLowerCase()).not.toContain('sample data');
    expect(html.toLowerCase()).not.toContain('aria-label="close');
    expect(html.toLowerCase()).not.toContain('skip');
  });

  it('traps Tab navigation within dialog focusable elements', () => {
    // Single focusable button wraps back to index 0 on both Tab and Shift+Tab
    expect(getNextFocusIndexForTab(0, 1, false)).toBe(0);
    expect(getNextFocusIndexForTab(0, 1, true)).toBe(0);

    // Focus outside dialog (-1) enters first or last element
    expect(getNextFocusIndexForTab(-1, 2, false)).toBe(0);
    expect(getNextFocusIndexForTab(-1, 2, true)).toBe(1);

    // Multi-element wrap around
    expect(getNextFocusIndexForTab(1, 2, false)).toBe(0);
    expect(getNextFocusIndexForTab(0, 2, true)).toBe(1);
  });
});
