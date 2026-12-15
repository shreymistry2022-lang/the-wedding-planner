import React, { useEffect, useState } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { AppShell } from '@/components/layout/AppShell';
import { OnboardingView } from '@/modules/onboarding/OnboardingView';
import { DashboardPage } from '@/modules/dashboard/DashboardPage';
import { WeddingDetailsPage } from '@/modules/wedding-details/WeddingDetailsPage';
import { BudgetPage } from '@/modules/budget/BudgetPage';
import { GuestsPage } from '@/modules/guests/GuestsPage';
import { TasksPage } from '@/modules/tasks/TasksPage';
import { VendorsPage } from '@/modules/vendors/VendorsPage';
import { PaymentsPage } from '@/modules/payments/PaymentsPage';
import { EventsPage } from '@/modules/events/EventsPage';
import { SeatingPage } from '@/modules/seating/SeatingPage';
import { ShoppingPage } from '@/modules/shopping/ShoppingPage';
import { InspirationPage } from '@/modules/inspiration/InspirationPage';
import { ContactsPage } from '@/modules/contacts/ContactsPage';
import { DocumentsPage } from '@/modules/documents/DocumentsPage';
import { ReportsPage } from '@/modules/reports/ReportsPage';
import { SettingsPage } from '@/modules/settings/SettingsPage';
import { DemoUpgradeModal } from '@/components/common/DemoUpgradeModal';
import { IS_DEMO_SITE } from '@/config/appMode';

export function App() {
  const initialized = useAppStore((s) => s.initialized);
  const initializeApp = useAppStore((s) => s.initializeApp);
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const storageAvailable = useAppStore((s) => s.storageAvailable);
  const storageError = useAppStore((s) => s.storageError);

  const [creatingNew, setCreatingNew] = useState(false);

  useEffect(() => {
    initializeApp();
  }, [initializeApp]);

  if (!initialized) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center">
        <div className="text-center space-y-2">
          <p className="font-serif text-2xl font-semibold text-espresso">THE WEDDING PLANNER</p>
          <p className="text-xs text-warm-grey">Opening local wedding database...</p>
        </div>
      </div>
    );
  }

  if (!storageAvailable) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
        <div className="max-w-md bg-cream border border-red-200 rounded-2xl p-6 space-y-3 text-center">
          <h1 className="font-serif text-xl font-semibold text-espresso">
            Local Storage Unavailable
          </h1>
          <p className="text-sm text-warm-grey">
            {storageError ||
              'IndexedDB is blocked or unavailable in this browser mode (such as Private/Incognito mode or restricted file:// settings).'}
          </p>
          <p className="text-xs text-warm-grey">
            Please open the application in a standard browser window or use the bundled local
            launcher for full offline database support.
          </p>
        </div>
      </div>
    );
  }

  if (!activeWorkspaceId || (creatingNew && !IS_DEMO_SITE)) {
    return (
      <OnboardingView
        onComplete={() => setCreatingNew(false)}
        canCancel={Boolean(activeWorkspaceId)}
        onCancel={() => setCreatingNew(false)}
      />
    );
  }

  return (
    <HashRouter>
      <AppShell onNewWedding={() => setCreatingNew(true)}>
        <DemoUpgradeModal />
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/details" element={<WeddingDetailsPage />} />
          <Route path="/budget" element={<BudgetPage />} />
          <Route path="/guests" element={<GuestsPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/payments" element={<PaymentsPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/seating" element={<SeatingPage />} />
          <Route path="/shopping" element={<ShoppingPage />} />
          <Route path="/inspiration" element={<InspirationPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage onNewWedding={() => setCreatingNew(true)} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </HashRouter>
  );
}

export default App;
