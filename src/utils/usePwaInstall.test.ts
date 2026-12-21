import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOnlineStatus } from './usePwaInstall';

function StatusProbe() {
  const isOnline = useOnlineStatus();
  return createElement('span', null, isOnline ? 'Online' : 'Offline');
}

describe('useOnlineStatus', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads navigator.onLine for online and offline states', () => {
    vi.stubGlobal('navigator', { onLine: true });
    expect(renderToStaticMarkup(createElement(StatusProbe))).toBe('<span>Online</span>');

    vi.stubGlobal('navigator', { onLine: false });
    expect(renderToStaticMarkup(createElement(StatusProbe))).toBe('<span>Offline</span>');
  });
});
