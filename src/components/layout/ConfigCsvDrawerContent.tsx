import React, { useMemo, useState } from 'react';
import type { BaseOrgUnit, OrgLevel } from '@/types/pdlc';
import { useApp } from '@/state/AppContext';
import { parseCsv } from '@/domain/jiraCsvImport';
import {
  applyBlueprintCsvImport,
  applyGoalsCsvImport,
  applyOrgCsvImport,
  applyRosterCsvImport,
  applyWowCsvImport,
  BLUEPRINT_CSV_FIELDS,
  buildBlueprintImportPreview,
  buildGoalsImportPreview,
  buildOrgImportPreview,
  buildRosterImportPreview,
  buildWowImportPreview,
  downloadCsvFile,
  exportBlueprintsCsv,
  exportOrgStructureCsv,
  exportQuarterlyGoalsCsv,
  exportRoleRosterCsv,
  exportWowConfigCsv,
  GOALS_CSV_FIELDS,
  ORG_CSV_FIELDS,
  ROSTER_CSV_FIELDS,
  suggestBlueprintColumnMapping,
  suggestGoalsColumnMapping,
  suggestOrgColumnMapping,
  suggestRosterColumnMapping,
  suggestWowColumnMapping,
  WOW_CSV_FIELDS,
  type BlueprintCsvMapping,
  type ConfigCsvSection,
  type CsvFieldMeta,
  type GoalsCsvMapping,
  type OrgCsvMapping,
  type RosterCsvMapping,
  type WowCsvMapping,
} from '@/domain/configCsvEngine';
import { LevelTag, RagBadge } from '@/components/common/Badges';

export interface ConfigCsvContext {
  quarter?: string;
  selectedWowTarget?: { level: OrgLevel; unit: BaseOrgUnit; isDefault: boolean } | null;
}

interface Props {
  initialSection: ConfigCsvSection;
  context?: ConfigCsvContext;
}

const SECTION_META: Record<
  ConfigCsvSection,
  { kicker: string; title: string; filename: (ctx?: ConfigCsvContext, activeQuarter?: string) => string; supportsAppend: boolean; itemNoun: string }
> = {
  org: {
    kicker: 'ORGANIZATION STRUCTURE · CSV IMPORT & TEMPLATE',
    title: '📥 Import Organization Structure CSV',
    filename: () => 'pdlc-organization-structure.csv',
    supportsAppend: true,
    itemNoun: 'Team',
  },
  blueprints: {
    kicker: 'DEFAULT ROLE BLUEPRINTS · CSV IMPORT & TEMPLATE',
    title: '📥 Import Default Role Blueprints CSV',
    filename: () => 'pdlc-default-role-blueprints.csv',
    supportsAppend: true,
    itemNoun: 'Blueprint Role',
  },
  roster: {
    kicker: 'TEAM ROSTER & DEVIATIONS · CSV IMPORT & TEMPLATE',
    title: '📥 Import Team Roster & Deviations CSV',
    filename: () => 'pdlc-role-roster-and-deviations.csv',
    supportsAppend: true,
    itemNoun: 'Roster Entry',
  },
  goals: {
    kicker: 'QUARTERLY GOALS & ALIGNMENT · CSV IMPORT & TEMPLATE',
    title: '📥 Import Quarterly Goals CSV',
    filename: (ctx, aq) => `pdlc-quarterly-goals-${(ctx?.quarter || aq || 'current').replace(/\s+/g, '-')}.csv`,
    supportsAppend: true,
    itemNoun: 'Goal',
  },
  wow: {
    kicker: 'WAYS OF WORKING & STAGE GOALS · CSV IMPORT & TEMPLATE',
    title: '📥 Import Ways of Working & Stage Goals CSV',
    filename: (ctx) =>
      ctx?.selectedWowTarget
        ? `pdlc-wow-${ctx.selectedWowTarget.level}-${ctx.selectedWowTarget.isDefault ? 'default' : ctx.selectedWowTarget.unit.id}.csv`
        : 'pdlc-ways-of-working-and-goals.csv',
    supportsAppend: false,
    itemNoun: 'Stage Config',
  },
};

