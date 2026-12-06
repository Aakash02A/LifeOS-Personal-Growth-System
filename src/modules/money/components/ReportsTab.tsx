import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ThemeMode } from '../../../types/common';
import { getLocalDateString } from '../../../utils/date';
import { formatCurrencyCents, type CurrencyCode } from '../../../utils/format';
import {
  computeMonthlyFinanceReport,
  transactionsToCsv,
} from '../services/moneyScore';
import type { Transaction } from '../types';

interface ReportsTabProps {
  transactions: Transaction[];
  defaultCurrency: CurrencyCode;
  theme: ThemeMode;
}

function formatSignedDelta(deltaCents: number, currency: CurrencyCode): string {
  if (deltaCents === 0) return `0.00 (${currency})`;
  const prefix = deltaCents > 0 ? '+' : '-';
  return `${prefix}${formatCurrencyCents(Math.abs(deltaCents), currency)}`;
}

export function ReportsTab({
  transactions,
  defaultCurrency,
  theme,
}: ReportsTabProps) {
  const currentMonth = getLocalDateString().slice(0, 7);
  const [month, setMonth] = useState(currentMonth);

  const report = useMemo(
    () => computeMonthlyFinanceReport(month, transactions),
    [month, transactions],
  );

  const monthTransactions = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(`${month}-`)),
    [transactions, month],
  );

  const comparisonChartData = useMemo(
    () => [
      {
        period: report.previousMonth,
        income: Number((report.prevIncomeCents / 100).toFixed(2)),
        expenses: Number((report.prevExpenseCents / 100).toFixed(2)),
        incomeCents: report.prevIncomeCents,
        expenseCents: report.prevExpenseCents,
      },
      {
        period: report.month,
        income: Number((report.incomeCents / 100).toFixed(2)),
        expenses: Number((report.expenseCents / 100).toFixed(2)),
        incomeCents: report.incomeCents,
        expenseCents: report.expenseCents,
      },
    ],
    [report],
  );

  const categoryChartData = useMemo(
    () =>
      report.spendingByCategory.map((item) => ({
        category: item.category,
        amount: Number((item.amountCents / 100).toFixed(2)),
        amountCents: item.amountCents,
        sharePercent: item.sharePercent,
      })),
    [report.spendingByCategory],
  );

  const handleExportCsv = () => {
    const csv = transactionsToCsv(monthTransactions, defaultCurrency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lifeos-transactions-${month}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipBg = isDark ? '#0F172A' : '#FFFFFF';
  const tooltipBorder = isDark ? '#334155' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';

  return (
    <div className="space-y-6">
      {/* Month Selector & CSV Export */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="report-month"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Report Month
          </label>
          <input
            id="report-month"
            type="month"
            value={month}
            onChange={(e) => {
              if (e.target.value) setMonth(e.target.value);
            }}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 font-mono text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            vs {report.previousMonth}
          </span>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={monthTransactions.length === 0}
          className="min-h-[38px] inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV ({monthTransactions.length})
        </button>
      </div>

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Income
          </span>
          <p className="font-mono text-xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrencyCents(report.incomeCents, defaultCurrency)}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {formatSignedDelta(report.incomeDeltaCents, defaultCurrency)} vs{' '}
            {report.previousMonth}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Expenses
          </span>
          <p className="font-mono text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrencyCents(report.expenseCents, defaultCurrency)}
          </p>
          <p className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
            {formatSignedDelta(report.expenseDeltaCents, defaultCurrency)} vs{' '}
            {report.previousMonth}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Net Balance
          </span>
          <p
            className={`font-mono text-xl font-semibold tabular-nums ${
              report.netCents < 0
                ? 'text-red-600 dark:text-red-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {formatCurrencyCents(report.netCents, defaultCurrency)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Income minus expenses
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-1">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Savings Rate
          </span>
          <p className="font-mono text-xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
            {report.savingsRatePercent}%
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {report.incomeCents > 0
              ? 'Share of income saved'
              : 'Log income to calculate'}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Income vs Expenses Comparison */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Income vs Expenses
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Comparison between {report.previousMonth} and {report.month}
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={comparisonChartData}
                margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
              >
                <CartesianGrid stroke={gridColor} strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="period"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={{ stroke: gridColor }}
                  tickLine={false}
                />
                <YAxis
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
                  formatter={(value, name) => [
                    formatCurrencyCents(Math.round(Number(value ?? 0) * 100), defaultCurrency),
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: '0.75rem' }} />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill={isDark ? '#34D399' : '#059669'}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="expenses"
                  name="Expenses"
                  fill={isDark ? '#60A5FA' : '#2563EB'}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Spending by Category */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spending by Category ({month})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Expense breakdown across categories
            </p>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="h-60 flex items-center justify-center text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No expenses recorded in {month}.
              </p>
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChartData}
                  margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
                >
                  <CartesianGrid
                    stroke={gridColor}
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="category"
                    tick={{ fill: axisColor, fontSize: 12 }}
                    axisLine={{ stroke: gridColor }}
                    tickLine={false}
                  />
                  <YAxis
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
                    formatter={(value) => [
                      formatCurrencyCents(Math.round(Number(value ?? 0) * 100), defaultCurrency),
                      'Spent',
                    ]}
                  />
                  <Bar
                    dataKey="amount"
                    fill={isDark ? '#60A5FA' : '#2563EB'}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown Table */}
      {report.spendingByCategory.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Category Share ({month})
            </h3>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {report.spendingByCategory.map((item) => (
              <div
                key={item.category}
                className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
              >
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {item.category}
                </span>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                  <span className="text-slate-500 dark:text-slate-400">
                    {item.sharePercent}%
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrencyCents(item.amountCents, defaultCurrency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
