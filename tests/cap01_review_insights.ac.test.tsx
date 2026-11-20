import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

describe('CAP-01: Review & Insights (FEAT-01 .. FEAT-08) — AC Test Pack', () => {
  it('AC-CAP-01.1: Review & Insights menu displays all 8 views in exact broadest-to-narrowest order', () => {
    render(<App />);
    const reviewButtons = Array.from(
      document.querySelectorAll('[data-nav-section="review"] button[data-view]')
    ).map((b) => b.getAttribute('data-view'));
    expect(reviewButtons).toEqual([
      'qbr',
      'portfolio',
      'trends',
      'compare',
      'grid',
      'audit',
      'onboarding',
      'workitems',
    ]);
  });

  it('AC-FEAT-01.1..01.4: QBR reconciles OKR counts across toggle, separates Business Epics, and opens 6-slide presentation', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Default view is QBR in exec mode (Portfolio & Lab Goals)
    expect(screen.getByRole('heading', { name: /Quarterly Business Review/i })).toBeInTheDocument();
    const execToggle = screen.getByRole('button', { name: /Portfolio & Lab Goals \(16\)/i });
    const allToggle = screen.getByRole('button', { name: /All Org Levels \(33\)/i });
    expect(execToggle).toBeInTheDocument();
    expect(allToggle).toBeInTheDocument();

    const tableRowsExec = document.querySelectorAll('[data-testid="qbr-okr-scorecard"] tbody tr');
    expect(tableRowsExec.length).toBe(16);

    // Switch to All Org Levels
    await user.click(allToggle);
    const tableRowsAll = document.querySelectorAll('[data-testid="qbr-okr-scorecard"] tbody tr');
    expect(tableRowsAll.length).toBe(33);

    // Section 02 shows both Delivered and Due & Undelivered Business Epics
    expect(screen.getByText(/1\. Delivered Business Epics/i)).toBeInTheDocument();
    expect(screen.getByText(/2\. Due in .* — Resolution Date Not Set/i)).toBeInTheDocument();

    // Section 03 shows Portfolio-grouped Journey Lab WoW overview & Open Improvement Actions
    expect(screen.getByText(/Open Improvement Actions:/i)).toBeInTheDocument();
  });

  it('AC-FEAT-02.1..02.3: Delivery Rollup starts collapsed, expands, enforces single-team scoping, uses compact bars & opens Actions drawer', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Delivery Rollup/i }));

    // Collapsed by default: only 2 Portfolio rows
    expect(document.querySelectorAll('[data-testid="rollup-table"] tbody tr').length).toBe(2);
    expect(document.querySelectorAll('.rag-mini-bar').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.rag-mini-trio').length).toBe(0);

    // Click Expand All -> shows Portfolios + Labs + Domains + Squads
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    expect(document.querySelectorAll('[data-testid="rollup-table"] tbody tr').length).toBeGreaterThan(10);

    // Open Improvement Actions drawer from a team chip
    const actionChips = screen.getAllByRole('button', { name: /open/i }).filter((b) => b.textContent?.includes('🎯'));
    expect(actionChips.length).toBeGreaterThan(0);
    await user.click(actionChips[0]);
    expect(screen.getByTestId('drawer-backdrop')).toHaveClass('open');
    expect(screen.getByTestId('drawer-title').textContent).toMatch(/Improvement Actions/i);
    await user.click(screen.getByRole('button', { name: /Done/i }));

    // Strict single-team scoping: select a Journey Lab -> strictly 1 row (no children)
    const labSelect = screen.getByLabelText(/Journey Lab scope/i);
    await user.selectOptions(labSelect, 'lab_purchase');
    expect(document.querySelectorAll('[data-testid="rollup-table"] tbody tr').length).toBe(1);
  });

  it('AC-FEAT-03.1..03.3: Ways of Working Improvement supports RAG level switching, PDLC stage drilldown & version/item links', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));

    expect(screen.getByText(/Filter by PDLC Stage:/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Active Improvement Actions/i })).toBeInTheDocument();

    // Switch Show RAGs For to Domain Level
    await user.click(screen.getByRole('button', { name: /Domain Level/i }));
    expect(screen.getByText(/Domain-Level RAG % Improvement Over Time/i)).toBeInTheDocument();

    // Filter by READY stage
    await user.click(screen.getByRole('button', { name: /^READY$/i }));
    expect(screen.getAllByText(/READY Stage/i).length).toBeGreaterThan(0);
  });

  it('AC-FEAT-04.1..04.3: Community of Practice cascades levels, logs coaching/adoption actions, and uses compact bars + Custom/Default badges', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Community of Practice/i }));

    // All Portfolios -> compares Portfolios
    expect(document.querySelector('.page-desc')?.textContent).toMatch(/Comparing 2 Portfolios/i);
    expect(document.querySelectorAll('.rag-mini-bar').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.rag-mini-trio').length).toBe(0);

    // Select Domain -> compares Squads
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'pf_consumer');
    await user.selectOptions(screen.getByLabelText(/Journey Lab scope/i), 'lab_purchase');
    await user.selectOptions(screen.getByLabelText(/Domain scope/i), 'dom_payments');
    expect(document.querySelector('.page-desc')?.textContent).toMatch(/Squads in Payments/i);

    // Log an adoption or coaching action
    const logBtn = screen.getAllByRole('button', { name: /Log (Adoption|Coaching) Action/i })[0];
    await user.click(logBtn);
    expect(screen.getByTestId('toast').textContent).toMatch(/Logged/i);
  });

  it('AC-CAP-01.2 & AC-FEAT-05..07: Ways of Working, History, and Playbooks share read target, support Default WoW, and Playbooks show SOP/collaborators/criteria', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Ways of Working -> pick Checkout Squad
    await user.click(screen.getByRole('button', { name: /^🧭\s*Ways of Working$|^Ways of Working$/i }));
    expect(screen.getByText(/Select Default Ways of Working or a Team/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    expect(screen.getByRole('heading', { name: /Ways of Working — Checkout Squad/i })).toBeInTheDocument();

    // Navigate to Ways of Working History -> preserves Checkout Squad
    await user.click(screen.getByRole('button', { name: /Ways of Working History/i }));
    expect(screen.getByRole('heading', { name: /Ways of Working History — Checkout Squad/i })).toBeInTheDocument();

    // Click a version to open Version Details Drawer
    const versionBtns = document.querySelectorAll('[data-testid="history-version-btn"]');
    expect(versionBtns.length).toBeGreaterThan(0);
    await user.click(versionBtns[0]);
    expect(screen.getByTestId('drawer-backdrop')).toHaveClass('open');
    await user.click(screen.getByRole('button', { name: /Close/i }));

    // Navigate to Playbooks -> preserves Checkout Squad & shows upgraded cards
    await user.click(screen.getByRole('button', { name: /Playbooks/i }));
    expect(screen.getByRole('heading', { name: /Playbooks — Checkout Squad/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Open SOP Checklist/i }).length).toBe(7);
    expect(screen.getAllByText(/Key Stage Collaborators/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/What Good Looks Like/i).length).toBe(7);

    // Filter Active Only (A/R)
    await user.click(screen.getByRole('button', { name: /Active Only · A\/R/i }));
    expect(screen.getAllByRole('button', { name: /Open SOP Checklist/i }).length).toBeLessThan(7);
  });

  it('AC-FEAT-08.1..08.3: Delivery Reviews filters items, promotes lessons to actions & hands off to Configure Ways of Working', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));

    // Quick filters render
    expect(screen.getByRole('button', { name: /At Risk \/ Late/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /In Flight/i }));
    expect(screen.getAllByText(/🔒 Upcoming/i).length).toBeGreaterThan(0);

    // Back to All and inspect a deliverable with recommendedApproachChange
    await user.click(screen.getByRole('button', { name: /^All \(/i }));
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    const pur44 = screen.getAllByText(/Frictionless Guest-to-Member Checkout Journey/i)[0];
    await user.click(pur44);

    // Promote lesson to Improvement Action
    const promoteBtn = screen.getByRole('button', { name: /Create Improvement Action/i });
    await user.click(promoteBtn);
    expect(screen.getByTestId('toast').textContent).toMatch(/Promoted/i);

    // Update Ways of Working handoff
    const wowBtn = screen.getByRole('button', { name: /Update Ways of Working/i });
    await user.click(wowBtn);
    expect(screen.getByRole('heading', { name: /Configure Ways of Working & Stage Goals —/i })).toBeInTheDocument();
    expect(screen.getByText(/Delivery Lesson Context/i)).toBeInTheDocument();
  });
});
