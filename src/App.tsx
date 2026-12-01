/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Lock } from 'lucide-react';
import { ERPProvider, useERP } from './context/ERPContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { Button } from './components/ui/Button';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { DashboardPage } from './pages/DashboardPage';
import { POSPage } from './pages/POSPage';
import { ProductsPage } from './pages/ProductsPage';
import { InventoryPage } from './pages/InventoryPage';
import { PurchasesPage } from './pages/PurchasesPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { StaffPage } from './pages/StaffPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const ERPRouter: React.FC = () => {
  const { state, currentUser, hasPermission, navigate } = useERP();

  if (state.viewMode === 'login' || !state.isAuthenticated) {
    return (
      <>
        <LoginPage />
        <ToastContainer />
      </>
    );
  }

  if (state.viewMode === 'onboarding') {
    return (
      <>
        <OnboardingPage />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    if (!hasPermission(state.activePage)) {
      return (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-lg mx-auto mt-10 shadow-2xs">
          <div className="w-12 h-12 rounded-md bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Access Restricted for {currentUser.role}
          </h2>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            Your active staff role does not include permission to open this module. Ask a Business Owner to adjust role permissions if needed.
          </p>
          <Button
            type="button"
            variant="primary"
            onClick={() => navigate(hasPermission('pos') ? 'pos' : 'overview')}
            className="mt-5"
          >
            Return to Allowed Workspace
          </Button>
        </div>
      );
    }

    switch (state.activePage) {
      case 'overview':
        return <DashboardPage />;
      case 'pos':
        return <POSPage />;
      case 'products':
        return <ProductsPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'purchases':
        return <PurchasesPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'staff':
        return <StaffPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return <AppShell>{renderPage()}</AppShell>;
};

export default function App() {
  return (
    <ERPProvider>
      <ERPRouter />
    </ERPProvider>
  );
}
