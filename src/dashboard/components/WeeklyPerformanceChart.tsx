import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ThemeMode } from '../../types/common';
import type { DailyPerformancePoint } from '../services/scores';

interface WeeklyPerformanceChartProps {
  data: DailyPerformancePoint[];
  theme: ThemeMode;
}

export function WeeklyPerformanceChart({
  data,
  theme,
}: WeeklyPerformanceChartProps) {
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const lineColor = isDark ? '#60A5FA' : '#2563EB';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  return (
    <section
      aria-label="Weekly performance"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Weekly Performance
        </h2>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Last 7 days · Overall score
        </span>
      </div>

      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
          >
            <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: axisColor, fontSize: 12 }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tick={{ fill: axisColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: tooltipBg,
                borderColor: tooltipBorder,
                borderRadius: '0.5rem',
                color: tooltipText,
                fontSize: '0.75rem',
              }}
              labelFormatter={(_, payload) => {
                const item = payload?.[0]?.payload as DailyPerformancePoint | undefined;
                return item ? `${item.fullLabel} (${item.date})` : '';
              }}
              formatter={(value) => [`${String(value ?? 0)} / 100`, 'Overall Score']}
            />
            <Line
              type="monotone"
              dataKey="overallScore"
              stroke={lineColor}
              strokeWidth={2.5}
              dot={{ r: 4, fill: lineColor, strokeWidth: 0 }}
              activeDot={{ r: 6, fill: lineColor, strokeWidth: 0 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
