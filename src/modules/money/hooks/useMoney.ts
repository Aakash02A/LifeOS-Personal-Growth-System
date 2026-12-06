import { useCallback, useState } from 'react';
import { useSettings } from '../../../app/useSettings';
import {
  moneyService,
  type AddSavingsContributionInput,
  type UpsertBudgetInput,
  type UpsertSavingsGoalInput,
  type UpsertTransactionInput,
} from '../services/moneyService';
import type { Budget, SavingsGoal, Transaction } from '../types';

export function useMoney() {
  const { settings, refreshUsage } = useSettings();

  const [transactions, setTransactions] = useState<Transaction[]>(() =>
    moneyService.getTransactions(),
  );
  const [budgets, setBudgets] = useState<Budget[]>(() => moneyService.getBudgets());
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(() =>
    moneyService.getSavingsGoals(),
  );

  const upsertTransaction = useCallback(
    (input: UpsertTransactionInput) => {
      setTransactions(moneyService.upsertTransaction(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setTransactions(moneyService.deleteTransaction(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertBudget = useCallback(
    (input: UpsertBudgetInput) => {
      setBudgets(moneyService.upsertBudget(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteBudget = useCallback(
    (id: string) => {
      setBudgets(moneyService.deleteBudget(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  const upsertSavingsGoal = useCallback(
    (input: UpsertSavingsGoalInput) => {
      setSavingsGoals(moneyService.upsertSavingsGoal(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const addSavingsContribution = useCallback(
    (input: AddSavingsContributionInput) => {
      setSavingsGoals(moneyService.addSavingsContribution(input));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteSavingsContribution = useCallback(
    (goalId: string, contributionId: string) => {
      setSavingsGoals(moneyService.deleteSavingsContribution(goalId, contributionId));
      refreshUsage();
    },
    [refreshUsage],
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      setSavingsGoals(moneyService.deleteSavingsGoal(id));
      refreshUsage();
    },
    [refreshUsage],
  );

  return {
    theme: settings.theme,
    defaultCurrency: settings.defaultCurrency,
    categories: settings.financeCategories,
    transactions,
    budgets,
    savingsGoals,
    upsertTransaction,
    deleteTransaction,
    upsertBudget,
    deleteBudget,
    upsertSavingsGoal,
    addSavingsContribution,
    deleteSavingsContribution,
    deleteSavingsGoal,
  };
}
