import { addDays, format, parseISO, subDays } from 'date-fns';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Printer,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PillarId } from '../dashboard/services/scores';
import { getLocalDateString } from '../utils/date';
import { formatCurrencyCents } from '../utils/format';
import { handleTabListKeyDown } from '../utils/keyboard';
import { FormulaPanel } from './reports/FormulaPanel';
import { HabitHeatmapGrid } from './reports/HabitHeatmapGrid';
import {
  computeHabitHeatmaps,
  computeMonthlyReport,
  computeWeeklyReport,
  getWeekRange,
  scoreToFiveRating,
} from './reports/reportsService';
import { useReports } from './reports/useReports';

type ReportTab = 'weekly' | 'monthly' | 'habits';

const PILLAR_META: Array<{ id: PillarId; label: string; shortLabel: string }> = [
  { id: 'health', label: 'Physical Health', shortLabel: 'Health' },
  { id: 'mind', label: 'Mental Health', shortLabel: 'Mind' },
  { id: 'learn', label: 'Knowledge & Learning', shortLabel: 'Learn' },
  { id: 'money', label: 'Financial Management', shortLabel: 'Finance' },
  { id: 'discipline', label: 'Discipline & Consistency', shortLabel: 'Discipline' },
];

export function ReportsPage() {
  const { theme, profileName, reportData } = useReports();
  const today = getLocalDateString();
  const currentWeek = getWeekRange(today, reportData.settings.weekStartDay);

  const [activeTab, setActiveTab] = useState<ReportTab>('weekly');
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [selectedWeekStart, setSelectedWeekStart] = useState(currentWeek.weekStart);
  const [selectedMonth, setSelectedMonth] = useState(today.slice(0, 7));

  const weeklyReport = useMemo(
    () => computeWeeklyReport(selectedWeekStart, reportData, today),
    [selectedWeekStart, reportData, today],
  );

  const monthlyReport = useMemo(
    () => computeMonthlyReport(selectedMonth, reportData, today),
    [selectedMonth, reportData, today],
  );

  const habitHeatmaps = useMemo(
    () =>
      computeHabitHeatmaps(
        reportData.habits,
        reportData.habitLogs,
        today,
        reportData.settings.weekStartDay,
        12,
      ),
    [
      reportData.habits,
      reportData.habitLogs,
      today,
      reportData.settings.weekStartDay,
    ],
  );

  const currency = reportData.settings.defaultCurrency;
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const lineColor = isDark ? '#60A5FA' : '#2563EB';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  const shiftWeek = (deltaWeeks: number) => {
    const base = parseISO(selectedWeekStart);
    const next = deltaWeeks > 0 ? addDays(base, 7) : subDays(base, 7);
    setSelectedWeekStart(format(next, 'yyyy-MM-dd'));
  };

  const weeklyPillarChartData = PILLAR_META.map((p) => ({
    name: p.shortLabel,
    score: weeklyReport.pillarAverages[p.id],
  }));

  const monthlyPillarChartData = PILLAR_META.map((p) => ({
    name: p.shortLabel,
    score: monthlyReport.pillarAverages[p.id],
  }));

  const reviewPrefillUrl = `/discipline?tab=reviews&week=${encodeURIComponent(
    weeklyReport.weekStart,
  )}&prefill=1`;

  return (
    <section className="space-y-6">
      {/* Print-only Report Title Header */}
      <div className="hidden print:block border-b border-slate-300 pb-3 mb-4">
        <h1 className="text-2xl font-bold text-slate-900">
          LifeOS Local Edition —{' '}
          {activeTab === 'weekly'
            ? `Weekly Report (${weeklyReport.weekStart} to ${weeklyReport.weekEnd})`
            : activeTab === 'monthly'
              ? `Monthly Report (${monthlyReport.month})`
              : 'Habit Consistency Heat Maps (12 Weeks)'}
        </h1>
        <p className="text-xs text-slate-600 mt-1">
          Profile: {profileName} · Generated on {today}
        </p>
      </div>

      {/* Interactive Screen Header */}
      <header className="print:hidden flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Analytics &amp; Reports
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Cross-pillar daily scores, weekly and monthly summaries, and per-habit consistency heat maps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFormulaOpen((prev) => !prev)}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <HelpCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>How is this calculated?</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-slate-100 px-4 py-2 text-sm font-medium text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </header>

      {/* Formula Panel */}
      <FormulaPanel
        settings={reportData.settings}
        open={formulaOpen}
        onToggle={() => setFormulaOpen((prev) => !prev)}
      />

      {/* Tabs */}
      <div className="print:hidden overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Report views"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {(
            [
              { key: 'weekly', label: 'Weekly Report' },
              { key: 'monthly', label: 'Monthly Report' },
              { key: 'habits', label: 'Habit Heat Maps' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            const reportTabs = [
              { key: 'weekly' },
              { key: 'monthly' },
              { key: 'habits' },
            ] as const;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(e) => handleTabListKeyDown(e, reportTabs, tab.key, setActiveTab)}
                className={`min-h-[40px] px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* WEEKLY REPORT */}
      {activeTab === 'weekly' && (
        <div className="space-y-6">
          {/* Week Controls & Review Prefill Link */}
          <div className="print:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => shiftWeek(-1)}
                aria-label="Previous week"
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100 px-2">
                {weeklyReport.weekStart} – {weeklyReport.weekEnd}
              </span>
              <button
                type="button"
                onClick={() => shiftWeek(1)}
                aria-label="Next week"
                className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              {selectedWeekStart !== currentWeek.weekStart && (
                <button
                  type="button"
                  onClick={() => setSelectedWeekStart(currentWeek.weekStart)}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline ml-1 whitespace-nowrap"
                >
                  This week
                </button>
              )}
            </div>

            <Link
              to={reviewPrefillUrl}
              className="min-h-[38px] inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              <span>Prefill Weekly Review</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Weekly Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Weekly Pillar Average
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                {weeklyReport.overallAverage}/100
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Best:{' '}
                {weeklyReport.bestDay
                  ? `${weeklyReport.bestDay.date} (${weeklyReport.bestDay.overallScore})`
                  : '—'}{' '}
                · Worst:{' '}
                {weeklyReport.worstDay
                  ? `${weeklyReport.worstDay.date} (${weeklyReport.worstDay.overallScore})`
                  : '—'}
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Habit Consistency
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {weeklyReport.habitConsistency.percent}%
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {weeklyReport.habitConsistency.completedCount} /{' '}
                {weeklyReport.habitConsistency.scheduledCount} scheduled check-ins
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Study Hours
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {weeklyReport.studyHours} hrs
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {weeklyReport.studyMinutes} minutes logged
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Weekly Spending
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                {formatCurrencyCents(weeklyReport.spendingTotalCents, currency)}
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Income: {formatCurrencyCents(weeklyReport.incomeTotalCents, currency)}
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Workouts Completed
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                {weeklyReport.workoutCount}
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Meditation: {weeklyReport.meditationMinutes} min
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Tasks &amp; Mood
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                {weeklyReport.tasksDoneCount}/{weeklyReport.tasksTotalCount}
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Avg mood:{' '}
                {weeklyReport.moodAverage !== null
                  ? `${weeklyReport.moodAverage}/5`
                  : 'No logs'}
              </p>
            </div>
          </div>

          {/* Weekly Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                  Daily Overall Score
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Day-by-day 0–100 score across {weeklyReport.weekStart} to {weeklyReport.weekEnd}
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={weeklyReport.days}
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
                      formatter={(val) => [`${String(val ?? 0)}/100`, 'Overall']}
                    />
                    <Line
                      type="monotone"
                      dataKey="overallScore"
                      stroke={lineColor}
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: lineColor }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                  Pillar Averages
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Average 0–100 daily score per pillar for the selected week
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={weeklyPillarChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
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
                      formatter={(val) => [`${String(val ?? 0)}/100`, 'Average']}
                    />
                    <Bar
                      dataKey="score"
                      fill={lineColor}
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Pillar Breakdown Table */}
          <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                Weekly Pillar Summary
              </h3>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {PILLAR_META.map((pillar) => {
                const avg = weeklyReport.pillarAverages[pillar.id];
                const rating = scoreToFiveRating(avg);
                return (
                  <div
                    key={pillar.id}
                    className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 print:text-slate-900">
                      {pillar.label}
                    </span>
                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">
                        Review rating: {rating}/5
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                        {avg}/100
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MONTHLY REPORT */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          {/* Month Selector */}
          <div className="print:hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label
                htmlFor="analytics-month"
                className="text-xs font-medium text-slate-500 dark:text-slate-400"
              >
                Month
              </label>
              <input
                id="analytics-month"
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (e.target.value) setSelectedMonth(e.target.value);
                }}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <span className="text-xs text-slate-500 dark:text-slate-400">
              Includes mood trend, savings progress, and monthly budget results
            </span>
          </div>

          {/* Monthly Core Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Monthly Average
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                {monthlyReport.overallAverage}/100
              </p>
              <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                Best: {monthlyReport.bestDay?.date ?? '—'} (
                {monthlyReport.bestDay?.overallScore ?? 0}) · Worst:{' '}
                {monthlyReport.worstDay?.date ?? '—'} (
                {monthlyReport.worstDay?.overallScore ?? 0})
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Habit Consistency
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                {monthlyReport.habitConsistency.percent}%
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {monthlyReport.habitConsistency.completedCount}/
                {monthlyReport.habitConsistency.scheduledCount} check-ins
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Study &amp; Workouts
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {monthlyReport.studyHours} hrs
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {monthlyReport.workoutCount} workouts · {monthlyReport.studyMinutes} min study
              </p>
            </div>

            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-4 space-y-1">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Spending &amp; Savings Rate
              </span>
              <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100 print:text-slate-900">
                {formatCurrencyCents(monthlyReport.spendingTotalCents, currency)}
              </p>
              <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                Income {formatCurrencyCents(monthlyReport.incomeTotalCents, currency)} ·{' '}
                {monthlyReport.savingsRatePercent}% saved
              </p>
            </div>
          </div>

          {/* Monthly Pillar Averages + Mood Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                  Pillar Averages ({monthlyReport.month})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Average daily score 0–100 across evaluated days in {monthlyReport.month}
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyPillarChartData}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="name"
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
                      formatter={(val) => [`${String(val ?? 0)}/100`, 'Average']}
                    />
                    <Bar
                      dataKey="score"
                      fill={lineColor}
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Mood Trend */}
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                    Mood Trend
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {monthlyReport.moodTrend.entryCount} entries
                    {monthlyReport.moodTrend.deltaVsPrevious !== null &&
                      ` · ${
                        monthlyReport.moodTrend.deltaVsPrevious >= 0 ? '+' : ''
                      }${monthlyReport.moodTrend.deltaVsPrevious} vs ${monthlyReport.previousMonth}`}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {monthlyReport.moodTrend.averageScore !== null
                    ? `Avg ${monthlyReport.moodTrend.averageScore}/5`
                    : 'No mood logs'}
                </span>
              </div>

              {monthlyReport.moodTrend.entryCount === 0 ? (
                <div className="h-56 flex items-center justify-center text-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    No mood entries logged in {monthlyReport.month}.
                  </p>
                </div>
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={monthlyReport.moodTrend.points}
                      margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: axisColor, fontSize: 11 }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[1, 5]}
                        ticks={[1, 2, 3, 4, 5]}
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
                        formatter={(val) => [`${String(val ?? '—')}/5`, 'Mood']}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        connectNulls
                        stroke={isDark ? '#34D399' : '#059669'}
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Savings Progress & Budget Results */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Savings Progress */}
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                    Savings Progress
                  </h2>
                  <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {formatCurrencyCents(
                      monthlyReport.savingsProgress.contributionsThisMonthCents,
                      currency,
                    )}{' '}
                    contributed in {monthlyReport.month} (
                    {monthlyReport.savingsProgress.contributionsCountThisMonth} deposits)
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                  {monthlyReport.savingsProgress.overallPercent}%
                </span>
              </div>

              {monthlyReport.savingsProgress.goals.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                  No savings goals configured yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {monthlyReport.savingsProgress.goals.map((goal) => (
                    <div key={goal.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-800 dark:text-slate-200 print:text-slate-900">
                          {goal.title}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCurrencyCents(goal.currentCents, currency)} /{' '}
                          {formatCurrencyCents(goal.targetCents, currency)} ({goal.percent}%)
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-valuenow={goal.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${goal.title} progress`}
                        className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                      >
                        <div
                          className="h-full bg-emerald-600 dark:bg-emerald-500"
                          style={{ width: `${goal.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Budget Results */}
            <div className="print-avoid-break rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 print:bg-white print:border-slate-300 p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 print:text-slate-900">
                    Budget Results ({monthlyReport.month})
                  </h2>
                  <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {monthlyReport.budgetResults.withinLimitCount} on track ·{' '}
                    {monthlyReport.budgetResults.warningCount} at 80%+ ·{' '}
                    {monthlyReport.budgetResults.exceededCount} over limit
                  </p>
                </div>
                <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                  {formatCurrencyCents(
                    monthlyReport.budgetResults.totalSpentCents,
                    currency,
                  )}{' '}
                  /{' '}
                  {formatCurrencyCents(
                    monthlyReport.budgetResults.totalLimitCents,
                    currency,
                  )}
                </span>
              </div>

              {monthlyReport.budgetResults.statuses.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                  No category budgets set for {monthlyReport.month}.
                </p>
              ) : (
                <div className="space-y-3">
                  {monthlyReport.budgetResults.statuses.map((item) => {
                    const barColor =
                      item.level === 'exceeded'
                        ? 'bg-red-600 dark:bg-red-500'
                        : item.level === 'warning'
                          ? 'bg-amber-500 dark:bg-amber-400'
                          : 'bg-blue-600 dark:bg-blue-500';
                    return (
                      <div key={item.budget.id} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200 print:text-slate-900">
                            {item.budget.category}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                            {formatCurrencyCents(item.spentCents, currency)} /{' '}
                            {formatCurrencyCents(item.budget.limitCents, currency)} (
                            {item.percent}%)
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-valuenow={item.percent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${item.budget.category} monthly budget`}
                          className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                        >
                          <div
                            className={`h-full ${barColor}`}
                            style={{ width: `${Math.min(100, item.percent)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* HABIT HEAT MAPS */}
      {activeTab === 'habits' && <HabitHeatmapGrid entries={habitHeatmaps} />}
    </section>
  );
}
