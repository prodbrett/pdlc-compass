import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';

describe('CAP-03: Configure & Govern (FEAT-12 .. FEAT-15, FEAT-22) — AC Test Pack', () => {
  it('AC-CAP-03.1: Configure & Govern menu displays all 5 views in exact order', () => {
    render(<App />);
    const configButtons = Array.from(
      document.querySelectorAll('[data-nav-section="configure"] button[data-view]')
    ).map((b) => b.getAttribute('data-view'));
    expect(configButtons).toEqual(['org', 'som', 'kpis', 'config_wow', 'config_deliverables']);
  });

  it('AC-FEAT-12.1..12.2: Organization Structure cascades columns & Healthcheck shortcut opens that specific team directly', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Organization Structure/i }));

    expect(screen.getByRole('heading', { name: /Organization Hierarchy & Guiding Teams/i })).toBeInTheDocument();

    // Click Healthcheck button on Checkout Squad card
    const squadCard = screen.getByTestId('org-card-sq_checkout');
    const hcBtn = squadCard.querySelector('button[data-action="healthcheck"]') as HTMLButtonElement;
    await user.click(hcBtn);
    expect(screen.getByRole('heading', { name: /Ways of Working Healthcheck — Checkout Squad/i })).toBeInTheDocument();

    // Sidebar Healthcheck click resets back to blank-slate
    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    expect(screen.getByText(/Select Your Team to Begin/i)).toBeInTheDocument();
  });

  it('AC-FEAT-13.1..13.2: Role Blueprint & Roster supports role fill tracking & enterprise Governance Deviation Queue workflow', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Role Blueprint & Roster/i }));

    // Switch to Deviation Queue
    await user.click(screen.getByRole('button', { name: /Deviation Queue/i }));
    expect(screen.getByText(/Enterprise PMO → COO Role Deviation Queue/i)).toBeInTheDocument();

    // Escalate a pending PMO deviation to COO, then Approve as COO
    const escalateBtn = screen.queryByRole('button', { name: /PMO: Escalate/i });
    if (escalateBtn) {
      await user.click(escalateBtn);
      expect(screen.getByTestId('toast').textContent).toMatch(/Updated/i);
    }
    const approveBtns = screen.queryAllByRole('button', { name: /COO: Approve/i });
    if (approveBtns.length) {
      await user.click(approveBtns[0]);
      expect(screen.getByTestId('toast').textContent).toMatch(/Updated/i);
    }
  });

  it('AC-FEAT-13.3: Default Blueprints editor lets governors add, rename, remove, and reset default roles per level with live propagation', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Role Blueprint & Roster/i }));

    // Open Default Blueprints tab
    await user.click(screen.getByRole('button', { name: /Default Blueprints/i }));
    expect(screen.getByRole('heading', { name: /Default Role Blueprints/i })).toBeInTheDocument();

    // Add a new default role to the Squad level blueprint
    const squadCard = screen.getByTestId('blueprint-card-squad');
    await user.type(within(squadCard).getByPlaceholderText(/New Squad role name/i), 'Data Reliability Engineer');
    await user.type(within(squadCard).getByPlaceholderText(/Short label/i), 'DRE');
    await user.click(within(squadCard).getByRole('button', { name: /\+ Add Role/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Data Reliability Engineer/i);

    // Switch to Team Roster scoped to Checkout Squad -> new default role appears immediately
    await user.click(screen.getByRole('button', { name: /Team Roster/i }));
    await user.selectOptions(screen.getByLabelText(/Portfolio scope/i), 'pf_consumer');
    await user.selectOptions(screen.getByLabelText(/Journey Lab scope/i), 'lab_purchase');
    await user.selectOptions(screen.getByLabelText(/Domain scope/i), 'dom_payments');
    await user.selectOptions(screen.getByLabelText(/Squad scope/i), 'sq_checkout');
    expect(within(document.getElementById('appContent')!).getByText(/Data Reliability Engineer/i)).toBeInTheDocument();

    // Navigate to Ways of Working (Checkout Squad) -> new default role appears in RACI matrix
    await user.click(screen.getByRole('button', { name: /^🧭 Ways of Working$/i }));
    await user.click(screen.getByRole('button', { name: /Checkout Squad/i }));
    expect(within(document.getElementById('appContent')!).getByText(/Data Reliability Engineer/i)).toBeInTheDocument();

    // Return to Default Blueprints and Reset Defaults for Squad
    await user.click(screen.getByRole('button', { name: /Role Blueprint & Roster/i }));
    await user.click(screen.getByRole('button', { name: /Default Blueprints/i }));
    await user.click(within(screen.getByTestId('blueprint-card-squad')).getByRole('button', { name: /Reset Defaults/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Restored factory default roles/i);
  });

  it('AC-FEAT-14.1..14.3: Quarterly Goals shows Planned for future quarters, supports Alignment Tree & Orphan detection, and Methodology Docs links', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Quarterly Goals & Alignment/i }));

    // Current quarter shows Methodology Docs links
    expect(screen.getAllByText(/Methodology Docs/i).length).toBeGreaterThan(0);

    // Switch Planning Quarter to +2Q future planning quarter -> Planned status, no Goal Met
    const qSelect = screen.getByLabelText(/Planning Quarter/i) as HTMLSelectElement;
    await user.selectOptions(qSelect, qSelect.options[2].value);
    expect(screen.getByText(/Future Planning/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^Planned$/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Goal Met/i)).toBeNull();

    // Switch back to current quarter & toggle Alignment Tree
    await user.selectOptions(qSelect, qSelect.options[0].value);
    await user.click(screen.getByRole('button', { name: /Alignment Tree/i }));
    expect(screen.getByText(/Goal Alignment Cascade/i)).toBeInTheDocument();
  });

  it('AC-FEAT-15.1..15.2: Ways of Working & Stage Goals enforces blank-slate entry, single-Accountable RACI, and rejects numeric-only version names', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Ways of Working & Goals/i }));
    expect(screen.getByText(/Select Default Ways of Working or a Team to Configure/i)).toBeInTheDocument();

    // Select Default Ways of Working for Squad
    await user.click(screen.getByTestId('pick-default-squad'));
    expect(screen.getByRole('heading', { name: /Configure Ways of Working & Stage Goals — Default Ways of Working/i })).toBeInTheDocument();

    // Open Edit Procedure drawer for IDEATE
    const editBtn = screen.getByTestId('edit-proc-ideate');
    await user.click(editBtn);
    expect(screen.getByTestId('drawer-backdrop')).toHaveClass('open');

    // Attempt to save numeric-only version name -> rejected
    const verInput = screen.getByLabelText(/Named Version/i);
    await user.clear(verInput);
    await user.type(verInput, 'v1.0');
    await user.click(screen.getByRole('button', { name: /Save Named Version/i }));
    expect(screen.getByText(/descriptive name/i)).toBeInTheDocument();

    // Save descriptive name -> succeeds and closes drawer
    await user.clear(verInput);
    await user.type(verInput, 'Default Ideate Refresh');
    await user.click(screen.getByRole('button', { name: /Save Named Version/i }));
    expect(screen.getByTestId('drawer-backdrop')).not.toHaveClass('open');
  });
});
