import { Link } from 'react-router-dom';
import { getPillarColor } from '../../app/brandTheme';
import type { ThemeMode } from '../../types/common';
import type { PillarScore } from '../services/scores';

interface PillarRingsProps {
  pillars: PillarScore[];
  overallScore: number;
  theme: ThemeMode;
}

const RING_RADIUS = 32;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function PillarRings({ pillars, overallScore, theme }: PillarRingsProps) {
  return (
    <section
      aria-label="Five-pillar progress"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Five-Pillar Progress
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          Overall today:{' '}
          <strong className="font-mono text-slate-900 dark:text-slate-100">
            {overallScore}/100
          </strong>
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {pillars.map((pillar) => {
          const offset =
            RING_CIRCUMFERENCE - (pillar.score / 100) * RING_CIRCUMFERENCE;
          const pillarColor = getPillarColor(pillar.id, theme);

          return (
            <Link
              key={pillar.id}
              to={pillar.route}
              className="group flex flex-col items-center text-center rounded-lg p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="relative h-20 w-20 flex items-center justify-center">
                <svg
                  className="h-20 w-20 -rotate-90"
                  viewBox="0 0 80 80"
                  aria-hidden="true"
                >
                  <circle
                    cx="40"
                    cy="40"
                    r={RING_RADIUS}
                    fill="none"
                    strokeWidth="6"
                    stroke="var(--brand-border)"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r={RING_RADIUS}
                    fill="none"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={offset}
                    stroke={pillarColor}
                    className="transition-all duration-300"
                  />
                </svg>
                <span
                  className={`absolute font-mono text-base font-semibold tabular-nums ${
                    pillar.isConfigured
                      ? 'text-slate-900 dark:text-slate-100'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {pillar.score}
                </span>
              </div>

              <span className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {pillar.shortLabel}
              </span>
              <span
                className={`mt-0.5 text-xs tabular-nums ${
                  pillar.isConfigured
                    ? 'text-slate-500 dark:text-slate-400'
                    : 'text-blue-600 dark:text-blue-400 font-medium'
                }`}
              >
                {pillar.hint}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
