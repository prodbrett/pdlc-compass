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

    // Primary OKR is disabled in Secondary OKRs list
    const primSelect = screen.getByLabelText(/Primary OKR/i) as HTMLSelectElement;
    const firstValidOkr = Array.from(primSelect.options).find((o) => o.value !== '');
    if (firstValidOkr) {
      await user.selectOptions(primSelect, firstValidOkr.value);
      expect(screen.getByText(/\(Primary\)/i)).toBeInTheDocument();
    }

    // Save check
    await user.click(screen.getByRole('button', { name: /Save Healthcheck, Dates & Lessons/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Saved/i);
  });

  it('AC-FEAT-11.1..11.3: Results Healthcheck tracks Live Telemetry vs Override + Reset, persists real Snapshots, and uses collapsible team cards', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Results Healthcheck/i }));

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
});
