import { CURRENT_SCHEMA_VERSION } from '../../storage/keys';

export interface ChangelogEntry {
  version: string;
  releaseDate: string;
  added?: string[];
  improved?: string[];
  fixed?: string[];
  changed?: string[];
}

export const APP_INFO = {
  name: 'LifeOS',
  tagline: 'Grow with purpose',
  description:
    'Offline-first personal life management workspace for tracking physical health, mental wellbeing, learning, finance, discipline, and tasks privately on your device.',
  version: '1.3.0',
  releaseDate: '2026-12-21',
  schemaVersion: CURRENT_SCHEMA_VERSION,
  platform: 'Progressive Web App (React, TypeScript, Vite)',
  storageModel: 'Local Browser Storage + Optional Local JSON File Sync',
  credits: [
    'Built with React, TypeScript, Tailwind CSS, Vite, Lucide Icons, and Recharts.',
    'Offline caching and automatic update lifecycle powered by Workbox and vite-plugin-pwa.',
  ],
} as const;

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: APP_INFO.version,
    releaseDate: APP_INFO.releaseDate,
    added: [
      'New official LifeOS brand identity featuring the five-pillar symbol, Manrope wordmark, tagline, and 5-segment pillar strip.',
      'New Forest (#0B3D2E), Emerald (#0E9F6E), Mint (#9BE8C6), and Charcoal (#14201B) design system across light and dark modes.',
      'About & Help Center inside Settings with module guides, workflows, FAQs, troubleshooting, and release history.',
      'Safe PWA automatic update mechanism with active-interaction detection, update banner, and reload-loop protection.',
    ],
    improved: [
      'Unified Task Tracker (Overview, Tasks, Kanban, Trash, Settings), Dashboard pillar rings, Quick Actions, and charts under the new brand palette.',
      'Fixed mobile header with safe-area insets and moved the live Online/Offline status indicator beside the theme toggle.',
      'Added smooth slide/fade bottom-sheet animation and Android back-button dismissal to the mobile More menu.',
      'Added route-level lazy loading and removed unused dependencies, duplicate assets, and dead code to shrink the bundle and precache.',
    ],
    fixed: [
      'Removed leftover indigo/blue styling across modals, routines, sleep logs, and study course badges.',
      'Synced bun.lock with package.json for frozen-lockfile CI installs.',
      'Updated favicons, apple-touch-icon, and PWA manifest icons to the new brand assets.',
    ],
  },
  {
    version: '1.0.0',
    releaseDate: '2026-12-21',
    added: [
      'Five core life pillars: Physical Health, Mental Health, Knowledge & Learning, Finance, and Discipline.',
      'Independent Task Tracker with subtasks, categories, tags, priorities, Trash restore, and recurring tasks (daily, weekly, monthly, custom).',
      'Personal Docs library with Markdown editor, categories, and local image attachments.',
      'Cross-pillar Reports & Analytics with printable summary views and habit heatmaps.',
      'Offline-first local storage with JSON export/import and optional local JSON file sync in supported browsers.',
      'Installable PWA support with offline caching.',
    ],
  },
];
