import { createBrowserRouter, Link, Navigate, useLocation } from 'react-router';
import { HomePage } from './pages/HomePage';
import { WorkflowPage } from './pages/WorkflowPage';
import { ContactPage } from './pages/ContactPage';
import { AppLayout } from './layouts/AppLayout';
import { AppDashboard } from './pages/app/AppDashboard';
import { VocabPage } from './pages/app/VocabPage';
import { KnowledgePage } from './pages/app/KnowledgePage';
import { SimulationPage } from './pages/app/SimulationPage';
import { RecordsPage } from './pages/app/RecordsPage';
import { ReportsPage } from './pages/app/ReportsPage';
import { Login } from './learning/Account';
import { RecordDetail } from './learning/Records';
import './learning/learning.css';

function PracticeRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/app/practice${search}`} replace />;
}

export const router = createBrowserRouter([
  { path: '/', Component: HomePage },
  { path: '/login', Component: Login },
  { path: '/workflow', Component: WorkflowPage },
  { path: '/contact', Component: ContactPage },
  {
    path: '/app',
    Component: AppLayout,
    children: [
      { index: true, Component: AppDashboard },
      { path: 'vocabulary', Component: VocabPage },
      { path: 'knowledge', Component: KnowledgePage },
      { path: 'practice', Component: SimulationPage },
      { path: 'simulation', Component: PracticeRedirect },
      { path: 'records', Component: RecordsPage },
      { path: 'records/:sessionId', Component: RecordDetail },
      { path: 'reports', Component: ReportsPage },
    ],
  },
  {
    path: '*',
    element: <main className="ml-root ml-classic ml-not-found"><h1>找不到页面</h1><Link className="ml-button" to="/">返回首页</Link></main>,
  },
]);
