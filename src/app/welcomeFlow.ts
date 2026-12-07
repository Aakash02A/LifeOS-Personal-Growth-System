export type ActiveWelcomeModal = 'welcome' | 'setup' | null;

export function getActiveWelcomeModal(settings: {
  hasSeenWelcome: boolean;
  onboardingCompleted: boolean;
}): ActiveWelcomeModal {
  if (!settings.hasSeenWelcome) {
    return 'welcome';
  }
  if (!settings.onboardingCompleted) {
    return 'setup';
  }
  return null;
}

export function getNextFocusIndexForTab(
  currentIndex: number,
  total: number,
  shiftKey: boolean,
): number {
  if (total <= 0) return -1;
  if (currentIndex < 0 || currentIndex >= total) {
    return shiftKey ? total - 1 : 0;
  }
  if (shiftKey) {
    return currentIndex === 0 ? total - 1 : currentIndex - 1;
  }
  return currentIndex === total - 1 ? 0 : currentIndex + 1;
}
