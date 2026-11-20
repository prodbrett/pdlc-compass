import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { createInitialState } from '@/data/seedData';
import {
  applyJiraCsvImport,
  buildJiraImportPreview,
  parseCsv,
  SAMPLE_JIRA_CSV,
  suggestJiraColumnMapping,
} from '@/domain/jiraCsvImport';

describe('Team Deletion, OKR Deletion, Work Item CRUD & Jira CSV Import — AC Test Pack', () => {
  it('CSV Parser & Import Engine: parses quoted RFC-4180 CSV, maps columns, resolves in-batch parent keys & upserts by key', () => {
    const csv = `Ticket ID,Work Name,Hierarchy Tier,Workflow,Parent Ticket,Group,Due Date,Finish Date,Impact
PF-99,"Global Payments, Phase 2",Portfolio Epic,In Progress,,Consumer Commerce Portfolio,2026-12-30,,"Expanded coverage"
BUS-99,"Instant ""One-Click"" Refund",Business Epic,Released,PF-99,Purchase & Checkout Lab,2026-11-20,2026-11-18,"Refund time -60%"
PUR-44,"Updated Checkout Journey Title",Business Epic,Released,PF-12,Purchase & Checkout Lab,2026-10-30,2026-10-25,"Updated outcome"`;

    const { headers, rows } = parseCsv(csv);
    expect(headers).toContain('Ticket ID');
    expect(rows.length).toBe(3);
    expect(rows[0]['Work Name']).toBe('Global Payments, Phase 2');
    expect(rows[1]['Work Name']).toBe('Instant "One-Click" Refund');

    const mapping = {
      ...suggestJiraColumnMapping(headers),
      key: 'Ticket ID',
      title: 'Work Name',
      issueType: 'Hierarchy Tier',
      currentStage: 'Workflow',
      parentKey: 'Parent Ticket',
      teamName: 'Group',
      dueDate: 'Due Date',
      resolutionDate: 'Finish Date',
      outcome: 'Impact',
    };

    const state = createInitialState();
    const preview = buildJiraImportPreview(state, rows, mapping);
    expect(preview.every((p) => p.error === null)).toBe(true);
    expect(preview[0].level).toBe('portfolio');
    expect(preview[1].level).toBe('lab');
    expect(preview[1].currentStage).toBe('released');
    expect(preview[2].existingItemId).toBe('wi_be_pur44');

    const { nextWorkItems, created, updated, skipped } = applyJiraCsvImport(state, preview, 'upsert');
    expect(created).toBe(2);
    expect(updated).toBe(1);
    expect(skipped).toBe(0);

    const pf99 = nextWorkItems.find((w) => w.key === 'PF-99')!;
    const bus99 = nextWorkItems.find((w) => w.key === 'BUS-99')!;
    const pur44 = nextWorkItems.find((w) => w.key === 'PUR-44')!;
    expect(pf99).toBeDefined();
    expect(bus99.parentWorkItemId).toBe(pf99.id);
    expect(pur44.title).toBe('Updated Checkout Journey Title');
    expect(nextWorkItems.filter((w) => w.key === 'PUR-44').length).toBe(1);
  });

  it('AC-FEAT-12.3: Organization Structure deletes teams with cascading child cleanup', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Organization Structure/i }));

    // Delete a Squad directly
    const sqCard = screen.getByTestId('org-card-sq_wallet');
    const delSqBtn = within(sqCard).getByRole('button', { name: /Delete/i });
    await user.click(delSqBtn);
    expect(screen.queryByTestId('org-card-sq_wallet')).toBeNull();
    expect(screen.getByTestId('toast').textContent).toMatch(/Deleted/i);

    // Delete a Domain -> cascades and removes its child Squads (sq_growth under dom_onboarding)
    const domCard = screen.getByTestId('org-card-dom_onboarding');
    await user.click(within(domCard).getByRole('button', { name: /Delete/i }));
    expect(screen.queryByTestId('org-card-dom_onboarding')).toBeNull();
    expect(screen.queryByTestId('org-card-sq_growth')).toBeNull();
  });

  it('AC-FEAT-14.4: Quarterly Goals deletes non-built-in Goals and keeps required built-in TTM/TTE protected', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Quarterly Goals & Alignment/i }));

    // Delete a non-built-in Goal (REV-CONV on pf_consumer)
    const delBtn = screen.getByTestId('delete-okr-REV-CONV');
    await user.click(delBtn);
    expect(screen.queryByTestId('delete-okr-REV-CONV')).toBeNull();
    expect(screen.getByTestId('toast').textContent).toMatch(/Removed Goal/i);

    // Required TTM/TTE OKRs do not have delete buttons
    expect(screen.queryByTestId('delete-okr-TTM')).toBeNull();
    expect(screen.queryByTestId('delete-okr-TTE')).toBeNull();
  });

  it('AC-FEAT-08.4 & AC-FEAT-22.1: Delivery Reviews hides create/import controls; Configure & Govern > Deliverables & Jira Import supports full work item CRUD', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Verify Delivery Reviews is strictly read-first (no Create or Import Jira CSV buttons)
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    expect(screen.queryByRole('button', { name: /\+ New Deliverable/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Import Jira CSV/i })).toBeNull();

    // Navigate to Configure & Govern > Deliverables & Jira Import
    await user.click(screen.getByRole('button', { name: /Deliverables & Jira Import/i }));
    expect(screen.getByLabelText(/Portfolio Epic scope/i)).toBeInTheDocument();

    // Create a new deliverable
    const newButtons = screen.getAllByRole('button', { name: /\+ New Deliverable/i });
    await user.click(newButtons[0]);
    const drawer = screen.getByTestId('drawer-backdrop');
    expect(drawer).toHaveClass('open');

    await user.type(within(drawer).getByLabelText(/Jira Key/i), 'PUR-900');
    await user.type(within(drawer).getByLabelText(/Deliverable Title/i), 'New Biometric Refund Flow');
    await user.click(within(drawer).getByRole('button', { name: /Create Deliverable/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/PUR-900/i);

    // Expand all -> find PUR-900, edit its title, then delete it
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    expect(screen.getAllByText(/New Biometric Refund Flow/i).length).toBeGreaterThan(0);

    const editBtn = screen.getByTestId('edit-wi-PUR-900');
    await user.click(editBtn);
    const titleInput = within(screen.getByTestId('drawer-backdrop')).getByLabelText(/Deliverable Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, 'Renamed Biometric Refund Flow');
    await user.click(within(screen.getByTestId('drawer-backdrop')).getByRole('button', { name: /Save Changes/i }));
    expect(screen.getAllByText(/Renamed Biometric Refund Flow/i).length).toBeGreaterThan(0);

    const delBtn = screen.getByTestId('delete-wi-PUR-900');
    await user.click(delBtn);
    expect(screen.queryByTestId('delete-wi-PUR-900')).toBeNull();
  });

  it('AC-FEAT-22.2..22.3: Jira CSV Import on Deliverables & Jira Import maps columns, previews rows, imports linked work items & propagates to Delivery Reviews', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /Deliverables & Jira Import/i }));

    const importButtons = screen.getAllByRole('button', { name: /Import Jira CSV/i });
    await user.click(importButtons[0]);
    const drawer = screen.getByTestId('drawer-backdrop');
    expect(drawer).toHaveClass('open');

    // Load Sample Jira CSV (PF-25 -> PUR-88 -> PAY-310)
    await user.click(within(drawer).getByRole('button', { name: /Load Sample Jira CSV/i }));

    // Verify column mapping selects auto-mapped Issue key & Summary
    const keySelect = within(drawer).getByLabelText(/Map Issue Key/i) as HTMLSelectElement;
    const titleSelect = within(drawer).getByLabelText(/Map Title \/ Summary/i) as HTMLSelectElement;
    expect(keySelect.value).toBe('Issue key');
    expect(titleSelect.value).toBe('Summary');

    // Preview table shows all 3 rows ready to import
    const previewTable = within(drawer).getByTestId('csv-preview-table');
    expect(within(previewTable).getAllByText('PF-25').length).toBeGreaterThan(0);
    expect(within(previewTable).getAllByText('PUR-88').length).toBeGreaterThan(0);
    expect(within(previewTable).getAllByText('PAY-310').length).toBeGreaterThan(0);

    // Execute import
    await user.click(within(drawer).getByRole('button', { name: /Import 3 Work Items/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Imported 3 created/i);

    // Imported items propagate immediately to Delivery Reviews hierarchy
    await user.click(screen.getByRole('button', { name: /Delivery Reviews/i }));
    await user.click(screen.getByRole('button', { name: /Expand All/i }));
    expect(screen.getAllByText(/One-Click Guest Address Autofill/i).length).toBeGreaterThan(0);
    expect(SAMPLE_JIRA_CSV).toContain('PUR-88');
  });
});
