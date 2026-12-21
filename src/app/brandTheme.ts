import type { PillarId } from '../dashboard/services/scores';
import type { ThemeMode } from '../types/common';

export const PILLAR_COLORS: Record<PillarId, { light: string; dark: string }> = {
  health: { light: '#0B3D2E', dark: '#1B7F5A' },
  mind: { light: '#0F5C44', dark: '#12A474' },
  learn: { light: '#0A7A55', dark: '#34D399' },
  money: { light: '#0E9F6E', dark: '#7FEBBB' },
  discipline: { light: '#2DB583', dark: '#D1FAE5' },
};

export function getPillarColor(pillarId: PillarId, theme: ThemeMode): string {
  const entry = PILLAR_COLORS[pillarId];
  return theme === 'dark' ? entry.dark : entry.light;
}

export function getChartPalette(theme: ThemeMode) {
  const isDark = theme === 'dark';
  return {
    gridColor: isDark ? '#22332B' : '#D9E2DD',
    axisColor: isDark ? '#93A69D' : '#5B6B64',
    lineColor: isDark ? '#34D399' : '#0E9F6E',
    tooltipBg: isDark ? '#111C17' : '#FFFFFF',
    tooltipBorder: isDark ? '#22332B' : '#D9E2DD',
    tooltipText: isDark ? '#E8F3EE' : '#14201B',
  };
}
