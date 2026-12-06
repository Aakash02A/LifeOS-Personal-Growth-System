import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from '../dashboard/DashboardPage';
import { DisciplinePage } from '../modules/discipline/DisciplinePage';
import { HealthPage } from '../modules/health/HealthPage';
import { LearnPage } from '../modules/learn/LearnPage';
import { MindPage } from '../modules/mind/MindPage';
import { MoneyPage } from '../modules/money/MoneyPage';
import { Layout } from './Layout';
import { ReportsPage } from './ReportsPage';
import { SettingsPage } from './SettingsPage';

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/health" element={<HealthPage />} />
          <Route path="/mind" element={<MindPage />} />
          <Route path="/learn" element={<LearnPage />} />
          <Route path="/money" element={<MoneyPage />} />
          <Route path="/discipline" element={<DisciplinePage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
