import React from 'react';
import { AppProvider, useApp } from '@/state/AppContext';
import { Sidebar } from '@/components/layout/Sidebar';
import { ScopeBar } from '@/components/layout/ScopeBar';
import { QuickJumpModal } from '@/components/layout/QuickJumpModal';
import { UserSwitcherModal } from '@/components/layout/UserSwitcherModal';
import { SlideOverDrawer } from '@/components/layout/SlideOverDrawer';
import { QbrView } from '@/views/QbrView';
import { DeliveryRollupView } from '@/views/DeliveryRollupView';
import { TrendsView } from '@/views/TrendsView';
import { CompareView } from '@/views/CompareView';
import { WaysOfWorkingView } from '@/views/WaysOfWorkingView';
import { WaysOfWorkingHistoryView } from '@/views/WaysOfWorkingHistoryView';
import { PlaybooksView } from '@/views/PlaybooksView';
import { DeliveryReviewsView } from '@/views/DeliveryReviewsView';
import { WowHealthcheckView } from '@/views/WowHealthcheckView';
import { DeliveryHealthcheckView } from '@/views/DeliveryHealthcheckView';
import { ResultsHealthcheckView } from '@/views/ResultsHealthcheckView';
import { OrgStructureView } from '@/views/OrgStructureView';
import { RoleBlueprintView } from '@/views/RoleBlueprintView';
import { QuarterlyOkrsView } from '@/views/QuarterlyOkrsView';
import { ConfigWowView } from '@/views/ConfigWowView';
import { DeliverablesAdminView } from '@/views/DeliverablesAdminView';

const ActiveView: React.FC = () => {
  const { state } = useApp();
  switch (state.view) {
    case 'qbr':
      return <QbrView />;
    case 'portfolio':
      return <DeliveryRollupView />;
    case 'trends':
      return <TrendsView />;
    case 'compare':
      return <CompareView />;
    case 'grid':
      return <WaysOfWorkingView />;
    case 'audit':
      return <WaysOfWorkingHistoryView />;
    case 'onboarding':
      return <PlaybooksView />;
    case 'workitems':
      return <DeliveryReviewsView />;
    case 'healthcheck':
      return <WowHealthcheckView />;
    case 'run_review':
      return <DeliveryHealthcheckView />;
    case 'results_healthcheck':
      return <ResultsHealthcheckView />;
    case 'org':
      return <OrgStructureView />;
    case 'som':
      return <RoleBlueprintView />;
    case 'kpis':
      return <QuarterlyOkrsView />;
    case 'config_wow':
      return <ConfigWowView />;
    case 'config_deliverables':
      return <DeliverablesAdminView />;
    default:
      return <QbrView />;
  }
};

const Shell: React.FC = () => {
  const { toast, dismissToast } = useApp();
  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main">
        <main className="content" id="appContent">
          <ScopeBar />
          <ActiveView />
        </main>
      </div>
      <SlideOverDrawer />
      <QuickJumpModal />
      <UserSwitcherModal />
      {toast && (
        <div className="toast" data-testid="toast" role="status" aria-live="polite">
          <span>{toast}</span>
          <button
            type="button"
            className="toast-close"
            aria-label="Dismiss notification"
            onClick={dismissToast}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => (
  <AppProvider>
    <Shell />
  </AppProvider>
);

export default App;