export const ConfigCsvDrawerContent: React.FC<Props> = ({ initialSection, context }) => {
  const { state, updateState, closeDrawer, showToast } = useApp();
  const [section, setSection] = useState<ConfigCsvSection>(initialSection);
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [mode, setMode] = useState<'upsert' | 'append'>('upsert');

  const meta = SECTION_META[section];
  const isSomDual = initialSection === 'blueprints' || initialSection === 'roster';

  const suggestMappingFor = (sec: ConfigCsvSection, headers: string[]): Record<string, string> => {
    if (sec === 'org') return suggestOrgColumnMapping(headers);
    if (sec === 'blueprints') return suggestBlueprintColumnMapping(headers);
    if (sec === 'roster') return suggestRosterColumnMapping(headers);
    if (sec === 'goals') return suggestGoalsColumnMapping(headers);
    return suggestWowColumnMapping(headers);
  };

  const generateCurrentCsv = (sec: ConfigCsvSection): string => {
    if (sec === 'org') return exportOrgStructureCsv(state);
    if (sec === 'blueprints') return exportBlueprintsCsv(state);
    if (sec === 'roster') return exportRoleRosterCsv(state);
    if (sec === 'goals') return exportQuarterlyGoalsCsv(state, context?.quarter || state.activeQuarter);
    return exportWowConfigCsv(state, context?.selectedWowTarget);
  };

  const loadCsvContent = (raw: string, fileName = '', targetSec: ConfigCsvSection = section) => {
    setCsvText(raw);
    if (fileName) setCsvFileName(fileName);
    const parsed = parseCsv(raw);
    setCsvHeaders(parsed.headers);
    setCsvRows(parsed.rows);
    setMapping(suggestMappingFor(targetSec, parsed.headers));
  };

  const switchSomSection = (nextSec: 'roster' | 'blueprints') => {
    setSection(nextSec);
    setCsvText('');
    setCsvFileName('');
    setCsvHeaders([]);
    setCsvRows([]);
    setMapping({});
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      loadCsvContent(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleDownloadTemplate = () => {
    const csv = generateCurrentCsv(section);
    const fname = meta.filename(context, state.activeQuarter);
    downloadCsvFile(csv, fname);
    showToast(`Exported current data as CSV template: ${fname}`);
  };

  const handleLoadCurrentIntoEditor = () => {
    const csv = generateCurrentCsv(section);
    const fname = meta.filename(context, state.activeQuarter);
    loadCsvContent(csv, fname);
  };

  const fields: CsvFieldMeta<string>[] = useMemo(() => {
    if (section === 'org') return ORG_CSV_FIELDS;
    if (section === 'blueprints') return BLUEPRINT_CSV_FIELDS;
    if (section === 'roster') return ROSTER_CSV_FIELDS;
    if (section === 'goals') return GOALS_CSV_FIELDS;
    return WOW_CSV_FIELDS;
  }, [section]);

  const orgPreview = useMemo(
    () => (section === 'org' && csvRows.length ? buildOrgImportPreview(state, csvRows, mapping as OrgCsvMapping) : []),
    [section, state, csvRows, mapping]
  );
  const bpPreview = useMemo(
    () =>
      section === 'blueprints' && csvRows.length
        ? buildBlueprintImportPreview(state, csvRows, mapping as BlueprintCsvMapping)
        : [],
    [section, state, csvRows, mapping]
  );
  const rosterPreview = useMemo(
    () =>
      section === 'roster' && csvRows.length
        ? buildRosterImportPreview(state, csvRows, mapping as RosterCsvMapping)
        : [],
    [section, state, csvRows, mapping]
  );
  const goalsPreview = useMemo(
    () =>
      section === 'goals' && csvRows.length
        ? buildGoalsImportPreview(state, csvRows, mapping as GoalsCsvMapping, context?.quarter || state.activeQuarter)
        : [],
    [section, state, csvRows, mapping, context?.quarter]
  );
  const wowPreview = useMemo(
    () => (section === 'wow' && csvRows.length ? buildWowImportPreview(state, csvRows, mapping as WowCsvMapping) : []),
    [section, state, csvRows, mapping]
  );

  // Compute summary counts across the active preview
  const summary = useMemo(() => {
    if (section === 'org') {
      const errorCount = orgPreview.filter((r) => !!r.error).length;
      const valid = orgPreview.filter((r) => !r.error && !(mode === 'append' && r.existingUnitId));
      return {
        total: orgPreview.length,
        importable: valid.length,
        createCount: valid.filter((r) => !r.existingUnitId).length,
        updateCount: valid.filter((r) => !!r.existingUnitId).length,
        errorCount,
      };
    }
    if (section === 'blueprints') {
      const errorCount = bpPreview.filter((r) => !!r.error).length;
      const valid = bpPreview.filter((r) => !r.error && !(mode === 'append' && r.existingRoleId));
      return {
        total: bpPreview.length,
        importable: valid.length,
        createCount: valid.filter((r) => !r.existingRoleId).length,
        updateCount: valid.filter((r) => !!r.existingRoleId).length,
        errorCount,
      };
    }
    if (section === 'roster') {
      const errorCount = rosterPreview.filter((r) => !!r.error).length;
      const valid = rosterPreview.filter((r) => !r.error && !(mode === 'append' && r.isUpdate));
      return {
        total: rosterPreview.length,
        importable: valid.length,
        createCount: valid.filter((r) => !r.isUpdate).length,
        updateCount: valid.filter((r) => r.isUpdate).length,
        errorCount,
      };
    }
    if (section === 'goals') {
      const errorCount = goalsPreview.filter((r) => !!r.error).length;
      const valid = goalsPreview.filter((r) => !r.error && !(mode === 'append' && r.existingKpiId));
      return {
        total: goalsPreview.length,
        importable: valid.length,
        createCount: valid.filter((r) => !r.existingKpiId).length,
        updateCount: valid.filter((r) => !!r.existingKpiId).length,
        errorCount,
      };
    }
    const errorCount = wowPreview.filter((r) => !!r.error).length;
    const valid = wowPreview.filter((r) => !r.error);
    return {
      total: wowPreview.length,
      importable: valid.length,
      createCount: 0,
      updateCount: valid.length,
      errorCount,
    };
  }, [section, mode, orgPreview, bpPreview, rosterPreview, goalsPreview, wowPreview]);

  const runImport = () => {
    if (!summary.importable) return;

    if (section === 'org') {
      const res = applyOrgCsvImport(state, orgPreview, mode);
      updateState((prev) => ({
        ...prev,
        portfolios: res.portfolios,
        journeyLabs: res.journeyLabs,
        domains: res.domains,
        squads: res.squads,
      }));
      closeDrawer();
      showToast(
        `Imported Organization Structure: ${res.created} created, ${res.updated} updated${res.skipped ? `, ${res.skipped} skipped` : ''}.`
      );
    } else if (section === 'blueprints') {
      const res = applyBlueprintCsvImport(state, bpPreview, mode);
      updateState((prev) => ({
        ...prev,
        blueprintRoles: res.blueprintRoles,
      }));
      closeDrawer();
      showToast(
        `Imported Default Blueprints: ${res.created} created, ${res.updated} updated${res.skipped ? `, ${res.skipped} skipped` : ''}.`
      );
    } else if (section === 'roster') {
      const res = applyRosterCsvImport(state, rosterPreview, mode);
      updateState((prev) => ({
        ...prev,
        portfolios: res.portfolios,
        journeyLabs: res.journeyLabs,
        domains: res.domains,
        squads: res.squads,
      }));
      closeDrawer();
      showToast(
        `Imported Role Roster & Deviations: ${res.created} created, ${res.updated} updated${res.skipped ? `, ${res.skipped} skipped` : ''}.`
      );
    } else if (section === 'goals') {
      const res = applyGoalsCsvImport(state, goalsPreview, mode);
      updateState((prev) => ({
        ...prev,
        quarterlyKpis: res.quarterlyKpis,
      }));
      closeDrawer();
      showToast(
        `Imported Quarterly Goals: ${res.created} created, ${res.updated} updated${res.skipped ? `, ${res.skipped} skipped` : ''}.`
      );
    } else {
      const res = applyWowCsvImport(state, wowPreview);
      updateState((prev) => ({
        ...prev,
        stageGoals: res.stageGoals,
        defaultStageProcedures: res.defaultStageProcedures,
        defaultWowVersionNames: res.defaultWowVersionNames,
        portfolios: res.portfolios,
        journeyLabs: res.journeyLabs,
        domains: res.domains,
        squads: res.squads,
        approachVersions: res.approachVersions,
      }));
      closeDrawer();
      showToast(
        `Imported Ways of Working & Stage Goals: ${res.updated} updated${res.skipped ? `, ${res.skipped} skipped` : ''}.`
      );
    }
  };

  return (
    <div
      className="drawer"
      role="dialog"
      aria-label={meta.title}
      style={{ width: 'min(820px, 100vw)' }}
    >
      <div className="drawer-header">
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)' }}>
            {meta.kicker}
          </div>
          <h3 data-testid="drawer-title" style={{ margin: '3px 0 0', fontSize: 17 }}>
            {meta.title}
          </h3>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={closeDrawer}>
          ✕ Close
        </button>
      </div>

      <div className="drawer-body">
        <div className="stack">
          {isSomDual && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, color: 'var(--text-soft)', fontWeight: 600 }}>CSV Dataset:</span>
              <div className="seg">
                <button
                  type="button"
                  className={section === 'roster' ? 'active' : ''}
                  onClick={() => switchSomSection('roster')}
                >
                  🏛️ Team Roster &amp; Deviations
                </button>
                <button
                  type="button"
                  className={section === 'blueprints' ? 'active' : ''}
                  onClick={() => switchSomSection('blueprints')}
                >
                  📐 Default Role Blueprints
                </button>
              </div>
            </div>
          )}

          <div className="sop-box">
            <h4>1. Export Current Template, Upload CSV File, or Paste CSV</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', marginBottom: 0 }}>
                📄 Choose .csv File
                <input
                  id="configCsvFileInput"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />
              </label>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleDownloadTemplate}
              >
                📤 Download Current as CSV Template
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLoadCurrentIntoEditor}
              >
                📋 Load Current Data into Editor
              </button>
              {csvFileName && <span className="badge badge-standard">{csvFileName}</span>}
              {csvText && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setCsvText('');
                    setCsvFileName('');
                    setCsvHeaders([]);
                    setCsvRows([]);
                    setMapping({});
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label htmlFor="configCsvTextarea">Raw CSV Content (Header row required)</label>
              <textarea
                id="configCsvTextarea"
                rows={5}
                value={csvText}
                onChange={(e) => loadCsvContent(e.target.value)}
                placeholder="Paste CSV here, choose a .csv file, or click 'Load Current Data into Editor' to edit and re-import..."
                style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}
              />
            </div>
          </div>

          {csvHeaders.length > 0 && (
            <div className="sop-box">
              <h4>2. Map CSV Columns to PDLC Compass Fields</h4>
              {meta.supportsAppend && (
                <div className="form-field" style={{ maxWidth: 360, marginBottom: 12 }}>
                  <label htmlFor="configCsvImportMode">Import Mode</label>
                  <select
                    id="configCsvImportMode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'upsert' | 'append')}
                  >
                    <option value="upsert">Upsert (Update existing + create new)</option>
                    <option value="append">Append New Only (Skip existing)</option>
                  </select>
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                {fields.map((f) => (
                  <div key={f.field} className="form-field" style={{ marginBottom: 0 }}>
                    <label htmlFor={`cfgCsvMap_${f.field}`}>
                      {f.label}
                      {f.required ? ' *' : ''}
                    </label>
                    <select
                      id={`cfgCsvMap_${f.field}`}
                      aria-label={`Map ${f.label}`}
                      value={mapping[f.field] || ''}
                      onChange={(e) => setMapping((prev) => ({ ...prev, [f.field]: e.target.value }))}
                    >
                      <option value="">— Do Not Map —</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                    <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{f.hint}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {summary.total > 0 && (
            <div className="sop-box">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <h4 style={{ margin: 0 }}>3. Import Preview ({summary.total} rows)</h4>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {summary.createCount > 0 && <RagBadge rag="green" label={`${summary.createCount} New`} />}
                  {summary.updateCount > 0 && <RagBadge rag="amber" label={`${summary.updateCount} Update`} />}
                  {summary.errorCount > 0 && <RagBadge rag="red" label={`${summary.errorCount} Error`} />}
                </div>
              </div>

              <div className="table-wrap" style={{ maxHeight: 250, overflowY: 'auto' }}>
                <table data-testid="csv-preview-table">
                  {section === 'org' && (
                    <>
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Level</th>
                          <th>Team Name</th>
                          <th>Parent</th>
                          <th>Size</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orgPreview.map((r) => {
                          const isSkip = !r.error && mode === 'append' && !!r.existingUnitId;
                          return (
                            <tr key={r.rowNumber}>
                              <td className="mono">{r.rowNumber}</td>
                              <td>{r.level ? <LevelTag level={r.level} /> : '—'}</td>
                              <td><strong>{r.teamName || '—'}</strong></td>
                              <td>{r.parentName || '—'}</td>
                              <td>{r.level === 'squad' ? r.squadSize ?? 7 : '—'}</td>
                              <td>
                                {r.error ? (
                                  <RagBadge rag="red" label={r.error} />
                                ) : isSkip ? (
                                  <span className="badge badge-standard">Skip</span>
                                ) : r.existingUnitId ? (
                                  <RagBadge rag="amber" label="Update" />
                                ) : (
                                  <RagBadge rag="green" label="Create" />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </>
                  )}

                  {section === 'blueprints' && (
                    <>
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Level</th>
                          <th>Role Name</th>
                          <th>Short</th>
                          <th>PMO</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bpPreview.map((r) => {
                          const isSkip = !r.error && mode === 'append' && !!r.existingRoleId;
                          return (
                            <tr key={r.rowNumber}>
                              <td className="mono">{r.rowNumber}</td>
                              <td>{r.level ? <LevelTag level={r.level} /> : '—'}</td>
                              <td><strong>{r.roleName || '—'}</strong></td>
                              <td className="mono">{r.shortLabel || '—'}</td>
                              <td>{r.isPmo ? 'Yes' : 'No'}</td>
                              <td>
                                {r.error ? (
                                  <RagBadge rag="red" label={r.error} />
                                ) : isSkip ? (
                                  <span className="badge badge-standard">Skip</span>
                                ) : r.existingRoleId ? (
                                  <RagBadge rag="amber" label="Update" />
                                ) : (
                                  <RagBadge rag="green" label="Create" />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </>
                  )}

                  {section === 'roster' && (
                    <>
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Team</th>
                          <th>Type</th>
                          <th>Role</th>
                          <th>Assigned</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rosterPreview.map((r) => {
                          const isSkip = !r.error && mode === 'append' && r.isUpdate;
                          return (
                            <tr key={r.rowNumber}>
                              <td className="mono">{r.rowNumber}</td>
                              <td>
                                {r.level && <LevelTag level={r.level} />} {r.teamName || '—'}
                              </td>
                              <td>
                                <span className={`badge ${r.entryType === 'deviation' ? 'badge-custom' : 'badge-standard'}`}>
                                  {r.entryType === 'deviation' ? 'Deviation' : 'Blueprint'}
                                </span>
                              </td>
                              <td><strong>{r.roleName || '—'}</strong></td>
                              <td>{r.assignedPerson || 'Vacant'}</td>
                              <td>
                                {r.error ? (
                                  <RagBadge rag="red" label={r.error} />
                                ) : isSkip ? (
                                  <span className="badge badge-standard">Skip</span>
                                ) : r.isUpdate ? (
                                  <RagBadge rag="amber" label="Update" />
                                ) : (
                                  <RagBadge rag="green" label="Create" />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </>
                  )}

                  {section === 'goals' && (
                    <>
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Quarter</th>
                          <th>Team</th>
                          <th>Code</th>
                          <th>Goal Name</th>
                          <th>Target / Min</th>
                          <th>Parent</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {goalsPreview.map((r) => {
                          const isSkip = !r.error && mode === 'append' && !!r.existingKpiId;
                          return (
                            <tr key={r.rowNumber}>
                              <td className="mono">{r.rowNumber}</td>
                              <td className="mono">{r.quarter}</td>
                              <td>
                                {r.level && <LevelTag level={r.level} />} {r.teamName || '—'}
                              </td>
                              <td className="mono" style={{ fontWeight: 700 }}>{r.code || '—'}</td>
                              <td>{r.name || '—'}</td>
                              <td className="mono">
                                {r.goal} / {r.minExpected} {r.unit}
                              </td>
                              <td className="mono">{r.parentGoalCode || '—'}</td>
                              <td>
                                {r.error ? (
                                  <RagBadge rag="red" label={r.error} />
                                ) : isSkip ? (
                                  <span className="badge badge-standard">Skip</span>
                                ) : r.existingKpiId ? (
                                  <RagBadge rag="amber" label="Update" />
                                ) : (
                                  <RagBadge rag="green" label="Create" />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </>
                  )}

                  {section === 'wow' && (
                    <>
                      <thead>
                        <tr>
                          <th>Row</th>
                          <th>Target</th>
                          <th>Stage</th>
                          <th>Procedure / Goal</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {wowPreview.map((r) => (
                          <tr key={r.rowNumber}>
                            <td className="mono">{r.rowNumber}</td>
                            <td>
                              {r.level && <LevelTag level={r.level} />} {r.targetLabel}
                            </td>
                            <td>
                              <span className="badge badge-standard">{r.stageId ? r.stageId.toUpperCase() : '—'}</span>
                            </td>
                            <td style={{ fontSize: 11.5 }}>
                              {r.procedureName && <div><strong>{r.procedureName}</strong></div>}
                              {r.stageGoal && <div style={{ color: 'var(--text-soft)' }}>{r.stageGoal}</div>}
                            </td>
                            <td>
                              {r.error ? (
                                <RagBadge rag="red" label={r.error} />
                              ) : (
                                <RagBadge rag="amber" label="Update" />
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </>
                  )}
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="drawer-footer">
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={summary.importable === 0}
          onClick={runImport}
        >
          Import {summary.importable} {meta.itemNoun}
          {summary.importable === 1 ? '' : 's'}
        </button>
      </div>
    </div>
  );
};
