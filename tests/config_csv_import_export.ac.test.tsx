import { describe, it, expect } from 'vitest';
import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '@/App';
import { createInitialState } from '@/data/seedData';
import { parseCsv, suggestJiraColumnMapping, buildJiraImportPreview } from '@/domain/jiraCsvImport';
import {
  applyBlueprintCsvImport,
  applyGoalsCsvImport,
  applyOrgCsvImport,
  applyRosterCsvImport,
  applyWowCsvImport,
  buildBlueprintImportPreview,
  buildGoalsImportPreview,
  buildOrgImportPreview,
  buildRosterImportPreview,
  buildWowImportPreview,
  exportBlueprintsCsv,
  exportDeliverablesCsv,
  exportOrgStructureCsv,
  exportQuarterlyGoalsCsv,
  exportRoleRosterCsv,
  exportWowConfigCsv,
  suggestBlueprintColumnMapping,
  suggestGoalsColumnMapping,
  suggestOrgColumnMapping,
  suggestRosterColumnMapping,
  suggestWowColumnMapping,
} from '@/domain/configCsvEngine';

describe('FEAT-23 & AC-FEAT-22.4: Configure & Govern — CSV Template Export & Bulk CSV Import AC Test Pack', () => {
  it('AC-FEAT-23.1: Organization Structure exports stored hierarchy as CSV template and round-trips upserts + in-batch new hierarchy', () => {
    const state = createInitialState();
    const exported = exportOrgStructureCsv(state);
    const { headers, rows } = parseCsv(exported);
    expect(headers).toEqual(['Level', 'Team ID', 'Team Name', 'Parent Team', 'Squad Size', 'Sponsor']);
    expect(rows.length).toBe(
      state.portfolios.length + state.journeyLabs.length + state.domains.length + state.squads.length
    );

    // Edit exported CSV: rename an existing squad by ID and append a brand-new 4-tier branch
    const augmentedCsv = `${exported}
Portfolio,pf_new,AI Innovation Portfolio,,,VP Innovation
Journey Lab,lab_new,GenAI Experiences Lab,AI Innovation Portfolio,,
Domain,dom_new,Agentic Workflows Domain,GenAI Experiences Lab,,
Squad,sq_new,Copilot Squad,Agentic Workflows Domain,9,`;

    const parsed = parseCsv(augmentedCsv);
    const mapping = suggestOrgColumnMapping(parsed.headers);
    const preview = buildOrgImportPreview(state, parsed.rows, mapping);
    expect(preview.every((p) => p.error === null)).toBe(true);

    const res = applyOrgCsvImport(state, preview, 'upsert');
    expect(res.created).toBe(4);
    expect(res.skipped).toBe(0);
    const newPf = res.portfolios.find((p) => p.id === 'pf_new')!;
    const newLab = res.journeyLabs.find((l) => l.id === 'lab_new')!;
    const newDom = res.domains.find((d) => d.id === 'dom_new')!;
    const newSq = res.squads.find((s) => s.id === 'sq_new')!;
    expect(newLab.portfolioId).toBe(newPf.id);
    expect(newDom.labId).toBe(newLab.id);
    expect(newSq.domainId).toBe(newDom.id);
    expect(newSq.size).toBe(9);
  });

  it('AC-FEAT-23.2: Default Role Blueprints & Team Roster exports current data and imports updates + new roles/deviations', () => {
    const state = createInitialState();

    // 1) Default Blueprints round-trip + new Squad role
    const bpCsv = `${exportBlueprintsCsv(state)}
Squad,sq_sre,Site Reliability Engineer,SRE,No`;
    const bpParsed = parseCsv(bpCsv);
    const bpPreview = buildBlueprintImportPreview(state, bpParsed.rows, suggestBlueprintColumnMapping(bpParsed.headers));
    expect(bpPreview.every((r) => r.error === null)).toBe(true);
    const bpRes = applyBlueprintCsvImport(state, bpPreview, 'upsert');
    expect(bpRes.created).toBe(1);
    expect(bpRes.blueprintRoles.squad.some((r) => r.name === 'Site Reliability Engineer')).toBe(true);
    // Portfolio PMO flag stays intact
    expect(bpRes.blueprintRoles.portfolio.some((r) => r.isPmo)).toBe(true);

    // 2) Team Roster & Deviations round-trip + assign vacant role + add new deviation
    const rosterCsv = `${exportRoleRosterCsv(state)}
Squad,Checkout Squad,Blueprint,sq_pm,Product Manager,Alex Rivera,Filled,,
Squad,Checkout Squad,Deviation,,FinOps Specialist,Jordan Lee,escalated_coo,"Cloud cost optimization","Reviewed by PMO"`;
    const rParsed = parseCsv(rosterCsv);
    const rPreview = buildRosterImportPreview(state, rParsed.rows, suggestRosterColumnMapping(rParsed.headers));
    expect(rPreview.every((r) => r.error === null)).toBe(true);
    const rRes = applyRosterCsvImport(state, rPreview, 'upsert');
    const checkout = rRes.squads.find((s) => s.id === 'sq_checkout')!;
    expect(checkout.blueprintAssignments.sq_pm).toBe('Alex Rivera');
    const finOps = checkout.nonBlueprintRoles.find((d) => d.roleName === 'FinOps Specialist')!;
    expect(finOps).toBeDefined();
    expect(finOps.status).toBe('escalated_coo');
    expect(finOps.holder).toBe('Jordan Lee');
  });

  it('AC-FEAT-23.3: Quarterly Goals & Alignment exports active quarter CSV template, upserts built-in goals & resolves in-batch parent goal links', () => {
    const state = createInitialState();
    const exported = exportQuarterlyGoalsCsv(state, state.activeQuarter);
    const parsedExport = parseCsv(exported);
    expect(parsedExport.headers).toContain('Goal Code');
    expect(parsedExport.headers).toContain('Parent Goal Code');
    expect(parsedExport.rows.length).toBeGreaterThan(0);

    const csv = `${exported}
${state.activeQuarter},Portfolio,Consumer Commerce Portfolio,NPS-Q4,Enterprise Net Promoter Score,pts,higher,72,64,,70,https://docs.pdlc-compass.org/okrs/nps
${state.activeQuarter},Journey Lab,Purchase & Checkout Lab,CSAT-CHK,Checkout Satisfaction,%,higher,92,85,NPS-Q4,,https://docs.pdlc-compass.org/okrs/csat`;

    const parsed = parseCsv(csv);
    const preview = buildGoalsImportPreview(state, parsed.rows, suggestGoalsColumnMapping(parsed.headers), state.activeQuarter);
    expect(preview.every((r) => r.error === null)).toBe(true);

    const res = applyGoalsCsvImport(state, preview, 'upsert');
    expect(res.created).toBe(2);
    const pfRec = res.quarterlyKpis.find(
      (r) => r.ownerType === 'portfolio' && r.ownerId === 'pf_consumer' && r.quarter === state.activeQuarter
    )!;
    const labRec = res.quarterlyKpis.find(
      (r) => r.ownerType === 'lab' && r.ownerId === 'lab_purchase' && r.quarter === state.activeQuarter
    )!;
    const nps = pfRec.items.find((k) => k.code === 'NPS-Q4')!;
    const csat = labRec.items.find((k) => k.code === 'CSAT-CHK')!;
    expect(nps.actual).toBe(70);
    expect(csat.parentKpiRef).toBe(nps.id);
    // Built-in TTM remains protected
    expect(pfRec.items.find((k) => k.code === 'TTM')?.builtIn).toBe(true);
  });

  it('AC-FEAT-23.4: Ways of Working & Stage Goals exports stored procedures/goals, enforces single-A RACI & Named Version rules, and logs version history', () => {
    const state = createInitialState();
    const exported = exportWowConfigCsv(state, null);
    const parsedExport = parseCsv(exported);
    expect(parsedExport.headers).toContain('Stage Goal');
    expect(parsedExport.headers).toContain('RACI');
    expect(parsedExport.rows.length).toBeGreaterThanOrEqual(28);

    // Validation errors: numeric-only version name & duplicate Accountable (A)
    const invalidCsv = `Target Type,Level,Team Name,Stage,Stage Goal,Procedure Name,SOP ID,Doc URL,RACI,Version Name,Change Summary
Default,Squad,Default,IDEATE,Updated goal,Bad RACI Proc,sop_ideate_trio,,Product Manager:A; Tech Lead:A,Good Version Name,Bad raci
Default,Squad,Default,READY,Updated goal,Bad Ver Proc,sop_ready_refinement,,Product Manager:A; Tech Lead:R,v1.0,Numeric version`;
    const invParsed = parseCsv(invalidCsv);
    const invPreview = buildWowImportPreview(state, invParsed.rows, suggestWowColumnMapping(invParsed.headers));
    expect(invPreview[0].error).toMatch(/strictly 1 Accountable/i);
    expect(invPreview[1].error).toMatch(/descriptive name/i);

    // Valid import updates stage goal, procedure, RACI, and appends ApproachVersion
    const validCsv = `Target Type,Level,Team Name,Stage,Stage Goal,Procedure Name,SOP ID,Doc URL,RACI,Version Name,Change Summary
Default,Squad,Default,IDEATE,"Validate prototypes with 5 users before engineering commitment","Rapid Discovery Trio Sprint",sop_ideate_trio,https://docs.pdlc-compass.org/ideate-v2,"Product Manager:A; Product Designer:R; Tech Lead:C; Quality Engineer:I","Discovery Trio CSV Refresh","Standardized squad discovery via CSV"`;
    const vParsed = parseCsv(validCsv);
    const vPreview = buildWowImportPreview(state, vParsed.rows, suggestWowColumnMapping(vParsed.headers));
    expect(vPreview[0].error).toBeNull();

    const res = applyWowCsvImport(state, vPreview);
    expect(res.updated).toBe(1);
    expect(res.stageGoals.squad.ideate).toBe('Validate prototypes with 5 users before engineering commitment');
    expect(res.defaultStageProcedures.squad.ideate?.name).toBe('Rapid Discovery Trio Sprint');
    expect(res.defaultWowVersionNames.squad).toBe('Discovery Trio CSV Refresh');
    expect(res.approachVersions[0].name).toBe('Discovery Trio CSV Refresh');
  });

  it('AC-FEAT-22.4: Deliverables & Jira Import exports currently stored work items as a valid round-trip Jira CSV template', () => {
    const state = createInitialState();
    const exported = exportDeliverablesCsv(state, true);
    const { headers, rows } = parseCsv(exported);
    expect(headers[0]).toBe('Issue key');
    expect(rows.length).toBe(state.workItems.length);

    const mapping = suggestJiraColumnMapping(headers);
    expect(mapping.key).toBe('Issue key');
    expect(mapping.title).toBe('Summary');
    expect(mapping.parentKey).toBe('Parent key');

    const preview = buildJiraImportPreview(state, rows, mapping);
    expect(preview.every((p) => p.error === null)).toBe(true);
    expect(preview.every((p) => p.existingItemId !== null)).toBe(true);
  });

  it('AC-FEAT-23.5: UI Integration — every Configure & Govern section exposes Export CSV and Import CSV drawers and applies CSV updates live', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Organization Structure: Export CSV + Import CSV adding a new Squad
    await user.click(screen.getByRole('button', { name: /Organization Structure/i }));
    await user.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Exported Organization Structure/i);

    await user.click(screen.getByRole('button', { name: /Import CSV/i }));
    let drawer = screen.getByTestId('drawer-backdrop');
    expect(drawer).toHaveClass('open');
    await user.click(within(drawer).getByRole('button', { name: /Load Current Data into Editor/i }));
    const orgTextarea = within(drawer).getByLabelText(/Raw CSV Content/i) as HTMLTextAreaElement;
    fireEvent.change(orgTextarea, {
      target: { value: `${orgTextarea.value}\nSquad,sq_csv_ui,CSV Uploaded Squad,Payments & Checkout Domain,8,` },
    });
    await user.click(within(drawer).getByRole('button', { name: /Import \d+ Teams/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/1 created/i);
    expect(screen.getByTestId('org-card-sq_csv_ui')).toBeInTheDocument();

    // 2. Role Blueprint & Roster: Export CSV + Import CSV on Default Blueprints tab
    await user.click(screen.getByRole('button', { name: /Role Blueprint & Roster/i }));
    await user.click(screen.getByRole('button', { name: /Default Blueprints/i }));
    await user.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Exported Default Role Blueprints/i);
    await user.click(screen.getByRole('button', { name: /Import CSV/i }));
    drawer = screen.getByTestId('drawer-backdrop');
    const bpTextarea = within(drawer).getByLabelText(/Raw CSV Content/i);
    fireEvent.change(bpTextarea, {
      target: { value: 'Level,Role ID,Role Name,Short Label,Is PMO\nSquad,sq_ai_eng,AI Systems Engineer,AI Eng,No' },
    });
    await user.click(within(drawer).getByRole('button', { name: /Import 1 Blueprint Role/i }));
    expect(screen.getByDisplayValue('AI Systems Engineer')).toBeInTheDocument();

    // 3. Quarterly Goals & Alignment: Export CSV + Import CSV adding a new Goal
    await user.click(screen.getByRole('button', { name: /Quarterly Goals & Alignment/i }));
    await user.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Exported Quarterly Goals CSV template/i);
    await user.click(screen.getByRole('button', { name: /Import CSV/i }));
    drawer = screen.getByTestId('drawer-backdrop');
    const goalsTextarea = within(drawer).getByLabelText(/Raw CSV Content/i);
    fireEvent.change(goalsTextarea, {
      target: {
        value: `Quarter,Level,Team Name,Goal Code,Goal Name,Unit,Direction,Goal,Min Expected\n${createInitialState().activeQuarter},Portfolio,Consumer Commerce Portfolio,CSV-KPI,CSV Imported North Star,%,higher,95,88`,
      },
    });
    await user.click(within(drawer).getByRole('button', { name: /Import 1 Goal/i }));
    expect(screen.getByText(/CSV Imported North Star/i)).toBeInTheDocument();

    // 4. Ways of Working & Goals: Export CSV + Import CSV from blank-slate picker
    await user.click(screen.getByRole('button', { name: /Ways of Working & Goals/i }));
    await user.click(screen.getByRole('button', { name: /Export CSV/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/Exported Ways of Working CSV template/i);
    await user.click(screen.getByRole('button', { name: /Import CSV/i }));
    drawer = screen.getByTestId('drawer-backdrop');
    const wowTextarea = within(drawer).getByLabelText(/Raw CSV Content/i);
    fireEvent.change(wowTextarea, {
      target: {
        value:
          'Target Type,Level,Team Name,Stage,Stage Goal,Procedure Name,SOP ID,Doc URL,RACI,Version Name,Change Summary\nDefault,Squad,Default,INTAKE,"CSV Intake Stage Goal","CSV Intake Triage",sop_intake_pm,,"Product Manager:A; Tech Lead:R","CSV Intake Standard","Updated via CSV"',
      },
    });
    await user.click(within(drawer).getByRole('button', { name: /Import 1 Stage Config/i }));
    expect(screen.getByTestId('toast').textContent).toMatch(/1 updated/i);
    await user.click(screen.getByTestId('pick-default-squad'));
    expect(screen.getByDisplayValue('CSV Intake Stage Goal')).toBeInTheDocument();

    // 5. Deliverables & Jira Import: Export CSV button present & works
    await user.click(screen.getByRole('button', { name: /Deliverables & Jira Import/i }));
    const exportDelivBtns = screen.getAllByRole('button', { name: /Export CSV/i });
    await user.click(exportDelivBtns[0]);
    expect(screen.getByTestId('toast').textContent).toMatch(/Exported current deliverables as CSV template/i);
  });
});
