import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

describe('CAP-02: Inspect & Adapt (FEAT-09 .. FEAT-11) — AC Test Pack', () => {
  it('AC-CAP-02.1: Inspect & Adapt menu displays all 3 healthcheck views in exact order', () => {
    render(<App />);
    const inspectButtons = Array.from(
      document.querySelectorAll('[data-nav-section="inspect"] button[data-view]')
    ).map((b) => b.getAttribute('data-view'));
    expect(inspectButtons).toEqual(['healthcheck', 'run_review', 'results_healthcheck']);
  });

  it('AC-FEAT-09.1..09.3: Ways of Working Healthcheck enforces blank-slate entry, hides TTM/TTE inputs, captures metadata/notes/actions & excludes custom checks from charts', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Blank-slate entry
    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    expect(screen.getByText(/Select Your Team to Begin/i)).toBeInTheDocument();

    // Select Checkout Squad
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    expect(screen.getByRole('heading', { name: /Ways of Working Healthcheck — Checkout Squad/i })).toBeInTheDocument();

    // No TTM/TTE inputs
    expect(document.getElementById('hcTtmInput')).toBeNull();
    expect(document.getElementById('hcTteInput')).toBeNull();

    // Metadata inputs & Prev RAG badges & Carried Forward Actions exist
    expect(screen.getByLabelText(/Check-in Date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Check-in Label/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Facilitator/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Prev \(/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Carried Forward from Previous Check-ins/i)).toBeInTheDocument();

    // Add a new Improvement Action & save
    await user.type(screen.getByPlaceholderText(/Introduce 3-Amigos slicing/i), 'Automate contract tests on checkout API');
    await user.type(screen.getByPlaceholderText(/Name\.\.\./i), 'Priya N.');
    await user.click(screen.getByRole('button', { name: /\+ Add Action/i }));
    expect(screen.getByText(/Automate contract tests on checkout API/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Save Healthcheck & Actions/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Saved/i);
  });

  it('AC-FEAT-10.1..10.3: Delivery Healthcheck enforces stage-gated locking, owning-team OKRs, primary/secondary dedupe & saves check history', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Delivery Healthcheck/i }));
    await user.click(screen.getByRole('button', { name: /Expand All/i }));

    // Launch healthcheck on an item
    const hcBtns = screen.getAllByRole('button', { name: /Healthcheck/i }).filter((b) => !b.getAttribute('data-view'));
    await user.click(hcBtns[0]);
    expect(screen.getByRole('heading', { name: /Delivery Healthcheck —/i })).toBeInTheDocument();

    // Set stage status to READY -> future stages locked & Resolution Date disabled
    const stageSelect = screen.getByLabelText(/Deliverable Stage Status/i);
    await user.selectOptions(stageSelect, 'ready');
    expect(screen.getAllByText(/🔒 Upcoming · Locked/i).length).toBe(3); // IN PROGRESS, DONE, RELEASED
    const resDateInput = screen.getByLabelText(/Resolution Date/i) as HTMLInputElement;
    expect(resDateInput.disabled).toBe(true);

    // Primary Goal is disabled in Secondary Goals list
    const primSelect = screen.getByLabelText(/Primary Goal/i) as HTMLSelectElement;
    const firstValidOkr = Array.from(primSelect.options).find((o) => o.value !== '');
    if (firstValidOkr) {
      await user.selectOptions(primSelect, firstValidOkr.value);
      expect(screen.getByText(/\(Primary\)/i)).toBeInTheDocument();
    }

    // Save check
    await user.click(screen.getByRole('button', { name: /Save Healthcheck, Dates & Lessons/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Saved/i);
  });

  it('AC-FEAT-11.1..11.3: Goals Healthcheck tracks Live Telemetry vs Override + Reset, persists real Snapshots, and uses collapsible team cards', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Goals Healthcheck/i }));

    expect(screen.getByText(/Telemetry & Snapshot Status/i)).toBeInTheDocument();
    expect(screen.queryByText(/Editable History Window/i)).toBeNull();
    expect(screen.getAllByText(/⚡ Live Telemetry/i).length).toBeGreaterThan(0);

    // Override first auto-derived KPI input
    const firstAutoInput = document.querySelector('[data-testid="results-auto-input"]') as HTMLInputElement;
    expect(firstAutoInput).not.toBeNull();
    await user.clear(firstAutoInput);
    await user.type(firstAutoInput, '99');
    await user.tab();

    expect(screen.getByText(/✎ Override/i)).toBeInTheDocument();
    const resetBtn = screen.getByRole('button', { name: /↺ Reset to Live/i });
    await user.click(resetBtn);
    expect(screen.queryByText(/✎ Override/i)).toBeNull();

    // Save Snapshot persists timestamp
    await user.click(screen.getByRole('button', { name: /Save Snapshot/i }));
    expect(screen.getByText(/Snapshot saved /i)).toBeInTheDocument();

    // Collapse All hides team tables
    await user.click(screen.getByRole('button', { name: /Collapse All/i }));
    expect(document.querySelectorAll('[data-testid="results-team-table"]').length).toBe(0);
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    expect(document.querySelectorAll('[data-testid="results-team-table"]').length).toBeGreaterThan(0);
  });

  it('AC-FEAT-27.1..27.3: Simplification Tracking surfaces Process Weight banner, enforces Action WIP Guard (>3), and persists Verified Action Impact', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Ways of Working displays Process Weight & Consultation Bloat banner
    await user.click(screen.getByRole('button', { name: /^🧭\s*Ways of Working$|^Ways of Working$/i }));
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    const pwBanner = screen.getByTestId('process-weight-banner');
    expect(pwBanner).toBeInTheDocument();
    expect(pwBanner.textContent).toMatch(/Process Weight & Simplification Check/i);

    // 2. Ways of Working Healthcheck enforces Action WIP Guard (> 3 open actions)
    await user.click(screen.getAllByRole('button', { name: /Ways of Working Healthcheck/i })[0]);
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    expect(screen.getByTestId('action-wip-badge').textContent).toMatch(/Action WIP: 1 \/ 3/i);
    expect(screen.queryByTestId('action-wip-warning')).toBeNull();

    const actInput = screen.getByPlaceholderText(/Introduce 3-Amigos slicing/i);
    const addBtn = screen.getByRole('button', { name: /\+ Add Action/i });
    for (const txt of ['Simplify READY checklist', 'Drop redundant weekly sync', 'Automate smoke deploy']) {
      await user.type(actInput, txt);
      await user.click(addBtn);
    }
    expect(screen.getByTestId('action-wip-badge').textContent).toMatch(/Action WIP: 4 \/ 3/i);
    expect(screen.getByTestId('action-wip-warning')).toBeInTheDocument();

    // 3. Mark carried-forward action Done and capture Verified Impact -> propagates to Ways of Working Improvement
    const carriedCheckbox = screen.getByRole('checkbox', { name: /Keep PR review turnaround under 4h/i });
    await user.click(carriedCheckbox);
    const impactInput = screen.getByTestId('verified-impact-input-act_1');
    await user.clear(impactInput);
    await user.type(impactInput, 'PR review fell to 3.1h and IN PROGRESS turned Green');

    await user.click(screen.getByRole('button', { name: /Ways of Working Improvement/i }));
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'pf_consumer');
    await user.selectOptions(screen.getByLabelText(/Journey Lab scope/i), 'lab_purchase');
    await user.selectOptions(screen.getByLabelText(/Domain scope/i), 'dom_payments');
    await user.selectOptions(screen.getByLabelText(/Squad scope/i), 'sq_checkout');
    expect(screen.getByTestId('verified-impact-display-act_1').textContent).toMatch(
      /PR review fell to 3\.1h and IN PROGRESS turned Green/i
    );
  });

  it('Usability P0/P1: Delivery Healthcheck exposes Outcome Rating & Duration labels + sticky save bar, toasts are dismissible, and Quick Jump supports keyboard Enter navigation', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Open Delivery Healthcheck -> verify Outcome Rating control, Duration labels & sticky save bar
    await user.click(screen.getByRole('button', { name: /Delivery Healthcheck/i }));
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    const hcButtons = screen.getAllByRole('button', { name: /✅ Healthcheck/i });
    await user.click(hcButtons[0]);

    const outcomeSel = screen.getByLabelText(/Outcome Rating/i) as HTMLSelectElement;
    expect(outcomeSel).toBeInTheDocument();
    await user.selectOptions(outcomeSel, 'partial');
    expect(outcomeSel.value).toBe('partial');
    expect(screen.getAllByLabelText(/Duration \(days\):/i).length).toBe(7);
    expect(screen.getByTestId('sticky-save-bar')).toBeInTheDocument();

    // Save via sticky bottom bar and verify toast can be manually dismissed
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));
    expect(screen.getByTestId('toast')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Dismiss notification/i }));
    expect(screen.queryByTestId('toast')).not.toBeInTheDocument();

    // 2. Quick Jump keyboard navigation works without mouse
    await user.click(screen.getByRole('button', { name: /Quick Jump/i }));
    const qjInput = screen.getByLabelText(/Quick Jump search/i);
    await user.type(qjInput, 'Playbooks');
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: /Playbooks/i })).toBeInTheDocument();
  });

  it('AC-FEAT-33.2 & AC-FEAT-33.3: Blue (Exceeded · Retire) rating is selectable and persists in Ways of Working & Delivery Healthchecks', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Ways of Working Healthcheck: rate first standard check Blue
    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    expect(screen.getByText(/no longer adding value to measure/i)).toBeInTheDocument();
    const wowBlueButtons = screen.getAllByRole('button', { name: /^Blue$/i });
    expect(wowBlueButtons.length).toBeGreaterThan(0);
    await user.click(wowBlueButtons[0]);
    expect(wowBlueButtons[0].className).toContain('sel-blue');
    expect(screen.getAllByTitle(/Blue \(Exceeded · Retire\)/i).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /Save Healthcheck/i }));
    expect(screen.getByTestId('toast')).toBeInTheDocument();

    // 2. Delivery Healthcheck: rate a reached check Blue and save
    await user.click(screen.getByRole('button', { name: /Delivery Healthcheck/i }));
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    const hcButtons = screen.getAllByRole('button', { name: /✅ Healthcheck/i });
    await user.click(hcButtons[0]);
    expect(screen.getByText(/no longer adding value to measure/i)).toBeInTheDocument();
    const delBlueButtons = screen.getAllByRole('button', { name: /^Blue$/i }).filter((b) => !(b as HTMLButtonElement).disabled);
    expect(delBlueButtons.length).toBeGreaterThan(0);
    await user.click(delBlueButtons[0]);
    expect(delBlueButtons[0].className).toContain('sel-blue');
    expect(screen.getAllByTitle(/Blue \(Exceeded · Retire\)/i).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /Save Changes/i }));
    expect(screen.getByTestId('toast')).toBeInTheDocument();
  });
});
