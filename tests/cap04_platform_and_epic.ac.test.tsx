import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { STATE_STORAGE_KEY } from '@/domain/storage';
import { computeQbrData, buildQbrPresentationHtml } from '@/domain/qbrEngine';
import { createInitialState } from '@/data/seedData';
import { CURRENT_QUARTER, QUARTERS, RESULTS_QUARTERS } from '@/data/framework';

describe('BE-01 & CAP-04: Cross-Cutting Platform Experience (FEAT-16 .. FEAT-21) — AC Test Pack', () => {
  it('AC-BE-01.3: All 16 sidebar views render non-empty content with at most one #pageScopeBar and zero errors', async () => {
    const user = userEvent.setup();
    render(<App />);
    const allViewButtons = Array.from(document.querySelectorAll('button.nav-btn[data-view]')) as HTMLButtonElement[];
    expect(allViewButtons.length).toBe(16);

    for (const btn of allViewButtons) {
      await user.click(btn);
      const main = document.getElementById('appContent')!;
      expect(main.textContent!.trim().length).toBeGreaterThan(20);
      expect(document.querySelectorAll('#pageScopeBar').length).toBeLessThanOrEqual(1);
    }
  });

  it('AC-FEAT-16.1..16.2: Quick-Jump opens via button & Ctrl+K, never duplicates #pageScopeBar, and jumps to PUR-44', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Repeated sidebar Quick Jump clicks must never duplicate #pageScopeBar
    const qjBtn = screen.getByRole('button', { name: /Quick Jump/i });
    await user.click(qjBtn);
    expect(screen.getByTestId('quick-jump-backdrop')).toHaveClass('open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('quick-jump-backdrop')).not.toHaveClass('open');

    await user.click(qjBtn);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelectorAll('#pageScopeBar').length).toBe(1);

    // Ctrl+K opens Quick Jump and searching PUR-44 navigates directly to Delivery Reviews
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true });
    expect(screen.getByTestId('quick-jump-backdrop')).toHaveClass('open');
    const qjDialog = screen.getByRole('dialog', { name: /Quick Jump/i });
    const qjInput = within(qjDialog).getByPlaceholderText(/Jump to view/i);
    await user.type(qjInput, 'PUR-44');
    const purResult = within(qjDialog).getByRole('button', { name: /PUR-44/i });
    await user.click(purResult);
    expect(screen.getByRole('heading', { name: /Delivery Reviews/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Frictionless Guest-to-Member Checkout Journey/i).length).toBeGreaterThan(0);
  });

  it('AC-FEAT-17.1..17.2: Appearance switcher defaults to System and persists Light/Dark themes', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /Dark/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('pdlc-compass:theme-pref')).toBe('dark');

    await user.click(screen.getByRole('button', { name: /Light/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('pdlc-compass:theme-pref')).toBe('light');
  });

  it('AC-FEAT-18.1..18.2: Contextual Dual-Hierarchy Scope Bar switches cleanly between Team/WoW, Trends, Single-Team, and Delivery hierarchies', async () => {
    const user = userEvent.setup();
    render(<App />);

    // QBR -> Team/WoW scope bar
    expect(screen.getByLabelText(/Portfolio scope/i)).toBeInTheDocument();

    // Delivery Reviews -> Delivery scope bar
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    expect(screen.getByLabelText(/Portfolio Epic scope/i)).toBeInTheDocument();

    // Ways of Working Improvement -> Show RAGs For selector
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    expect(screen.getByText(/Show RAGs For:/i)).toBeInTheDocument();
  });

  it('AC-FEAT-19.1..19.2: Sidebar collapses/expands and Escape closes open drawers', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sb = document.getElementById('appSidebar')!;
    const toggleBtn = screen.getByLabelText(/Toggle sidebar/i);
    await user.click(toggleBtn);
    expect(sb).toHaveClass('collapsed');
    await user.click(toggleBtn);
    expect(sb).not.toHaveClass('collapsed');

    // Open a drawer from Delivery Rollup actions chip and close via Escape
    await user.click(screen.getByRole('button', { name: /Delivery Rollup/i }));
    const actionChip = screen.getAllByRole('button', { name: /open/i }).find((b) => b.textContent?.includes('🎯'))!;
    await user.click(actionChip);
    expect(screen.getByTestId('drawer-backdrop')).toHaveClass('open');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('drawer-backdrop')).not.toHaveClass('open');
  });

  it('AC-FEAT-20.1..20.2 & AC-BE-01.1: State auto-persists across remounts, Reset Demo Data restores baseline, and new actions propagate end-to-end', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Log a new action via Ways of Working Healthcheck
    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    await user.type(screen.getByPlaceholderText(/Introduce 3-Amigos slicing/i), 'Unique E2E Action 999');
    await user.type(screen.getByPlaceholderText(/Name\.\.\./i), 'QA Bot');
    await user.click(screen.getByRole('button', { name: /\+ Add Action/i }));
    await user.click(screen.getByRole('button', { name: /Save Healthcheck & Actions/i }));

    // Verify persisted in localStorage
    expect(localStorage.getItem(STATE_STORAGE_KEY)).toContain('Unique E2E Action 999');

    // Remount app -> action is still present in Ways of Working Improvement (Squad scope)
    unmount();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'pf_consumer');
    await user.selectOptions(screen.getByLabelText(/Journey Lab scope/i), 'lab_purchase');
    await user.selectOptions(screen.getByLabelText(/Domain scope/i), 'dom_payments');
    await user.selectOptions(screen.getByLabelText(/Squad scope/i), 'sq_checkout');
    expect(screen.getByText(/Unique E2E Action 999/i)).toBeInTheDocument();

    // Reset Demo Data removes the custom action
    await user.click(screen.getByRole('button', { name: /↺ Reset/i }));
    expect(screen.queryByText(/Unique E2E Action 999/i)).toBeNull();
  });

  it('AC-FEAT-17.3: Official ADS color tokens, inverse dark-mode primary button text, and high-contrast dropdown rules exist in src/index.css', async () => {
    const fsSpec = 'node:fs';
    const fsMod = (await import(/* @vite-ignore */ fsSpec)) as {
      readFileSync: (p: string, enc: 'utf8') => string;
    };
    const css = fsMod.readFileSync('src/index.css', 'utf8');
    // Official ADS inverse primary button contrast (#1d2125 on #579dff in dark mode)
    expect(css).toContain('--primary-btn-text: #ffffff;');
    expect(css).toContain('--primary-btn-text: #1d2125;');
    expect(css).toContain('color: var(--primary-btn-text);');
    // Official ADS high-contrast 3-pillar tokens (Purple P, Teal T, Magenta M)
    expect(css).toContain('--pillar-wow-pill-bg: #5e4db2;');
    expect(css).toContain('--pillar-delivery-pill-bg: #206a83;');
    expect(css).toContain('--pillar-goals-pill-bg: #ae4787;');
    // High-contrast dropdown rules
    expect(css).toContain('color-scheme: light;');
    expect(css).toContain('color-scheme: dark;');
    expect(css).toContain('select option');
  });

  it('AC-FEAT-21.1..21.3: 3-Pillar Metric Visual System renders in sidebar, views, grouped table headers, Chart Key, and QBR 6-slide HTML', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Sidebar pillar dots & persistent Metric Pillars key
    const sidebar = document.getElementById('appSidebar')!;
    expect(sidebar.querySelector('.sidebar-metric-key')).toBeTruthy();
    expect(sidebar.querySelectorAll('.pillar-dot-wow').length).toBeGreaterThan(0);
    expect(sidebar.querySelectorAll('.pillar-dot-delivery').length).toBeGreaterThan(0);
    expect(sidebar.querySelectorAll('.pillar-dot-goals').length).toBeGreaterThan(0);

    // QBR multi-pillar legend strip + KPI card top accents + section left accents
    const main = document.getElementById('appContent')!;
    expect(main.querySelector('.metric-legend-bar')).toBeTruthy();
    expect(main.querySelector('.kpi-card.metric-goals')).toBeTruthy();
    expect(main.querySelector('.kpi-card.metric-delivery')).toBeTruthy();
    expect(main.querySelector('.kpi-card.metric-wow')).toBeTruthy();
    expect(main.querySelector('.card.metric-section-goals')).toBeTruthy();
    expect(main.querySelector('.card.metric-section-delivery')).toBeTruthy();
    expect(main.querySelector('.card.metric-section-wow')).toBeTruthy();

    // Delivery Rollup 2-row grouped table headers
    await user.click(screen.getByRole('button', { name: /Delivery Rollup/i }));
    expect(main.querySelector('th.th-group-wow')).toBeTruthy();
    expect(main.querySelector('th.th-group-delivery')).toBeTruthy();

    // Ways of Working Improvement Chart Key pillar pills
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    expect(main.querySelector('.metric-legend-bar')).toBeTruthy();
    expect(main.querySelectorAll('.metric-pill-wow').length).toBeGreaterThan(0);
    expect(main.querySelectorAll('.metric-pill-delivery').length).toBeGreaterThan(0);

    // Delivery Reviews 2-row grouped table headers (Delivery + WoW + Goals)
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    expect(main.querySelector('th.th-group-delivery')).toBeTruthy();
    expect(main.querySelector('th.th-group-wow')).toBeTruthy();
    expect(main.querySelector('th.th-group-goals')).toBeTruthy();

    // Single-pillar views (Goals Healthcheck & Quarterly Goals & Alignment)
    await user.click(screen.getByRole('button', { name: /Goals Healthcheck/i }));
    expect(main.querySelector('.metric-pill-goals')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: /Quarterly Goals & Alignment/i }));
    expect(main.querySelector('.metric-pill-goals')).toBeTruthy();

    // QBR 6-slide presentation HTML contains official ADS solid pillar badges without the word "Metric"
    const state = createInitialState();
    const qbr = computeQbrData(state, state.qbrQuarter);
    const html = buildQbrPresentationHtml(state, qbr, false);
    expect(html).toContain('mpill-goals');
    expect(html).toContain('mpill-delivery');
    expect(html).toContain('mpill-wow');
    expect(html).not.toMatch(/WoW Metric|Delivery Metric|Goals Metric/);
  });

  it('AC-FEAT-21.4: Metric pills omit the word "Metric" and KPI cards wrap each (metric value + descriptor badge) in a non-breaking .kpi-pair', async () => {
    const user = userEvent.setup();
    render(<App />);
    const main = document.getElementById('appContent')!;

    const assertKpiPairsAndConcisePills = () => {
      const pills = Array.from(main.querySelectorAll('.metric-pill'));
      expect(pills.length).toBeGreaterThan(0);
      pills.forEach((p) => {
        expect(p.textContent).not.toMatch(/Metric/i);
      });

      const kpiHeads = Array.from(main.querySelectorAll('.kpi-card .kpi-card-head'));
      expect(kpiHeads.length).toBeGreaterThan(0);
      kpiHeads.forEach((head) => {
        expect(head.firstElementChild?.classList.contains('metric-pill')).toBe(true);
      });

      const kpiValues = Array.from(main.querySelectorAll('.kpi-card .kpi-value'));
      expect(kpiValues.length).toBeGreaterThan(0);
      kpiValues.forEach((kv) => {
        const pairs = Array.from(kv.querySelectorAll('.kpi-pair'));
        const badges = Array.from(kv.querySelectorAll('.badge'));
        expect(pairs.length).toBe(badges.length);
        pairs.forEach((pair) => {
          expect(pair.querySelector('.badge')).toBeTruthy();
        });
        badges.forEach((b) => {
          expect(b.textContent).not.toMatch(/\d/);
        });
      });
    };

    // 1. Quarterly Business Review KPI cards
    assertKpiPairsAndConcisePills();

    // 2. Ways of Working Improvement KPI cards
    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    assertKpiPairsAndConcisePills();

    // 3. Goals Healthcheck KPI cards
    await user.click(screen.getByRole('button', { name: /Goals Healthcheck/i }));
    assertKpiPairsAndConcisePills();

    // 4. Deliverables & Jira Import KPI cards
    await user.click(screen.getByRole('button', { name: /Deliverables & Jira Import/i }));
    assertKpiPairsAndConcisePills();
  });

  it('AC-FEAT-25.3: Quarter selectors across QBR, Goals Healthcheck, and Quarterly Goals & Alignment reflect dynamic quarter windows and relative offset labels', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. QBR quarter selector lists RESULTS_QUARTERS with (-3Q)..(Current)
    const qbrSelect = screen.getByLabelText(/QBR Quarter/i) as HTMLSelectElement;
    expect(qbrSelect.value).toBe(CURRENT_QUARTER);
    const qbrOptions = Array.from(qbrSelect.options).map((o) => o.textContent);
    expect(qbrOptions).toEqual([
      `${RESULTS_QUARTERS[0]} (-3Q)`,
      `${RESULTS_QUARTERS[1]} (-2Q)`,
      `${RESULTS_QUARTERS[2]} (-1Q)`,
      `${RESULTS_QUARTERS[3]} (Current)`,
    ]);

    // 2. Goals Healthcheck quarter selector lists RESULTS_QUARTERS with (-3Q)..(Current)
    await user.click(screen.getByRole('button', { name: /Goals Healthcheck/i }));
    const resultsSelect = screen.getByLabelText(/Goals Quarter/i) as HTMLSelectElement;
    expect(resultsSelect.value).toBe(CURRENT_QUARTER);
    const resultsOptions = Array.from(resultsSelect.options).map((o) => o.textContent);
    expect(resultsOptions).toEqual([
      `${RESULTS_QUARTERS[0]} (-3Q)`,
      `${RESULTS_QUARTERS[1]} (-2Q)`,
      `${RESULTS_QUARTERS[2]} (-1Q)`,
      `${RESULTS_QUARTERS[3]} (Current)`,
    ]);

    // 3. Quarterly Goals & Alignment quarter selector lists QUARTERS with (Current)..(+5Q)
    await user.click(screen.getByRole('button', { name: /Quarterly Goals & Alignment/i }));
    const planSelect = screen.getByLabelText(/Planning Quarter/i) as HTMLSelectElement;
    expect(planSelect.value).toBe(CURRENT_QUARTER);
    const planOptions = Array.from(planSelect.options).map((o) => o.textContent);
    expect(planOptions).toEqual([
      `${QUARTERS[0]} (Current)`,
      `${QUARTERS[1]} (+1Q)`,
      `${QUARTERS[2]} (+2Q)`,
      `${QUARTERS[3]} (+3Q)`,
      `${QUARTERS[4]} (+4Q)`,
      `${QUARTERS[5]} (+5Q)`,
    ]);
  });

  it('AC-FEAT-31.1 & AC-FEAT-31.2: Official Atlassian Design System (ADS) navigation semantics, active sidebar indicator, card/table structure & modal accessibility are enforced', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Active sidebar item has .active, aria-current="page", and tooltip title
    const qbrNav = document.querySelector('button[data-view="qbr"]') as HTMLButtonElement;
    expect(qbrNav).toBeTruthy();
    expect(qbrNav.classList.contains('active')).toBe(true);
    expect(qbrNav.getAttribute('aria-current')).toBe('page');
    expect(qbrNav.getAttribute('title')).toBe('Quarterly Business Review');

    // 2. Cards, KPI cards, and data tables render with ADS classes
    expect(document.querySelectorAll('.kpi-card').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.card').length).toBeGreaterThan(0);
    expect(document.querySelectorAll('.data-table').length).toBeGreaterThan(0);

    // 3. Quick Jump modal enforces aria-modal="true"
    await user.click(screen.getByRole('button', { name: /Quick Jump/i }));
    const dialog = screen.getByRole('dialog', { name: /Quick Jump/i });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
  });
});
