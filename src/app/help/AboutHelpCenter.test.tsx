import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION } from '../../storage/keys';
import { AboutHelpCenter } from './AboutHelpCenter';
import { APP_INFO, CHANGELOG_ENTRIES } from './appInfo';
import {
  DATA_STORAGE_GUIDE,
  FAQ_ITEMS,
  MODULE_GUIDES,
  TROUBLESHOOTING_ITEMS,
  WORKFLOW_GUIDES,
} from './helpContent';

describe('About & Help Center', () => {
  it('keeps centralized version and changelog entries consistent', () => {
    expect(APP_INFO.name).toBe('LifeOS');
    expect(APP_INFO.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(CHANGELOG_ENTRIES.length).toBeGreaterThan(0);
    expect(CHANGELOG_ENTRIES[0].version).toBe(APP_INFO.version);
    expect(CHANGELOG_ENTRIES[0].releaseDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('documents all five core pillars plus Task Tracker and required help sections', () => {
    const ids = MODULE_GUIDES.map((m) => m.id);
    expect(ids).toEqual(['physical', 'mental', 'knowledge', 'finance', 'discipline', 'tasks']);
    expect(WORKFLOW_GUIDES.length).toBeGreaterThanOrEqual(4);
    expect(FAQ_ITEMS.length).toBeGreaterThanOrEqual(5);
    expect(TROUBLESHOOTING_ITEMS.length).toBeGreaterThanOrEqual(4);
    expect(DATA_STORAGE_GUIDE.backupProcedures.length).toBeGreaterThanOrEqual(2);
  });

  it('renders all 8 navigation sections and Getting Started content cleanly', () => {
    const html = renderToStaticMarkup(createElement(AboutHelpCenter));
    expect(html).toContain('Getting Started');
    expect(html).toContain('User Guide');
    expect(html).toContain('Workflows');
    expect(html).toContain('Data &amp; Storage');
    expect(html).toContain('FAQs');
    expect(html).toContain('Troubleshooting');
    expect(html).toContain('What&#x27;s New');
    expect(html).toContain('About LifeOS');
    expect(html).toContain('What is LifeOS?');
  });
});
