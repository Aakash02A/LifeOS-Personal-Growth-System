import { useState } from 'react';
import { handleTabListKeyDown } from '../../utils/keyboard';
import { BudgetsTab } from './components/BudgetsTab';
import { ReportsTab } from './components/ReportsTab';
import { SavingsTab } from './components/SavingsTab';
import { TransactionsTab } from './components/TransactionsTab';
import { useMoney } from './hooks/useMoney';

type MoneyTab = 'transactions' | 'budgets' | 'savings' | 'reports';

const TABS: Array<{ key: MoneyTab; label: string }> = [
  { key: 'transactions', label: 'Transactions' },
  { key: 'budgets', label: 'Budgets' },
  { key: 'savings', label: 'Savings' },
  { key: 'reports', label: 'Reports' },
];

export function MoneyPage() {
  const [activeTab, setActiveTab] = useState<MoneyTab>('transactions');
  const {
    theme,
    defaultCurrency,
    categories,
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
  } = useMoney();

  return (
    <section className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Financial Management
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Income, expenses, monthly category budgets, savings goals, and monthly reports.
        </p>
      </header>

      <div className="overflow-x-auto pb-1">
        <div
          role="tablist"
          aria-label="Financial Management sections"
          className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => setActiveTab(tab.key)}
                onKeyDown={(e) => handleTabListKeyDown(e, TABS, tab.key, setActiveTab)}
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

      {activeTab === 'transactions' && (
        <TransactionsTab
          transactions={transactions}
          categories={categories}
          defaultCurrency={defaultCurrency}
          onSaveTransaction={upsertTransaction}
          onDeleteTransaction={deleteTransaction}
        />
      )}

      {activeTab === 'budgets' && (
        <BudgetsTab
          budgets={budgets}
          transactions={transactions}
          categories={categories}
          defaultCurrency={defaultCurrency}
          onSaveBudget={upsertBudget}
          onDeleteBudget={deleteBudget}
        />
      )}

      {activeTab === 'savings' && (
        <SavingsTab
          savingsGoals={savingsGoals}
          defaultCurrency={defaultCurrency}
          onSaveGoal={upsertSavingsGoal}
          onAddContribution={addSavingsContribution}
          onDeleteContribution={deleteSavingsContribution}
          onDeleteGoal={deleteSavingsGoal}
        />
      )}

      {activeTab === 'reports' && (
        <ReportsTab
          transactions={transactions}
          defaultCurrency={defaultCurrency}
          theme={theme}
        />
      )}
    </section>
  );
}
