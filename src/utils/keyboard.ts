import type { KeyboardEvent } from 'react';

/**
 * Enables ArrowLeft / ArrowRight / Home / End keyboard navigation inside ARIA tablists.
 */
export function handleTabListKeyDown<T extends string>(
  event: KeyboardEvent<HTMLButtonElement>,
  tabs: ReadonlyArray<{ key: T }>,
  currentKey: T,
  onSelect: (nextKey: T) => void,
): void {
  const index = tabs.findIndex((t) => t.key === currentKey);
  if (index === -1 || tabs.length === 0) return;

  let nextIndex: number | null = null;
  if (event.key === 'ArrowRight') {
    nextIndex = (index + 1) % tabs.length;
  } else if (event.key === 'ArrowLeft') {
    nextIndex = (index - 1 + tabs.length) % tabs.length;
  } else if (event.key === 'Home') {
    nextIndex = 0;
  } else if (event.key === 'End') {
    nextIndex = tabs.length - 1;
  }

  if (nextIndex === null) return;
  event.preventDefault();
  const nextTab = tabs[nextIndex];
  if (!nextTab) return;
  onSelect(nextTab.key);

  const tablist = event.currentTarget.closest('[role="tablist"]');
  const buttons = tablist?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  buttons?.[nextIndex]?.focus();
}
