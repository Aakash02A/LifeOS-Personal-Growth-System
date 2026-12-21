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
  tagline: 'Personal Growth Tracker',
  description:
    'Offline-first personal life management workspace for tracking physical health, mental wellbeing, learning, finance, discipline, and tasks privately on your device.',
  version: '1.0.0',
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
      'Five core life pillars: Physical Health, Mental Health, Knowledge & Learning, Finance, and Discipline.',
      'Independent Task Tracker with subtasks, categories, tags, priorities, Trash restore, and recurring tasks (daily, weekly, monthly, custom).',
      'Personal Docs library with Markdown editor, categories, and local image attachments.',
      'Cross-pillar Reports & Analytics with printable summary views and habit heatmaps.',
      'About & Help Center inside Settings with module guides, workflows, FAQs, troubleshooting, and release notes.',
      'Offline-first local storage with JSON export/import and optional local JSON file sync in supported browsers.',
      'Installable PWA support with safe automatic updates and live Online/Offline status indicators.',
    ],
  },
];
