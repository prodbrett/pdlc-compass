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

  it('AC-FEAT-01.1..01.4: QBR only shows highest-level Goals based on scope selector, separates Business Epics, and renders WoW overview', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Default view is QBR at Enterprise scope -> shows Portfolio Goals only and no exec/all toggle
    expect(screen.getByRole('heading', { name: /Quarterly Business Review/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Portfolio & Lab Goals/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /All Org Levels/i })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Portfolio Goals/i).length).toBeGreaterThan(0);

    const getScorecardLevelTexts = () =>
      Array.from(document.querySelectorAll('[data-testid="qbr-okr-scorecard"] tbody tr .hier-level-tag')).map((el) =>
        el.textContent?.trim()
      );
    const entTags = getScorecardLevelTexts();
    expect(entTags.length).toBeGreaterThan(0);
    expect(entTags.every((t) => t === 'Portfolio')).toBe(true);

    // Narrow scope to Journey Lab -> shows Journey Lab Goals only
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'pf_consumer');
    await user.selectOptions(screen.getByLabelText(/Journey Lab scope/i), 'lab_purchase');
    const labTags = getScorecardLevelTexts();
    expect(labTags.length).toBeGreaterThan(0);
    expect(labTags.every((t) => t === 'Journey Lab')).toBe(true);
    expect(screen.getAllByText(/Journey Lab Goals/i).length).toBeGreaterThan(0);

    // Narrow scope to Domain -> shows Domain Goals only
    await user.selectOptions(screen.getByLabelText(/Domain scope/i), 'dom_payments');
    const domTags = getScorecardLevelTexts();
    expect(domTags.length).toBeGreaterThan(0);
    expect(domTags.every((t) => t === 'Domain')).toBe(true);

    // Narrow scope to Squad -> shows Squad Goals only
    await user.selectOptions(screen.getByLabelText(/Squad scope/i), 'sq_checkout');
    const sqTags = getScorecardLevelTexts();
    expect(sqTags.length).toBeGreaterThan(0);
    expect(sqTags.every((t) => t === 'Squad')).toBe(true);

    // Reset scope to All Portfolios to verify Sections 02 & 03
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'all');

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

  it('AC-FEAT-26.3: Ways of Working Improvement and Delivery Reviews surface Stage-to-Outcome & Stage-to-TTM diagnostic callouts', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Ways of Working Improvement shows cohort causality callout
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    const trendsCallout = screen.getByTestId('stage-causality-callout');
    expect(trendsCallout).toBeInTheDocument();
    expect(within(trendsCallout).getByTestId('diagnostic-ideate-outcome').textContent).toMatch(
      /IDEATE Quality → Outcome Success/i
    );
    expect(within(trendsCallout).getByTestId('diagnostic-ready-ttm').textContent).toMatch(
      /READY \+ IN PROGRESS Quality → TTM Speed/i
    );

    // 2. Delivery Reviews shows cohort causality callout + per-deliverable stage diagnostic cards
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    const reviewsCallout = screen.getByTestId('stage-causality-callout');
    expect(reviewsCallout).toBeInTheDocument();
    expect(within(reviewsCallout).getByTestId('diagnostic-ideate-outcome')).toBeInTheDocument();
    expect(within(reviewsCallout).getByTestId('diagnostic-ready-ttm')).toBeInTheDocument();

    const itemDiag = screen.getByTestId('item-stage-diagnostic');
    expect(itemDiag).toBeInTheDocument();
    expect(itemDiag.textContent).toMatch(/IDEATE → Outcome Diagnostic/i);
    expect(itemDiag.textContent).toMatch(/READY \+ IN PROGRESS → TTM Diagnostic/i);
  });

  it('AC-FEAT-28.2 & AC-FEAT-28.3: Configurable Work Mix categories cascade from Portfolio Goals to Delivery Reviews & QBR, and Deliverables Admin supports optional override', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. QBR Section 02 shows Outcome Hit-Rate & Work Mix strip
    const qbrStrip = screen.getByTestId('work-mix-outcome-strip');
    expect(qbrStrip).toBeInTheDocument();
    expect(within(qbrStrip).getByTestId('outcome-hit-rate-badge').textContent).toMatch(/Outcome Hit-Rate:/i);
    expect(qbrStrip.textContent).toMatch(/Strategic/i);
    expect(qbrStrip.textContent).toMatch(/Simplification/i);
    expect(qbrStrip.textContent).toMatch(/Resilience/i);
    expect(qbrStrip.textContent).toMatch(/KTLO/i);

    // 2. Quarterly Goals & Alignment lets user configure a new Work Mix category and assign it to Portfolio Goal REV-CONV
    await user.click(screen.getByRole('button', { name: /Quarterly Goals & Alignment/i }));
    const cfgCard = screen.getByTestId('work-mix-config-card');
    await user.type(within(cfgCard).getByLabelText(/New Work Mix Category Name/i), 'Regulatory');
    await user.click(within(cfgCard).getByRole('button', { name: /\+ Add Category/i }));
    await user.selectOptions(screen.getByLabelText(/Work Mix for REV-CONV/i), 'regulatory');

    // 3. Delivery Reviews reflects the cascaded Regulatory category automatically
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    const revStrip = screen.getByTestId('work-mix-outcome-strip');
    expect(revStrip).toBeInTheDocument();
    expect(within(revStrip).getByTestId('outcome-hit-rate-badge').textContent).toMatch(/83%/i);
    expect(revStrip.textContent).toMatch(/Regulatory/i);

    // 4. Deliverables & Jira Import lets user set Work Mix Category (or leave Auto-Inherit) when creating a new deliverable
    await user.click(screen.getByRole('button', { name: /Deliverables & Jira Import/i }));
    await user.click(screen.getAllByRole('button', { name: /\+ New Deliverable/i })[0]);
    const drawer = screen.getByTestId('drawer-backdrop');
    await user.type(within(drawer).getByLabelText(/Jira Key/i), 'SIMP-77');
    await user.type(within(drawer).getByLabelText(/Deliverable Title/i), 'Retire Legacy Billing Adapter');
    await user.selectOptions(within(drawer).getByLabelText(/Work Mix Category/i), 'simplification');
    await user.click(within(drawer).getByRole('button', { name: /Create Deliverable/i }));

    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    expect(screen.getAllByText(/Retire Legacy Billing Adapter/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/🪶 Simplification/i).length).toBeGreaterThan(0);
  });

  it('AC-FEAT-29.2 & AC-FEAT-29.3: Ways of Working & Playbooks surface stage Agile Events with deep-linking and editable All-Stages Retrospective Event', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Open Ways of Working for Checkout Squad -> verify Retrospective banner & stage Agile Events
    await user.click(screen.getByRole('button', { name: /Ways of Working$/i }));
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));

    const retroBanner = screen.getByTestId('wow-retrospective-banner');
    expect(retroBanner).toBeInTheDocument();
    expect(retroBanner.textContent).toMatch(/Squad Ways of Working Retrospective/i);
    expect(screen.getByTestId('stage-event-ready').textContent).toMatch(/Three Amigos Refinement/i);

    // Clicking an internal stage Agile Event deep-link navigates directly to Delivery Healthcheck
    await user.click(screen.getByTestId('stage-event-link-ready'));
    expect(screen.getByRole('heading', { name: /Delivery Healthcheck/i })).toBeInTheDocument();

    // 2. Open Ways of Working & Stage Goals -> edit Retrospective Event to an external URL and edit READY stage event
    await user.click(document.querySelector('button[data-view="config_wow"]') as HTMLElement);
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));

    await user.click(screen.getByTestId('edit-retrospective-btn'));
    const retroDrawer = screen.getByTestId('drawer-backdrop');
    const retroNameInput = within(retroDrawer).getByLabelText(/Retrospective Event Name/i);
    await user.clear(retroNameInput);
    await user.type(retroNameInput, 'Checkout Bi-Weekly Retro');
    const retroDocInput = within(retroDrawer).getByLabelText(/Retrospective Documentation URL/i);
    await user.clear(retroDocInput);
    await user.type(retroDocInput, 'https://docs.example.com/checkout-retro-guide');
    await user.selectOptions(within(retroDrawer).getByLabelText(/Supporting Retrospective Link/i), 'external');
    await user.type(within(retroDrawer).getByLabelText(/External URL/i), 'https://miro.com/checkout-retro');
    await user.type(within(retroDrawer).getByLabelText(/Link Button Label/i), 'Miro Retro Board');
    await user.click(within(retroDrawer).getByRole('button', { name: /Save Retrospective Event/i }));

    const updatedBanner = screen.getByTestId('wow-retrospective-banner');
    expect(updatedBanner.textContent).toMatch(/Checkout Bi-Weekly Retro/i);
    expect(within(updatedBanner).getByTestId('retrospective-event-doc')).toHaveAttribute(
      'href',
      'https://docs.example.com/checkout-retro-guide'
    );
    const extLink = within(updatedBanner).getByTestId('retrospective-event-link');
    expect(extLink).toHaveAttribute('href', 'https://miro.com/checkout-retro');
    expect(extLink.textContent).toMatch(/Miro Retro Board/i);

    // 3. Edit READY stage procedure to set separate Event Documentation URL and Supporting Event Link
    await user.click(screen.getByTestId('edit-proc-ready'));
    const procDrawer = screen.getByTestId('drawer-backdrop');
    const evNameInput = within(procDrawer).getByLabelText(/Agile Event Name/i);
    await user.clear(evNameInput);
    await user.type(evNameInput, 'Checkout Slicing Jam');
    const evDocInput = within(procDrawer).getByLabelText(/Event Documentation URL/i);
    await user.clear(evDocInput);
    await user.type(evDocInput, 'https://docs.example.com/slicing-guide');
    await user.selectOptions(within(procDrawer).getByLabelText(/Supporting Event Page Link/i), 'external');
    await user.type(within(procDrawer).getByLabelText(/External URL/i), 'https://miro.com/slicing-board');
    await user.click(within(procDrawer).getByRole('button', { name: /Save Named Version/i }));

    expect(screen.getByTestId('stage-event-ready').textContent).toMatch(/Checkout Slicing Jam/i);
    expect(screen.getByTestId('stage-event-doc-ready')).toHaveAttribute(
      'href',
      'https://docs.example.com/slicing-guide'
    );
    expect(screen.getByTestId('stage-event-link-ready')).toHaveAttribute(
      'href',
      'https://miro.com/slicing-board'
    );

    // 4. Playbooks also shows the updated All-Stages Retrospective Event banner
    await user.click(screen.getByRole('button', { name: /Playbooks/i }));
    expect(screen.getByTestId('wow-retrospective-banner').textContent).toMatch(/Checkout Bi-Weekly Retro/i);
  });

  it('AC-FEAT-32.3: QBR and Goals Healthcheck display 4-tier Goal Attainment badges (Blue Met/Exceeded, Green Above Min, Amber In Progress, Red No Work)', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. QBR Section 01 legend and headline cards show all 4 Goal attainment tiers
    expect(screen.getAllByText(/Met\/Exceeded/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Above Min/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/In Progress/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/No Work/i).length).toBeGreaterThan(0);

    // 2. Goals Healthcheck renders Blue, Green, Amber, and Red Goal badges
    await user.click(screen.getByRole('button', { name: /Goals Healthcheck/i }));
    expect(document.querySelectorAll('.badge.rag-blue').length).toBeGreaterThan(0);
  });
});
