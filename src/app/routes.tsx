import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';

const DashboardPage = lazy(() =>
  import('../dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })),
);
const TaskTrackerPage = lazy(() =>
  import('../modules/tasks/TaskTrackerPage').then((m) => ({ default: m.TaskTrackerPage })),
);
const HealthPage = lazy(() =>
  import('../modules/health/HealthPage').then((m) => ({ default: m.HealthPage })),
);
const MindPage = lazy(() =>
  import('../modules/mind/MindPage').then((m) => ({ default: m.MindPage })),
);
const LearnPage = lazy(() =>
  import('../modules/learn/LearnPage').then((m) => ({ default: m.LearnPage })),
);
const MoneyPage = lazy(() =>
  import('../modules/money/MoneyPage').then((m) => ({ default: m.MoneyPage })),
);
const DisciplinePage = lazy(() =>
  import('../modules/discipline/DisciplinePage').then((m) => ({ default: m.DisciplinePage })),
);
const DocsHome = lazy(() =>
  import('../modules/docs/components/DocsHome').then((m) => ({ default: m.DocsHome })),
);
const DocEditor = lazy(() =>
  import('../modules/docs/components/DocEditor').then((m) => ({ default: m.DocEditor })),
);
const CategoryView = lazy(() =>
  import('../modules/docs/components/CategoryView').then((m) => ({ default: m.CategoryView })),
);
const DocViewer = lazy(() =>
  import('../modules/docs/components/DocViewer').then((m) => ({ default: m.DocViewer })),
);
const ReportsPage = lazy(() =>
  import('./ReportsPage').then((m) => ({ default: m.ReportsPage })),
);
const SettingsPage = lazy(() =>
  import('./SettingsPage').then((m) => ({ default: m.SettingsPage })),
);

function RouteFallback() {
  return (
    <div className="py-16 flex flex-col items-center justify-center gap-3 text-sm text-slate-500 dark:text-slate-400">
      <img
        src="/brand/symbol-color-light.svg"
        alt="LifeOS"
        className="h-10 w-10 dark:hidden animate-pulse"
      />
      <img
        src="/brand/symbol-color-dark.svg"
        alt="LifeOS"
        className="h-10 w-10 hidden dark:block animate-pulse"
      />
      <span>Loading…</span>
    </div>
  );
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/tasks" element={<TaskTrackerPage />} />
            <Route path="/health" element={<HealthPage />} />
            <Route path="/mind" element={<MindPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/money" element={<MoneyPage />} />
            <Route path="/discipline" element={<DisciplinePage />} />
            <Route path="/docs" element={<DocsHome />} />
            <Route path="/docs/new" element={<DocEditor />} />
            <Route path="/docs/category/:categoryId" element={<CategoryView />} />
            <Route path="/docs/:docId/edit" element={<DocEditor />} />
            <Route path="/docs/:docId" element={<DocViewer />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
