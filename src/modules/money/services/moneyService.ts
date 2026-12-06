import { STORAGE_KEYS, storageClient } from '../../../storage';
import type { LocalDateString } from '../../../types/common';
import { getIsoTimestamp } from '../../../utils/date';
import { generateId } from '../../../utils/id';
import {
  budgetsArraySchema,
  savingsGoalsArraySchema,
  transactionsArraySchema,
} from '../schemas';
import type {
  Budget,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '../types';

export interface UpsertTransactionInput {
  id?: string;
  type: TransactionType;
  amountCents: number;
  category: string;
  date: LocalDateString;
  note: string;
}

export interface UpsertBudgetInput {
  month: string;
  category: string;
  limitCents: number;
}

export interface UpsertSavingsGoalInput {
  id?: string;
  title: string;
  targetCents: number;
  currentCents: number;
  deadline: LocalDateString;
}

export interface AddSavingsContributionInput {
  goalId: string;
  amountCents: number;
  date: LocalDateString;
  note: string;
}

function sortTransactions(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function sortSavingsGoals(list: SavingsGoal[]): SavingsGoal[] {
  return [...list].sort((a, b) => a.deadline.localeCompare(b.deadline));
}

export const moneyService = {
  // --- Transactions ---
  getTransactions(): Transaction[] {
    return sortTransactions(
      storageClient.get(STORAGE_KEYS.TRANSACTIONS, transactionsArraySchema, []),
    );
  },

  upsertTransaction(input: UpsertTransactionInput): Transaction[] {
    const now = getIsoTimestamp();
    const amountCents = Math.max(1, Math.round(input.amountCents));
    const category = input.category.trim();
    const note = input.note.trim();

    return sortTransactions(
      storageClient.update(
        STORAGE_KEYS.TRANSACTIONS,
        transactionsArraySchema,
        [],
        (prev) => {
          if (input.id && prev.some((t) => t.id === input.id)) {
            return prev.map((tx) =>
              tx.id === input.id
                ? {
                    ...tx,
                    type: input.type,
                    amountCents,
                    category,
                    date: input.date,
                    note,
                    updatedAt: now,
                  }
                : tx,
            );
          }

          const created: Transaction = {
            id: generateId(),
            type: input.type,
            amountCents,
            category,
            date: input.date,
            note,
            createdAt: now,
            updatedAt: now,
          };
          return [created, ...prev];
        },
      ),
    );
  },

  deleteTransaction(id: string): Transaction[] {
    return sortTransactions(
      storageClient.update(
        STORAGE_KEYS.TRANSACTIONS,
        transactionsArraySchema,
        [],
        (prev) => prev.filter((t) => t.id !== id),
      ),
    );
  },

  // --- Monthly Category Budgets ---
  getBudgets(): Budget[] {
    return storageClient.get(STORAGE_KEYS.BUDGETS, budgetsArraySchema, []);
  },

  upsertBudget(input: UpsertBudgetInput): Budget[] {
    const now = getIsoTimestamp();
    const limitCents = Math.max(1, Math.round(input.limitCents));
    const category = input.category.trim();

    return storageClient.update(
      STORAGE_KEYS.BUDGETS,
      budgetsArraySchema,
      [],
      (prev) => {
        const existingIndex = prev.findIndex(
          (b) =>
            b.month === input.month &&
            b.category.toLowerCase() === category.toLowerCase(),
        );
        if (existingIndex >= 0) {
          return prev.map((budget, idx) =>
            idx === existingIndex
              ? {
                  ...budget,
                  category,
                  limitCents,
                  updatedAt: now,
                }
              : budget,
          );
        }

        const created: Budget = {
          id: generateId(),
          month: input.month,
          category,
          limitCents,
          createdAt: now,
          updatedAt: now,
        };
        return [...prev, created];
      },
    );
  },

  deleteBudget(id: string): Budget[] {
    return storageClient.update(
      STORAGE_KEYS.BUDGETS,
      budgetsArraySchema,
      [],
      (prev) => prev.filter((b) => b.id !== id),
    );
  },

  // --- Savings Goals ---
  getSavingsGoals(): SavingsGoal[] {
    return sortSavingsGoals(
      storageClient.get(STORAGE_KEYS.SAVINGS_GOALS, savingsGoalsArraySchema, []),
    );
  },

  upsertSavingsGoal(input: UpsertSavingsGoalInput): SavingsGoal[] {
    const now = getIsoTimestamp();
    const targetCents = Math.max(1, Math.round(input.targetCents));
    const currentCents = Math.max(0, Math.round(input.currentCents));

    return sortSavingsGoals(
      storageClient.update(
        STORAGE_KEYS.SAVINGS_GOALS,
        savingsGoalsArraySchema,
        [],
        (prev) => {
          if (input.id && prev.some((g) => g.id === input.id)) {
            return prev.map((goal) =>
              goal.id === input.id
                ? {
                    ...goal,
                    title: input.title.trim(),
                    targetCents,
                    currentCents,
                    deadline: input.deadline,
                    updatedAt: now,
                  }
                : goal,
            );
          }

          const created: SavingsGoal = {
            id: generateId(),
            title: input.title.trim(),
            targetCents,
            currentCents,
            deadline: input.deadline,
            contributions: [],
            createdAt: now,
            updatedAt: now,
          };
          return [created, ...prev];
        },
      ),
    );
  },

  addSavingsContribution(input: AddSavingsContributionInput): SavingsGoal[] {
    const now = getIsoTimestamp();
    const amountCents = Math.max(1, Math.round(input.amountCents));

    return sortSavingsGoals(
      storageClient.update(
        STORAGE_KEYS.SAVINGS_GOALS,
        savingsGoalsArraySchema,
        [],
        (prev) =>
          prev.map((goal) => {
            if (goal.id !== input.goalId) return goal;
            const contribution = {
              id: generateId(),
              amountCents,
              date: input.date,
              note: input.note.trim(),
              createdAt: now,
            };
            return {
              ...goal,
              currentCents: goal.currentCents + amountCents,
              contributions: [contribution, ...goal.contributions],
              updatedAt: now,
            };
          }),
      ),
    );
  },

  deleteSavingsContribution(goalId: string, contributionId: string): SavingsGoal[] {
    const now = getIsoTimestamp();
    return sortSavingsGoals(
      storageClient.update(
        STORAGE_KEYS.SAVINGS_GOALS,
        savingsGoalsArraySchema,
        [],
        (prev) =>
          prev.map((goal) => {
            if (goal.id !== goalId) return goal;
            const removed = goal.contributions.find((c) => c.id === contributionId);
            if (!removed) return goal;
            return {
              ...goal,
              currentCents: Math.max(0, goal.currentCents - removed.amountCents),
              contributions: goal.contributions.filter((c) => c.id !== contributionId),
              updatedAt: now,
            };
          }),
      ),
    );
  },

  deleteSavingsGoal(id: string): SavingsGoal[] {
    return sortSavingsGoals(
      storageClient.update(
        STORAGE_KEYS.SAVINGS_GOALS,
        savingsGoalsArraySchema,
        [],
        (prev) => prev.filter((g) => g.id !== id),
      ),
    );
  },
};
