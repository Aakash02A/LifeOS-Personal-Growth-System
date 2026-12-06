import { format, getDaysInMonth, parseISO, subMonths } from 'date-fns';
import type { LocalDateString } from '../../../types/common';
import { centsToMajorInputString, type CurrencyCode } from '../../../utils/format';
import type {
  Budget,
  BudgetStatusSummary,
  CategorySpendSummary,
  MoneyScoreBreakdown,
  MonthlyFinanceReport,
  Transaction,
} from '../types';

export interface MoneyScoreInputs {
  transactions: Transaction[];
  budgets: Budget[];
}

/**
 * Computes the Financial Management score (0-100) for a given local date from:
 * 1) expenses logged on that date (50 pts)
 * 2) month-to-date spending within monthly budget pace (50 pts)
 */
export function computeFinancialScore(
  date: LocalDateString,
  inputs: MoneyScoreInputs,
): MoneyScoreBreakdown {
  const expensesLoggedToday = inputs.transactions.some(
    (t) => t.date === date && t.type === 'expense',
  );

  const month = date.slice(0, 7);
  const monthBudgets = inputs.budgets.filter((b) => b.month === month);
  const hasBudgetsForMonth = monthBudgets.length > 0;

  if (!hasBudgetsForMonth) {
    const metCount = Number(expensesLoggedToday);
    return {
      score: metCount * 50,
      expensesLoggedToday,
      withinBudgetPace: false,
      hasBudgetsForMonth: false,
      spentToDateCents: 0,
      paceLimitCents: 0,
      metCount,
    };
  }

  const totalLimitCents = monthBudgets.reduce((sum, b) => sum + b.limitCents, 0);
  const budgetedCategories = new Set(
    monthBudgets.map((b) => b.category.trim().toLowerCase()),
  );

  const dateObj = parseISO(date);
  const dayOfMonth = dateObj.getDate();
  const daysInMonth = getDaysInMonth(dateObj);
  const paceLimitCents = Math.round(totalLimitCents * (dayOfMonth / daysInMonth));

  const spentToDateCents = inputs.transactions
    .filter(
      (t) =>
        t.type === 'expense' &&
        t.date.startsWith(`${month}-`) &&
        t.date <= date &&
        budgetedCategories.has(t.category.trim().toLowerCase()),
    )
    .reduce((sum, t) => sum + t.amountCents, 0);

  const withinBudgetPace = spentToDateCents <= paceLimitCents;
  const metCount = Number(expensesLoggedToday) + Number(withinBudgetPace);

  return {
    score: metCount * 50,
    expensesLoggedToday,
    withinBudgetPace,
    hasBudgetsForMonth: true,
    spentToDateCents,
    paceLimitCents,
    metCount,
  };
}

export function computeBudgetStatuses(
  month: string,
  budgets: Budget[],
  transactions: Transaction[],
): BudgetStatusSummary[] {
  const monthExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date.startsWith(`${month}-`),
  );

  const spentByCategory = new Map<string, number>();
  for (const tx of monthExpenses) {
    const key = tx.category.trim().toLowerCase();
    spentByCategory.set(key, (spentByCategory.get(key) ?? 0) + tx.amountCents);
  }

  return budgets
    .filter((b) => b.month === month)
    .map((budget) => {
      const key = budget.category.trim().toLowerCase();
      const spentCents = spentByCategory.get(key) ?? 0;
      const remainingCents = budget.limitCents - spentCents;
      const percent = Math.round((spentCents / Math.max(1, budget.limitCents)) * 100);
      const level: BudgetStatusSummary['level'] =
        percent >= 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'ok';

      return {
        budget,
        spentCents,
        remainingCents,
        percent,
        level,
      };
    })
    .sort((a, b) => b.percent - a.percent);
}

export function computeMonthlyFinanceReport(
  month: string,
  transactions: Transaction[],
): MonthlyFinanceReport {
  const previousMonth = format(subMonths(parseISO(`${month}-01`), 1), 'yyyy-MM');

  let incomeCents = 0;
  let expenseCents = 0;
  let prevIncomeCents = 0;
  let prevExpenseCents = 0;
  const categoryTotals = new Map<string, number>();

  for (const tx of transactions) {
    const txMonth = tx.date.slice(0, 7);
    if (txMonth === month) {
      if (tx.type === 'income') {
        incomeCents += tx.amountCents;
      } else {
        expenseCents += tx.amountCents;
        categoryTotals.set(
          tx.category,
          (categoryTotals.get(tx.category) ?? 0) + tx.amountCents,
        );
      }
    } else if (txMonth === previousMonth) {
      if (tx.type === 'income') {
        prevIncomeCents += tx.amountCents;
      } else {
        prevExpenseCents += tx.amountCents;
      }
    }
  }

  const netCents = incomeCents - expenseCents;
  const savingsRatePercent =
    incomeCents > 0 ? Math.round(((incomeCents - expenseCents) / incomeCents) * 100) : 0;

  const spendingByCategory: CategorySpendSummary[] = Array.from(categoryTotals.entries())
    .map(([category, amountCents]) => ({
      category,
      amountCents,
      sharePercent:
        expenseCents > 0 ? Math.round((amountCents / expenseCents) * 100) : 0,
    }))
    .sort((a, b) => b.amountCents - a.amountCents);

  return {
    month,
    previousMonth,
    incomeCents,
    expenseCents,
    netCents,
    savingsRatePercent,
    prevIncomeCents,
    prevExpenseCents,
    incomeDeltaCents: incomeCents - prevIncomeCents,
    expenseDeltaCents: expenseCents - prevExpenseCents,
    spendingByCategory,
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function transactionsToCsv(
  transactions: Transaction[],
  currency: CurrencyCode,
): string {
  const header = 'date,type,category,amount,amount_minor_units,currency,note';
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) =>
      [
        escapeCsvCell(tx.date),
        escapeCsvCell(tx.type),
        escapeCsvCell(tx.category),
        escapeCsvCell(centsToMajorInputString(tx.amountCents)),
        String(tx.amountCents),
        escapeCsvCell(currency),
        escapeCsvCell(tx.note),
      ].join(','),
    );
  return [header, ...rows].join('\n');
}

interface FilteredTransactionSummary {
  filtered: Transaction[];
  incomeCents: number;
  expenseCents: number;
  netCents: number;
}

export function filterAndSummarizeTransactions(
  transactions: Transaction[],
  filterMonth: string,
  filterCategory: string,
): FilteredTransactionSummary {
  const normalizedCategory = filterCategory.toLowerCase();
  const filtered: Transaction[] = [];
  let incomeCents = 0;
  let expenseCents = 0;

  for (const tx of transactions) {
    if (filterMonth !== 'all' && !tx.date.startsWith(`${filterMonth}-`)) {
      continue;
    }
    if (
      filterCategory !== 'all' &&
      tx.category.toLowerCase() !== normalizedCategory
    ) {
      continue;
    }
    filtered.push(tx);
    if (tx.type === 'income') {
      incomeCents += tx.amountCents;
    } else {
      expenseCents += tx.amountCents;
    }
  }

  return {
    filtered,
    incomeCents,
    expenseCents,
    netCents: incomeCents - expenseCents,
  };
}
