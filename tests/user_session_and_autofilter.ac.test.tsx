import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { createInitialState } from '@/data/seedData';
import {
  applyUserAutoFilter,
  getActiveUser,
  getRosterUsers,
} from '@/domain/userSession';
import { exportRoleRosterCsv } from '@/domain/configCsvEngine';
import { getScopedDeliveryWorkItemSet } from '@/domain/workItemEngine';

describe('FEAT-24: Active User Display, Roster User Switcher & Team Auto-Filtering — AC Test Pack', () => {
  it('AC-FEAT-24.1: Defaults to Administrator (unrestricted, no auto-filtering) and Administrator never appears in team rosters or exported Roster CSV', () => {
    const state = createInitialState();
    const active = getActiveUser(state);
    expect(active.kind).toBe('admin');
    expect(active.name).toBe('Administrator');
    expect(state.scope).toEqual({ portfolioId: 'all', labId: 'all', domainId: 'all', squadId: 'all' });

    const rosterUsers = getRosterUsers(state);
    expect(rosterUsers.some((u) => /administrator/i.test(u.name))).toBe(false);
    expect(exportRoleRosterCsv(state)).not.toMatch(/Administrator/i);

    render(<App />);
    const userBtn = screen.getByTestId('current-user-btn');
    expect(userBtn.textContent).toMatch(/Administrator/i);
    expect(userBtn.textContent).toMatch(/All Teams/i);
  });

  it('AC-FEAT-24.2: User Switcher dynamically lists all named roster members (including deviations), excludes placeholders, and filters by search', async () => {
    const state = createInitialState();
    const roster = getRosterUsers(state);
    expect(roster.some((u) => u.name === 'Priya Patel' && u.unitId === 'sq_checkout')).toBe(true);
    expect(roster.some((u) => u.name === 'Elena Rostova' && u.unitId === 'pf_consumer')).toBe(true);
    expect(roster.some((u) => u.name === 'Hannah Cho' && u.isDeviation)).toBe(true);
    // Excludes placeholders like Vacant, N/A, 4 Engineers, 3 Engineers
    expect(roster.some((u) => /^(vacant|n\/a|tbd|\d+\s+engineers?)$/i.test(u.name))).toBe(false);

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('current-user-btn'));
    const dialog = screen.getByRole('dialog', { name: /Switch Active User/i });
    expect(within(dialog).getByRole('button', { name: /Administrator/i })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /Priya Patel/i })).toBeInTheDocument();
    expect(within(dialog).queryByText(/^Vacant$/i)).toBeNull();
    expect(within(dialog).queryByText(/^4 Engineers$/i)).toBeNull();

    // Filter by search input
    const search = within(dialog).getByPlaceholderText(/Search roster/i);
    await user.type(search, 'Priya Patel');
    expect(within(dialog).getByText(/Priya Patel/i)).toBeInTheDocument();
    expect(within(dialog).queryByText(/Marcus Vance/i)).toBeNull();
  });

  it('AC-FEAT-24.3: Selecting a Roster User auto-filters Team/WoW views, Delivery views, and Single-Team views to that user’s team on login and navigation', async () => {
    // Domain check: Delivery scoping for Squad user Priya Patel (sq_checkout)
    const base = createInitialState();
    const priya = getRosterUsers(base).find((u) => u.name === 'Priya Patel' && u.unitId === 'sq_checkout')!;
    const filteredState = applyUserAutoFilter(base, priya);
    expect(filteredState.scope).toEqual({
      portfolioId: 'pf_consumer',
      labId: 'lab_purchase',
      domainId: 'dom_payments',
      squadId: 'sq_checkout',
    });
    const scopedDelivery = getScopedDeliveryWorkItemSet(filteredState);
    // Checkout Squad owns wi_feat_chk512 (plus ancestor wi_cap_pay204); Core Platform items outside lineage excluded
    expect(scopedDelivery.has('wi_feat_chk512')).toBe(true);
    expect(scopedDelivery.has('wi_cap_pay204')).toBe(true);
    expect(scopedDelivery.has('wi_pf_plat1')).toBe(false);

    // UI check across screens
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByTestId('current-user-btn'));
    const dialog = screen.getByRole('dialog', { name: /Switch Active User/i });
    await user.type(within(dialog).getByPlaceholderText(/Search roster/i), 'Priya Patel');
    await user.click(within(dialog).getByRole('button', { name: /Priya Patel/i }));

    // Active user display updates to Priya Patel · Checkout Squad
    expect(screen.getByTestId('current-user-btn').textContent).toMatch(/Priya Patel/i);
    expect(screen.getByTestId('current-user-btn').textContent).toMatch(/Checkout Squad/i);

    // Team/WoW scope dropdowns auto-filtered to Checkout Squad lineage
    expect((screen.getByLabelText(/Squad scope/i) as HTMLSelectElement).value).toBe('sq_checkout');

    // Navigating to Ways of Working Healthcheck auto-selects Checkout Squad (instead of blank-slate)
    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    expect(screen.getByRole('heading', { name: /Ways of Working Healthcheck — Checkout Squad/i })).toBeInTheDocument();

    // Navigating to Ways of Working & Goals auto-selects Checkout Squad
    await user.click(screen.getByRole('button', { name: /Ways of Working & Goals/i }));
    expect(screen.getByRole('heading', { name: /Configure Ways of Working & Stage Goals — Checkout Squad/i })).toBeInTheDocument();

    // Navigating to Playbooks auto-selects Checkout Squad and Priya's Product Manager role
    await user.click(screen.getByRole('button', { name: /Playbooks/i }));
    expect((screen.getByLabelText(/Playbook role/i) as HTMLSelectElement).value).toBe('sq_pm');
  });

  it('AC-FEAT-24.4: Allows manual Scope Bar exploration, 1-click My Team reset, and switching back to unrestricted Administrator', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Log in as Sophia Alverez (Journey Lab Lead · Purchase & Checkout Lab)
    await user.click(screen.getByTestId('current-user-btn'));
    let dialog = screen.getByRole('dialog', { name: /Switch Active User/i });
    await user.type(within(dialog).getByPlaceholderText(/Search roster/i), 'Sophia Alverez');
    await user.click(within(dialog).getByRole('button', { name: /Sophia Alverez/i }));
    expect((screen.getByLabelText(/Journey Lab scope/i) as HTMLSelectElement).value).toBe('lab_purchase');

    // Manually explore All Portfolios via Display All
    await user.click(screen.getByRole('button', { name: /Display All/i }));
    expect((screen.getByLabelText(/Portfolio scope/i) as HTMLSelectElement).value).toBe('all');

    // Click 1-click My Team reset button in Scope Bar
    await user.click(screen.getByRole('button', { name: /My Team/i }));
    expect((screen.getByLabelText(/Journey Lab scope/i) as HTMLSelectElement).value).toBe('lab_purchase');

    // Switch back to Administrator -> clears auto-filtering & restores blank-slate on Healthcheck
    await user.click(screen.getByTestId('current-user-btn'));
    dialog = screen.getByRole('dialog', { name: /Switch Active User/i });
    await user.click(within(dialog).getByRole('button', { name: /Administrator/i }));
    expect((screen.getByLabelText(/Portfolio scope/i) as HTMLSelectElement).value).toBe('all');
    expect(screen.queryByRole('button', { name: /My Team/i })).toBeNull();

    await user.click(screen.getByRole('button', { name: /Ways of Working Healthcheck/i }));
    expect(screen.getByText(/Select Your Team to Begin/i)).toBeInTheDocument();
  });

  it('AC-FEAT-24.5: Persists active user across remounts and gracefully falls back to Administrator if their team is deleted', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Log in as Priya Patel (Checkout Squad)
    await user.click(screen.getByTestId('current-user-btn'));
    const dialog = screen.getByRole('dialog', { name: /Switch Active User/i });
    await user.type(within(dialog).getByPlaceholderText(/Search roster/i), 'Priya Patel');
    await user.click(within(dialog).getByRole('button', { name: /Priya Patel/i }));
    expect(screen.getByTestId('current-user-btn').textContent).toMatch(/Priya Patel/i);

    // Remount -> Priya Patel remains logged in
    unmount();
    render(<App />);
    expect(screen.getByTestId('current-user-btn').textContent).toMatch(/Priya Patel/i);

    // Domain fallback check: if sq_checkout is removed, getActiveUser falls back to Administrator
    const base = createInitialState();
    const priya = getRosterUsers(base).find((u) => u.name === 'Priya Patel' && u.unitId === 'sq_checkout')!;
    const deletedTeamState = {
      ...base,
      currentUserId: priya.id,
      squads: base.squads.filter((s) => s.id !== 'sq_checkout'),
    };
    expect(getActiveUser(deletedTeamState).kind).toBe('admin');
  });
});
