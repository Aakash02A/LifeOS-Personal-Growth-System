import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from '../dashboard/DashboardPage';
import { DisciplinePage } from '../modules/discipline/DisciplinePage';
import { CategoryView } from '../modules/docs/components/CategoryView';
import { DocEditor } from '../modules/docs/components/DocEditor';
import { DocViewer } from '../modules/docs/components/DocViewer';
import { DocsHome } from '../modules/docs/components/DocsHome';
import { HealthPage } from '../modules/health/HealthPage';
import { LearnPage } from '../modules/learn/LearnPage';
import { MindPage } from '../modules/mind/MindPage';
import { MoneyPage } from '../modules/money/MoneyPage';
import { TaskTrackerPage } from '../modules/tasks/TaskTrackerPage';
import { Layout } from './Layout';
import { ReportsPage } from './ReportsPage';
import { SettingsPage } from './SettingsPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}
