import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, type RouteObject } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import { CardSkeleton } from '@/components/ui/Skeleton';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Subscribers from '@/pages/Subscribers';
import SubscriberDetailBase from '@/pages/Subscribers/Detail';

const Products = lazy(() => import('@/pages/Products'));
const Balances = lazy(() => import('@/pages/Balances'));
const Sessions = lazy(() => import('@/pages/Sessions'));
const Transactions = lazy(() => import('@/pages/Transactions'));
const CDRs = lazy(() => import('@/pages/CDRs'));
const Tariffs = lazy(() => import('@/pages/Tariffs'));
const ChargingRules = lazy(() => import('@/pages/ChargingRules'));
const Rating = lazy(() => import('@/pages/Rating'));
const FailedRequests = lazy(() => import('@/pages/FailedRequests'));
const DiameterMonitor = lazy(() => import('@/pages/DiameterMonitor'));
const OCSMonitoring = lazy(() => import('@/pages/OCSMonitoring'));
const Reports = lazy(() => import('@/pages/Reports'));
const Clients = lazy(() => import('@/pages/Clients'));
const Users = lazy(() => import('@/pages/Users'));
const Roles = lazy(() => import('@/pages/Roles'));
const AuditLogs = lazy(() => import('@/pages/AuditLogs'));
const Settings = lazy(() => import('@/pages/Settings'));

function Lazy({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="p-6 space-y-4"><CardSkeleton lines={3} /></div>}>
      {children}
    </Suspense>
  );
}

const routes: RouteObject[] = [
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard /> },

      { path: 'catalog', element: <Navigate to="/catalog/offerings" replace /> },
      { path: 'catalog/offerings', element: <Lazy><Products /></Lazy> },
      { path: 'catalog/tariff', element: <Navigate to="/catalog/tariff/rate" replace /> },
      { path: 'catalog/tariff/rate', element: <Lazy><Tariffs /></Lazy> },
      { path: 'catalog/tariff/period', element: <Lazy><Tariffs /></Lazy> },
      { path: 'catalog/tariff/roaming', element: <Lazy><Tariffs /></Lazy> },
      { path: 'catalog/policy', element: <Lazy><ChargingRules /></Lazy> },

      { path: 'subscribers', element: <Navigate to="/subscribers/services" replace /> },
      { path: 'subscribers/services', element: <Subscribers /> },
      { path: 'subscribers/products', element: <Subscribers /> },
      { path: 'subscribers/balance-buckets', element: <Lazy><Balances /></Lazy> },
      { path: 'subscribers/:id', element: <Lazy><SubscriberDetailBase /></Lazy> },

      { path: 'clients', element: <Lazy><Clients /></Lazy> },
      { path: 'users', element: <Lazy><Users /></Lazy> },

      { path: 'logs', element: <Navigate to="/logs/access" replace /> },
      { path: 'logs/access', element: <Lazy><AuditLogs /></Lazy> },
      { path: 'logs/accounting', element: <Lazy><AuditLogs /></Lazy> },
      { path: 'logs/balance', element: <Lazy><AuditLogs /></Lazy> },
      { path: 'logs/ipdr', element: <Navigate to="/logs/ipdr/wlan" replace /> },
      { path: 'logs/ipdr/wlan', element: <Lazy><CDRs /></Lazy> },
      { path: 'logs/ipdr/voip', element: <Lazy><CDRs /></Lazy> },
      { path: 'logs/http', element: <Lazy><AuditLogs /></Lazy> },

      { path: 'sessions', element: <Lazy><Sessions /></Lazy> },
      { path: 'transactions', element: <Lazy><Transactions /></Lazy> },
      { path: 'cdrs', element: <Lazy><CDRs /></Lazy> },
      { path: 'balances', element: <Lazy><Balances /></Lazy> },
      { path: 'rating', element: <Lazy><Rating /></Lazy> },
      { path: 'failed-requests', element: <Lazy><FailedRequests /></Lazy> },
      { path: 'diameter-monitor', element: <Lazy><DiameterMonitor /></Lazy> },
      { path: 'ocs-monitoring', element: <Lazy><OCSMonitoring /></Lazy> },
      { path: 'reports', element: <Lazy><Reports /></Lazy> },
      { path: 'roles', element: <Lazy><Roles /></Lazy> },
      { path: 'settings', element: <Lazy><Settings /></Lazy> },

      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
];

export default routes;
