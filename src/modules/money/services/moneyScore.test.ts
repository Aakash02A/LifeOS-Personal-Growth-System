import { describe, expect, it } from 'vitest';
import {
  centsToMajorInputString,
  formatBytes,
  formatCurrencyCents,
  parseMajorInputToCents,
} from '../../../utils/format';
import type { Budget, Transaction } from '../types';
import {
  computeBudgetStatuses,
  computeFinancialScore,
  computeMonthlyFinanceReport,
  filterAndSummarizeTransactions,
  transactionsToCsv,
} from './moneyScore';

const TS = '2026-12-06T09:00:00.000Z';

describe('moneyScore & integer minor-unit utilities', () => {
  it('parses and formats integer minor units without floating point drift', () => {
    expect(parseMajorInputToCents('19.99')).toBe(1999);
    expect(parseMajorInputToCents('42')).toBe(4200);
    expect(parseMajorInputToCents('1,250.5')).toBe(125050);
    expect(parseMajorInputToCents('-5')).toBeNull();
    expect(parseMajorInputToCents('abc')).toBeNull();
    expect(centsToMajorInputString(1999)).toBe('19.99');
    expect(formatCurrencyCents(1999, 'USD')).toContain('19.99');
  });

  it('computes Financial score from expenses logged today and spending within budget pace', () => {
    const budgets: Budget[] = [
      {
        id: 'b1',
        month: '2026-12',
        category: 'Food',
        limitCents: 31000, // $310/mo => $10/day pace (on Dec 6: $60 = 6000 cents)
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    const transactionsOnPace: Transaction[] = [
      {
        id: 't1',
        type: 'expense',
        amountCents: 2500,
        category: 'Food',
        date: '2026-12-06',
        note: 'Groceries',
        createdAt: TS,
        updatedAt: TS,
      },
    ];

    // No budgets & no expenses => 0
    expect(
      computeFinancialScore('2026-12-06', { transactions: [], budgets: [] }).score,
    ).toBe(0);

    // Expense logged today, within Dec 6 pace (2500 <= 6000) => 100
    expect(
      computeFinancialScore('2026-12-06', {
        transactions: transactionsOnPace,
        budgets,
      }),
    ).toEqual({
      score: 100,
      expensesLoggedToday: true,
      withinBudgetPace: true,
      hasBudgetsForMonth: true,
      spentToDateCents: 2500,
      paceLimitCents: 6000,
      metCount: 2,
    });

    // Over pace (8000 > 6000) but logged today => 50
    const overPace: Transaction[] = [
      {
        ...transactionsOnPace[0],
        amountCents: 8000,
      },
    ];
    expect(
      computeFinancialScore('2026-12-06', {
        transactions: overPace,
        budgets,
      }).score,
    ).toBe(50);
  });

  it('computes budget warning at 80% and exceeded at 100%', () => {
    const budgets: Budget[] = [
      { id: 'b1', month: '2026-12', category: 'Food', limitCents: 10000, createdAt: TS, updatedAt: TS },
      { id: 'b2', month: '2026-12', category: 'Transport', limitCents: 10000, createdAt: TS, updatedAt: TS },
      { id: 'b3', month: '2026-12', category: 'Fun', limitCents: 10000, createdAt: TS, updatedAt: TS },
    ];

    const txs: Transaction[] = [
      { id: '1', type: 'expense', amountCents: 5000, category: 'Food', date: '2026-12-02', note: '', createdAt: TS, updatedAt: TS },
      { id: '2', type: 'expense', amountCents: 8000, category: 'Transport', date: '2026-12-03', note: '', createdAt: TS, updatedAt: TS },
      { id: '3', type: 'expense', amountCents: 12000, category: 'Fun', date: '2026-12-04', note: '', createdAt: TS, updatedAt: TS },
    ];

    const statuses = computeBudgetStatuses('2026-12', budgets, txs);
    expect(statuses.find((s) => s.budget.category === 'Food')?.level).toBe('ok');
    expect(statuses.find((s) => s.budget.category === 'Transport')?.level).toBe('warning');
    expect(statuses.find((s) => s.budget.category === 'Fun')?.level).toBe('exceeded');
  });

  it('computes monthly finance report with savings rate, previous month comparison, and CSV export', () => {
    const txs: Transaction[] = [
      { id: '1', type: 'income', amountCents: 500000, category: 'Salary', date: '2026-12-01', note: 'Paycheck', createdAt: TS, updatedAt: TS },
      { id: '2', type: 'expense', amountCents: 100000, category: 'Rent', date: '2026-12-02', note: '', createdAt: TS, updatedAt: TS },
      { id: '3', type: 'expense', amountCents: 50000, category: 'Food', date: '2026-12-05', note: 'Market, fresh', createdAt: TS, updatedAt: TS },
      { id: '4', type: 'income', amountCents: 450000, category: 'Salary', date: '2026-11-01', note: '', createdAt: TS, updatedAt: TS },
      { id: '5', type: 'expense', amountCents: 200000, category: 'Rent', date: '2026-11-02', note: '', createdAt: TS, updatedAt: TS },
    ];

    const report = computeMonthlyFinanceReport('2026-12', txs);
    expect(report.incomeCents).toBe(500000);
    expect(report.expenseCents).toBe(150000);
    expect(report.netCents).toBe(350000);
    expect(report.savingsRatePercent).toBe(70);
    expect(report.prevIncomeCents).toBe(450000);
    expect(report.prevExpenseCents).toBe(200000);
    expect(report.incomeDeltaCents).toBe(50000);
    expect(report.expenseDeltaCents).toBe(-50000);
    expect(report.spendingByCategory[0]).toEqual({
      category: 'Rent',
      amountCents: 100000,
      sharePercent: 67,
    });

    const csv = transactionsToCsv(txs.slice(0, 3), 'USD');
    expect(csv).toContain('date,type,category,amount,amount_minor_units,currency,note');
    expect(csv).toContain('2026-12-05,expense,Food,500.00,50000,USD,"Market, fresh"');

    expect(filterAndSummarizeTransactions(txs, '2026-12', 'all')).toEqual({
      filtered: txs.slice(0, 3),
      incomeCents: 500000,
      expenseCents: 150000,
      netCents: 350000,
    });
    expect(filterAndSummarizeTransactions(txs, 'all', 'food')).toEqual({
      filtered: [txs[2]],
      incomeCents: 0,
      expenseCents: 50000,
      netCents: -50000,
    });
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(1024 * 1024 * 1.5)).toBe('1.50 MB');
  });
});
