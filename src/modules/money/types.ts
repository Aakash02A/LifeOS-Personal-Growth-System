import type { BaseRecord, LocalDateString } from '../../types/common';

export type TransactionType = 'income' | 'expense';

export interface Transaction extends BaseRecord {
  type: TransactionType;
  amountCents: number;
  category: string;
  date: LocalDateString;
  note: string;
}

export interface Budget extends BaseRecord {
  month: string; // YYYY-MM
  category: string;
  limitCents: number;
}

export interface SavingsContribution {
  id: string;
  amountCents: number;
  date: LocalDateString;
  note: string;
  createdAt: string;
}

export interface SavingsGoal extends BaseRecord {
  title: string;
  targetCents: number;
  currentCents: number;
  deadline: LocalDateString;
  contributions: SavingsContribution[];
}

export interface BudgetStatusSummary {
  budget: Budget;
  spentCents: number;
  remainingCents: number;
  percent: number;
  level: 'ok' | 'warning' | 'exceeded';
}

export interface CategorySpendSummary {
  category: string;
  amountCents: number;
  sharePercent: number;
}

export interface MonthlyFinanceReport {
  month: string;
  previousMonth: string;
  incomeCents: number;
  expenseCents: number;
  netCents: number;
  savingsRatePercent: number;
  prevIncomeCents: number;
  prevExpenseCents: number;
  incomeDeltaCents: number;
  expenseDeltaCents: number;
  spendingByCategory: CategorySpendSummary[];
}

export interface MoneyScoreBreakdown {
  score: number;
  expensesLoggedToday: boolean;
  withinBudgetPace: boolean;
  hasBudgetsForMonth: boolean;
  spentToDateCents: number;
  paceLimitCents: number;
  metCount: number;
}
