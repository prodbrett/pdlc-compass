import type {
  AppState,
  ApproachVersion,
  BaseOrgUnit,
  BlueprintRole,
  DeviationStatus,
  Domain,
  JourneyLab,
  NonBlueprintRole,
  OrgLevel,
  Portfolio,
  QuarterlyKpiItem,
  QuarterlyKpiRecord,
  RaciValue,
  Squad,
  StageId,
  StageProcedure,
} from '@/types/pdlc';
import { LEVEL_INFO, SOPS, STAGES } from '@/data/framework';
import {
  getBlueprintRoles,
  getDefaultWowUnit,
  getDomainsForScope,
  getEffectiveRolesForUnit,
  getLabsForPortfolio,
  getLineageFor,
  getParentPortfolioPmo,
  getSquadsForScope,
  getStageProcedure,
  getUnitsForLevel,
} from '@/domain/orgHelpers';
import { ensureKpiRecord, findKpiById } from '@/domain/kpiEngine';
import { getScopedDeliveryWorkItemSet } from '@/domain/workItemEngine';
import { validateNamedVersion } from '@/domain/qualityModel';

export type ConfigCsvSection = 'org' | 'blueprints' | 'roster' | 'goals' | 'wow';

export interface CsvFieldMeta<F extends string> {
  field: F;
  label: string;
  required?: boolean;
  hint: string;
}

const ORG_LEVELS: OrgLevel[] = ['portfolio', 'lab', 'domain', 'squad'];

/** RFC-4180 CSV cell escaping */
export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Serialize headers + rows to RFC-4180 CSV string */
export function serializeCsv(
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>
): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  rows.forEach((row) => {
    lines.push(row.map(escapeCsvCell).join(','));
  });
  return lines.join('\n');
}

/** Trigger browser CSV download safely (compatible with jsdom tests) */
export function downloadCsvFile(csvContent: string, filename: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  if (typeof navigator === 'undefined' || !/jsdom/i.test(navigator.userAgent)) {
    a.click();
  }
  a.remove();
  URL.revokeObjectURL(url);
}

export function normalizeOrgLevel(raw: string): OrgLevel | null {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'portfolio' || s.startsWith('port') || s === 'pf') return 'portfolio';
  if (s === 'lab' || s.includes('journey') || s.includes('lab') || s.includes('business epic')) return 'lab';
  if (s === 'domain' || s.startsWith('dom') || s.includes('capabil')) return 'domain';
  if (s === 'squad' || s.startsWith('sq') || s.includes('feat')) return 'squad';
  return null;
}

export function normalizeStageId(raw: string): StageId | null {
  const s = (raw || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (!s) return null;
  if (s === 'intake') return 'intake';
  if (s === 'backlog') return 'backlog';
  if (s === 'ideate' || s === 'ideation') return 'ideate';
  if (s === 'ready') return 'ready';
  if (s === 'in_progress' || s === 'inprogress' || s === 'progress') return 'in_progress';
  if (s === 'done') return 'done';
  if (s === 'released' || s === 'release') return 'released';
  return null;
}

function findHeader(headers: string[], patterns: RegExp[]): string {
  for (const pat of patterns) {
    const match = headers.find((h) => pat.test(h.trim()));
    if (match) return match;
  }
  return '';
}

function getScopedTargets(state: AppState): Array<{ level: OrgLevel; unit: BaseOrgUnit }> {
  const s = state.scope;
  const scopedPfs = s.portfolioId === 'all' ? state.portfolios : state.portfolios.filter((p) => p.id === s.portfolioId);
  const scopedLabs =
    s.labId !== 'all' ? state.journeyLabs.filter((l) => l.id === s.labId) : getLabsForPortfolio(state, s.portfolioId);
  const scopedDoms =
    s.domainId !== 'all'
      ? state.domains.filter((d) => d.id === s.domainId)
      : getDomainsForScope(state, s.portfolioId, s.labId);
  const scopedSqs =
    s.squadId !== 'all'
      ? state.squads.filter((sq) => sq.id === s.squadId)
      : getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);

  return [
    ...scopedPfs.map((unit) => ({ level: 'portfolio' as const, unit })),
    ...scopedLabs.map((unit) => ({ level: 'lab' as const, unit })),
    ...scopedDoms.map((unit) => ({ level: 'domain' as const, unit })),
    ...scopedSqs.map((unit) => ({ level: 'squad' as const, unit })),
  ];
}

function findUnitByNameOrId(state: AppState, level: OrgLevel, query: string): BaseOrgUnit | null {
  const q = (query || '').trim().toLowerCase();
  if (!q) return null;
  const units = getUnitsForLevel(state, level);
  return (
    units.find((u) => u.id.toLowerCase() === q) ||
    units.find((u) => u.name.toLowerCase() === q) ||
    units.find((u) => u.name.toLowerCase().includes(q)) ||
    null
  );
}

/* ============================================================================
 * 1. DELIVERABLES (JIRA-COMPATIBLE TEMPLATE EXPORT)
 * ========================================================================== */

export function exportDeliverablesCsv(state: AppState, scopedOnly = true): string {
  const scopedSet = scopedOnly ? getScopedDeliveryWorkItemSet(state) : null;
  const byId = new Map(state.workItems.map((w) => [w.id, w]));
  const levelRank: Record<OrgLevel, number> = { portfolio: 0, lab: 1, domain: 2, squad: 3 };
  const items = state.workItems
    .filter((w) => (!scopedSet ? true : scopedSet.has(w.id)))
    .slice()
    .sort((a, b) => levelRank[a.level] - levelRank[b.level] || a.key.localeCompare(b.key));

  const headers = [
    'Issue key',
    'Summary',
    'Issue Type',
    'Status',
    'Parent key',
    'Owning Team',
    'Target start',
    'Target end',
    'Due date',
    'Resolved',
    'Outcome',
    'Lessons',
  ];

  const rows = items.map((w) => {
    const parent = w.parentWorkItemId ? byId.get(w.parentWorkItemId) : null;
    const unit = getUnitsForLevel(state, w.level).find((u) => u.id === w.unitId);
    const stageLabel = STAGES.find((s) => s.id === w.currentStage)?.label || w.currentStage;
    return [
      w.key,
      w.title,
      LEVEL_INFO[w.level].jiraType,
      stageLabel,
      parent?.key || '',
      unit?.name || w.unitId,
      w.targetStart || '',
      w.targetEnd || '',
      w.dueDate || '',
      w.resolutionDate || '',
      w.outcome || '',
      w.lessons || '',
    ];
  });

  return serializeCsv(headers, rows);
}

/* ============================================================================
 * 2. ORGANIZATION STRUCTURE CSV EXPORT / IMPORT
 * ========================================================================== */

export type OrgCsvField = 'level' | 'teamId' | 'teamName' | 'parentName' | 'squadSize' | 'sponsor';
export type OrgCsvMapping = Record<OrgCsvField, string>;

export const ORG_CSV_FIELDS: CsvFieldMeta<OrgCsvField>[] = [
  { field: 'level', label: 'Org Level', required: true, hint: 'Portfolio, Journey Lab, Domain, or Squad' },
  { field: 'teamName', label: 'Team Name', required: true, hint: 'Display name of the org unit' },
  { field: 'teamId', label: 'Team ID', hint: 'Optional stable ID (used to rename existing units on upsert)' },
  { field: 'parentName', label: 'Parent Team', hint: 'Required for Journey Lab, Domain, and Squad (Name or ID)' },
  { field: 'squadSize', label: 'Squad Size', hint: 'Headcount for Squad rows (defaults to 7)' },
  { field: 'sponsor', label: 'Executive Sponsor', hint: 'Optional sponsor name for Portfolio rows' },
];

export function exportOrgStructureCsv(state: AppState): string {
  const targets = getScopedTargets(state);
  const headers = ['Level', 'Team ID', 'Team Name', 'Parent Team', 'Squad Size', 'Sponsor'];
  const rows = targets.map(({ level, unit }) => {
    const lin = getLineageFor(state, level, unit);
    const parentName =
      level === 'lab'
        ? lin.portfolio?.name || ''
        : level === 'domain'
          ? lin.lab?.name || ''
          : level === 'squad'
            ? lin.domain?.name || ''
            : '';
    const squadSize = level === 'squad' ? (unit as Squad).size : '';
    const sponsor = level === 'portfolio' ? (unit as Portfolio).sponsor || '' : '';
    return [LEVEL_INFO[level].label, unit.id, unit.name, parentName, squadSize, sponsor];
  });
  return serializeCsv(headers, rows);
}

export function suggestOrgColumnMapping(headers: string[]): OrgCsvMapping {
  return {
    level: findHeader(headers, [/^level$/i, /^org\s*level$/i, /^tier$/i, /^type$/i]),
    teamId: findHeader(headers, [/^team\s*id$/i, /^unit\s*id$/i, /^id$/i]),
    teamName: findHeader(headers, [/^team\s*name$/i, /^name$/i, /^unit\s*name$/i, /^team$/i]),
    parentName: findHeader(headers, [/^parent\s*team$/i, /^parent\s*name$/i, /^parent$/i, /^parent\s*id$/i]),
    squadSize: findHeader(headers, [/^squad\s*size$/i, /^size$/i, /^headcount$/i, /^people$/i]),
    sponsor: findHeader(headers, [/^sponsor$/i, /^executive\s*sponsor$/i]),
  };
}

export interface OrgImportPreviewRow {
  rowNumber: number;
  level: OrgLevel | null;
  teamId: string;
  teamName: string;
  parentName: string;
  squadSize: number | null;
  sponsor: string;
  existingUnitId: string | null;
  error: string | null;
}

export function buildOrgImportPreview(
  state: AppState,
  rows: Record<string, string>[],
  mapping: OrgCsvMapping
): OrgImportPreviewRow[] {
  // Collect all names/ids that will exist per level (existing + CSV) to validate parent references
  const knownPerLevel: Record<OrgLevel, Set<string>> = {
    portfolio: new Set(state.portfolios.flatMap((u) => [u.id.toLowerCase(), u.name.toLowerCase()])),
    lab: new Set(state.journeyLabs.flatMap((u) => [u.id.toLowerCase(), u.name.toLowerCase()])),
    domain: new Set(state.domains.flatMap((u) => [u.id.toLowerCase(), u.name.toLowerCase()])),
    squad: new Set(state.squads.flatMap((u) => [u.id.toLowerCase(), u.name.toLowerCase()])),
  };

  rows.forEach((row) => {
    const lv = normalizeOrgLevel(mapping.level ? row[mapping.level] || '' : '');
    const nm = (mapping.teamName ? row[mapping.teamName] || '' : '').trim();
    const id = (mapping.teamId ? row[mapping.teamId] || '' : '').trim();
    if (lv && nm) {
      knownPerLevel[lv].add(nm.toLowerCase());
      if (id) knownPerLevel[lv].add(id.toLowerCase());
    }
  });

  const parentLevelOf: Record<OrgLevel, OrgLevel | null> = {
    portfolio: null,
    lab: 'portfolio',
    domain: 'lab',
    squad: 'domain',
  };

  return rows.map((row, idx) => {
    const get = (f: OrgCsvField) => (mapping[f] ? (row[mapping[f]] || '').trim() : '');
    const level = normalizeOrgLevel(get('level'));
    const teamId = get('teamId');
    const teamName = get('teamName');
    const parentName = get('parentName');
    const sizeRaw = get('squadSize');
    const parsedSize = sizeRaw ? parseInt(sizeRaw, 10) : NaN;
    const squadSize = !Number.isNaN(parsedSize) && parsedSize > 0 ? parsedSize : null;
    const sponsor = get('sponsor');

    let existingUnitId: string | null = null;
    if (level) {
      const units = getUnitsForLevel(state, level);
      const byId = teamId ? units.find((u) => u.id.toLowerCase() === teamId.toLowerCase()) : undefined;
      const byName = teamName ? units.find((u) => u.name.toLowerCase() === teamName.toLowerCase()) : undefined;
      existingUnitId = (byId || byName)?.id || null;
    }

    let error: string | null = null;
    if (!level) error = 'Invalid or missing Org Level';
    else if (!teamName) error = 'Missing Team Name';
    else {
      const pLv = parentLevelOf[level];
      if (pLv) {
        if (!parentName) {
          error = `Missing Parent ${LEVEL_INFO[pLv].label}`;
        } else if (!knownPerLevel[pLv].has(parentName.toLowerCase())) {
          error = `Parent ${LEVEL_INFO[pLv].label} "${parentName}" not found`;
        }
      }
    }

    return {
      rowNumber: idx + 2,
      level,
      teamId,
      teamName,
      parentName,
      squadSize,
      sponsor,
      existingUnitId,
      error,
    };
  });
}

export function applyOrgCsvImport(
  state: AppState,
  previewRows: OrgImportPreviewRow[],
  mode: 'upsert' | 'append' = 'upsert'
): {
  portfolios: Portfolio[];
  journeyLabs: JourneyLab[];
  domains: Domain[];
  squads: Squad[];
  created: number;
  updated: number;
  skipped: number;
} {
  const portfolios = state.portfolios.map((p) => ({ ...p }));
  const journeyLabs = state.journeyLabs.map((l) => ({ ...l }));
  const domains = state.domains.map((d) => ({ ...d }));
  const squads = state.squads.map((s) => ({ ...s }));

  const valid = previewRows.filter((r): r is OrgImportPreviewRow & { level: OrgLevel } => !r.error && !!r.level);
  let skipped = previewRows.length - valid.length;
  let created = 0;
  let updated = 0;

  const findIn = <T extends BaseOrgUnit>(arr: T[], idQuery: string, nameQuery: string): T | undefined => {
    if (idQuery) {
      const byId = arr.find((u) => u.id.toLowerCase() === idQuery.toLowerCase());
      if (byId) return byId;
    }
    if (nameQuery) {
      return arr.find((u) => u.name.toLowerCase() === nameQuery.toLowerCase());
    }
    return undefined;
  };

  const resolveParentId = <T extends BaseOrgUnit>(arr: T[], parentQuery: string): string | null => {
    const q = parentQuery.trim().toLowerCase();
    const match = arr.find((u) => u.id.toLowerCase() === q || u.name.toLowerCase() === q);
    return match?.id || null;
  };

  // Process top-down: portfolio -> lab -> domain -> squad
  ORG_LEVELS.forEach((lv) => {
    valid
      .filter((r) => r.level === lv)
      .forEach((r, idx) => {
        if (lv === 'portfolio') {
          const existing = findIn(portfolios, r.teamId, r.teamName);
          if (existing) {
            if (mode === 'append') {
              skipped += 1;
              return;
            }
            existing.name = r.teamName;
            if (r.sponsor) existing.sponsor = r.sponsor;
            updated += 1;
            return;
          }
          portfolios.push({
            id: r.teamId || `pf_csv_${Date.now()}_${idx}`,
            name: r.teamName,
            sponsor: r.sponsor || undefined,
            blueprintAssignments: {},
            nonBlueprintRoles: [],
          });
          created += 1;
        } else if (lv === 'lab') {
          const pfId = resolveParentId(portfolios, r.parentName);
          if (!pfId) {
            skipped += 1;
            return;
          }
          const existing = findIn(journeyLabs, r.teamId, r.teamName);
          if (existing) {
            if (mode === 'append') {
              skipped += 1;
              return;
            }
            existing.name = r.teamName;
            existing.portfolioId = pfId;
            updated += 1;
            return;
          }
          journeyLabs.push({
            id: r.teamId || `lab_csv_${Date.now()}_${idx}`,
            portfolioId: pfId,
            name: r.teamName,
            blueprintAssignments: {},
            nonBlueprintRoles: [],
          });
          created += 1;
        } else if (lv === 'domain') {
          const labId = resolveParentId(journeyLabs, r.parentName);
          if (!labId) {
            skipped += 1;
            return;
          }
          const existing = findIn(domains, r.teamId, r.teamName);
          if (existing) {
            if (mode === 'append') {
              skipped += 1;
              return;
            }
            existing.name = r.teamName;
            existing.labId = labId;
            updated += 1;
            return;
          }
          domains.push({
            id: r.teamId || `dom_csv_${Date.now()}_${idx}`,
            labId,
            name: r.teamName,
            blueprintAssignments: {},
            nonBlueprintRoles: [],
          });
          created += 1;
        } else {
          const domId = resolveParentId(domains, r.parentName);
          if (!domId) {
            skipped += 1;
            return;
          }
          const existing = findIn(squads, r.teamId, r.teamName);
          if (existing) {
            if (mode === 'append') {
              skipped += 1;
              return;
            }
            existing.name = r.teamName;
            existing.domainId = domId;
            if (r.squadSize !== null) existing.size = r.squadSize;
            updated += 1;
            return;
          }
          squads.push({
            id: r.teamId || `sq_csv_${Date.now()}_${idx}`,
            domainId: domId,
            name: r.teamName,
            size: r.squadSize ?? 7,
            blueprintAssignments: {},
            nonBlueprintRoles: [],
          });
          created += 1;
        }
      });
  });

  return { portfolios, journeyLabs, domains, squads, created, updated, skipped };
}

/* ============================================================================
 * 3A. DEFAULT ROLE BLUEPRINTS CSV EXPORT / IMPORT
 * ========================================================================== */

export type BlueprintCsvField = 'level' | 'roleId' | 'roleName' | 'shortLabel' | 'isPmo';
export type BlueprintCsvMapping = Record<BlueprintCsvField, string>;

export const BLUEPRINT_CSV_FIELDS: CsvFieldMeta<BlueprintCsvField>[] = [
  { field: 'level', label: 'Org Level', required: true, hint: 'Portfolio, Journey Lab, Domain, or Squad' },
  { field: 'roleName', label: 'Role Name', required: true, hint: 'Full standard role title' },
  { field: 'shortLabel', label: 'Short Label', hint: 'Compact column label for RACI tables' },
  { field: 'roleId', label: 'Role ID', hint: 'Optional stable role ID (used to rename existing roles)' },
  { field: 'isPmo', label: 'PMO Governance Role', hint: 'Yes / No (Portfolio PMO governance flag)' },
];

export function exportBlueprintsCsv(state: AppState): string {
  const headers = ['Level', 'Role ID', 'Role Name', 'Short Label', 'Is PMO'];
  const rows: Array<Array<string>> = [];
  ORG_LEVELS.forEach((lv) => {
    getBlueprintRoles(state, lv).forEach((r) => {
      rows.push([LEVEL_INFO[lv].label, r.id, r.name, r.short, r.isPmo ? 'Yes' : 'No']);
    });
  });
  return serializeCsv(headers, rows);
}

export function suggestBlueprintColumnMapping(headers: string[]): BlueprintCsvMapping {
  return {
    level: findHeader(headers, [/^level$/i, /^org\s*level$/i, /^tier$/i]),
    roleId: findHeader(headers, [/^role\s*id$/i, /^id$/i]),
    roleName: findHeader(headers, [/^role\s*name$/i, /^role$/i, /^name$/i, /^title$/i]),
    shortLabel: findHeader(headers, [/^short\s*label$/i, /^short$/i, /^abbrev/i, /^code$/i]),
    isPmo: findHeader(headers, [/^is\s*pmo$/i, /^pmo/i]),
  };
}

export interface BlueprintImportPreviewRow {
  rowNumber: number;
  level: OrgLevel | null;
  roleId: string;
  roleName: string;
  shortLabel: string;
  isPmo: boolean;
  existingRoleId: string | null;
  error: string | null;
}

export function buildBlueprintImportPreview(
  state: AppState,
  rows: Record<string, string>[],
  mapping: BlueprintCsvMapping
): BlueprintImportPreviewRow[] {
  return rows.map((row, idx) => {
    const get = (f: BlueprintCsvField) => (mapping[f] ? (row[mapping[f]] || '').trim() : '');
    const level = normalizeOrgLevel(get('level'));
    const roleId = get('roleId');
    const roleName = get('roleName');
    const shortLabel = get('shortLabel') || roleName.slice(0, 14);
    const pmoRaw = get('isPmo').toLowerCase();
    const isPmo = pmoRaw === 'yes' || pmoRaw === 'true' || pmoRaw === '1';

    let existingRoleId: string | null = null;
    if (level) {
      const list = getBlueprintRoles(state, level);
      const found =
        (roleId ? list.find((r) => r.id.toLowerCase() === roleId.toLowerCase()) : undefined) ||
        (roleName ? list.find((r) => r.name.toLowerCase() === roleName.toLowerCase()) : undefined);
      existingRoleId = found?.id || null;
    }

    let error: string | null = null;
    if (!level) error = 'Invalid or missing Org Level';
    else if (!roleName) error = 'Missing Role Name';

    return {
      rowNumber: idx + 2,
      level,
      roleId,
      roleName,
      shortLabel,
      isPmo,
      existingRoleId,
      error,
    };
  });
}

export function applyBlueprintCsvImport(
  state: AppState,
  previewRows: BlueprintImportPreviewRow[],
  mode: 'upsert' | 'append' = 'upsert'
): { blueprintRoles: Record<OrgLevel, BlueprintRole[]>; created: number; updated: number; skipped: number } {
  const next: Record<OrgLevel, BlueprintRole[]> = {
    portfolio: getBlueprintRoles(state, 'portfolio').map((r) => ({ ...r })),
    lab: getBlueprintRoles(state, 'lab').map((r) => ({ ...r })),
    domain: getBlueprintRoles(state, 'domain').map((r) => ({ ...r })),
    squad: getBlueprintRoles(state, 'squad').map((r) => ({ ...r })),
  };

  let created = 0;
  let updated = 0;
  let skipped = 0;

  previewRows.forEach((r, idx) => {
    if (r.error || !r.level) {
      skipped += 1;
      return;
    }
    const list = next[r.level];
    const existing =
      (r.roleId ? list.find((x) => x.id.toLowerCase() === r.roleId.toLowerCase()) : undefined) ||
      list.find((x) => x.name.toLowerCase() === r.roleName.toLowerCase());

    if (existing) {
      if (mode === 'append') {
        skipped += 1;
        return;
      }
      existing.name = r.roleName;
      existing.short = r.shortLabel || existing.short;
      if (r.isPmo) existing.isPmo = true;
      updated += 1;
      return;
    }

    const slug = r.roleName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 18);
    list.push({
      id: r.roleId || `${r.level}_bp_${slug || Date.now()}_${idx}`,
      name: r.roleName,
      short: r.shortLabel || r.roleName.slice(0, 14),
      ...(r.isPmo ? { isPmo: true } : {}),
    });
    created += 1;
  });

  return { blueprintRoles: next, created, updated, skipped };
}

/* ============================================================================
 * 3B. TEAM ROLE ROSTER & DEVIATIONS CSV EXPORT / IMPORT
 * ========================================================================== */

export type RosterCsvField =
  | 'level'
  | 'teamName'
  | 'entryType'
  | 'roleId'
  | 'roleName'
  | 'assignedPerson'
  | 'status'
  | 'justification'
  | 'pmoNote';
export type RosterCsvMapping = Record<RosterCsvField, string>;

export const ROSTER_CSV_FIELDS: CsvFieldMeta<RosterCsvField>[] = [
  { field: 'level', label: 'Org Level', required: true, hint: 'Portfolio, Journey Lab, Domain, or Squad' },
  { field: 'teamName', label: 'Team Name', required: true, hint: 'Existing team name or ID' },
  { field: 'entryType', label: 'Entry Type', hint: 'Blueprint or Deviation (auto-inferred if blank)' },
  { field: 'roleName', label: 'Role Name', required: true, hint: 'Blueprint role name or Non-Blueprint role title' },
  { field: 'roleId', label: 'Role ID', hint: 'Optional blueprint role ID or deviation ID' },
  { field: 'assignedPerson', label: 'Assigned Person', hint: 'Person name (leave blank for Vacant)' },
  { field: 'status', label: 'Governance Status', hint: 'For Deviations: pending_pmo, escalated_coo, approved_coo, rejected' },
  { field: 'justification', label: 'Justification', hint: 'Business justification for Non-Blueprint deviations' },
  { field: 'pmoNote', label: 'PMO / Governance Note', hint: 'Optional PMO review note' },
];

export function exportRoleRosterCsv(state: AppState): string {
  const targets = getScopedTargets(state);
  const headers = [
    'Level',
    'Team Name',
    'Entry Type',
    'Role ID',
    'Role Name',
    'Assigned Person',
    'Status',
    'Justification',
    'PMO Note',
  ];
  const rows: Array<Array<string>> = [];
  targets.forEach(({ level, unit }) => {
    getBlueprintRoles(state, level).forEach((r) => {
      const val = unit.blueprintAssignments?.[r.id] || '';
      const filled = !!val.trim() && val.trim().toLowerCase() !== 'vacant';
      rows.push([
        LEVEL_INFO[level].label,
        unit.name,
        'Blueprint',
        r.id,
        r.name,
        val,
        filled ? 'Filled' : 'Vacant',
        '',
        '',
      ]);
    });
    (unit.nonBlueprintRoles || []).forEach((d) => {
      rows.push([
        LEVEL_INFO[level].label,
        unit.name,
        'Deviation',
        d.id,
        d.roleName,
        d.holder,
        d.status,
        d.justification,
        d.pmoNote || '',
      ]);
    });
  });
  return serializeCsv(headers, rows);
}

export function suggestRosterColumnMapping(headers: string[]): RosterCsvMapping {
  return {
    level: findHeader(headers, [/^level$/i, /^org\s*level$/i]),
    teamName: findHeader(headers, [/^team\s*name$/i, /^team$/i, /^unit/i]),
    entryType: findHeader(headers, [/^entry\s*type$/i, /^role\s*type$/i, /^type$/i]),
    roleId: findHeader(headers, [/^role\s*id$/i]),
    roleName: findHeader(headers, [/^role\s*name$/i, /^role$/i, /^role\s*title$/i]),
    assignedPerson: findHeader(headers, [/^assigned\s*person/i, /^assignee$/i, /^holder$/i, /^person$/i, /^name$/i]),
    status: findHeader(headers, [/^status$/i, /^governance\s*status$/i]),
    justification: findHeader(headers, [/^justification$/i, /^reason$/i]),
    pmoNote: findHeader(headers, [/^pmo\s*note$/i, /^note$/i]),
  };
}

function normalizeDeviationStatus(raw: string): DeviationStatus {
  const s = (raw || '').trim().toLowerCase();
  if (s.includes('approv')) return 'approved_coo';
  if (s.includes('escalat')) return 'escalated_coo';
  if (s.includes('reject')) return 'rejected';
  return 'pending_pmo';
}

export interface RosterImportPreviewRow {
  rowNumber: number;
  level: OrgLevel | null;
  unitId: string | null;
  teamName: string;
  entryType: 'blueprint' | 'deviation';
  roleId: string;
  roleName: string;
  assignedPerson: string;
  status: DeviationStatus;
  justification: string;
  pmoNote: string;
  isUpdate: boolean;
  error: string | null;
}

export function buildRosterImportPreview(
  state: AppState,
  rows: Record<string, string>[],
  mapping: RosterCsvMapping
): RosterImportPreviewRow[] {
  return rows.map((row, idx) => {
    const get = (f: RosterCsvField) => (mapping[f] ? (row[mapping[f]] || '').trim() : '');
    const level = normalizeOrgLevel(get('level'));
    const teamQuery = get('teamName');
    const unit = level ? findUnitByNameOrId(state, level, teamQuery) : null;
    const rawType = get('entryType').toLowerCase();
    const roleId = get('roleId');
    const roleName = get('roleName');
    const assignedPerson = get('assignedPerson');
    const status = normalizeDeviationStatus(get('status'));
    const justification = get('justification');
    const pmoNote = get('pmoNote');

    const bpRoles = level ? getBlueprintRoles(state, level) : [];
    const matchedBp = bpRoles.find(
      (r) =>
        (roleId && r.id.toLowerCase() === roleId.toLowerCase()) ||
        (roleName && (r.name.toLowerCase() === roleName.toLowerCase() || r.short.toLowerCase() === roleName.toLowerCase()))
    );

    const entryType: 'blueprint' | 'deviation' =
      rawType.includes('dev') || rawType.includes('non')
        ? 'deviation'
        : rawType.includes('blue') || rawType.includes('std')
          ? 'blueprint'
          : matchedBp
            ? 'blueprint'
            : 'deviation';

    let isUpdate = false;
    let error: string | null = null;

    if (!level) error = 'Invalid or missing Org Level';
    else if (!unit) error = `Team "${teamQuery}" not found at ${LEVEL_INFO[level].label} level`;
    else if (!roleName && !roleId) error = 'Missing Role Name or Role ID';
    else if (entryType === 'blueprint') {
      if (!matchedBp) {
        error = `Blueprint role "${roleName || roleId}" not found on ${LEVEL_INFO[level].label}`;
      } else {
        isUpdate = true;
      }
    } else {
      const existingDev = (unit.nonBlueprintRoles || []).find(
        (d) =>
          (roleId && d.id.toLowerCase() === roleId.toLowerCase()) ||
          (roleName && d.roleName.toLowerCase() === roleName.toLowerCase())
      );
      isUpdate = !!existingDev;
    }

    return {
      rowNumber: idx + 2,
      level,
      unitId: unit?.id || null,
      teamName: unit?.name || teamQuery,
      entryType,
      roleId: matchedBp?.id || roleId,
      roleName: matchedBp?.name || roleName,
      assignedPerson,
      status,
      justification,
      pmoNote,
      isUpdate,
      error,
    };
  });
}

export function applyRosterCsvImport(
  state: AppState,
  previewRows: RosterImportPreviewRow[],
  mode: 'upsert' | 'append' = 'upsert'
): {
  portfolios: Portfolio[];
  journeyLabs: JourneyLab[];
  domains: Domain[];
  squads: Squad[];
  created: number;
  updated: number;
  skipped: number;
} {
  const cloneUnits = <T extends BaseOrgUnit>(arr: T[]): T[] =>
    arr.map((u) => ({
      ...u,
      blueprintAssignments: { ...u.blueprintAssignments },
      nonBlueprintRoles: (u.nonBlueprintRoles || []).map((d) => ({ ...d })),
    }));

  const portfolios = cloneUnits(state.portfolios);
  const journeyLabs = cloneUnits(state.journeyLabs);
  const domains = cloneUnits(state.domains);
  const squads = cloneUnits(state.squads);

  const getList = (lv: OrgLevel): BaseOrgUnit[] =>
    lv === 'portfolio' ? portfolios : lv === 'lab' ? journeyLabs : lv === 'domain' ? domains : squads;

  let created = 0;
  let updated = 0;
  let skipped = 0;

  previewRows.forEach((r, idx) => {
    if (r.error || !r.level || !r.unitId) {
      skipped += 1;
      return;
    }
    const unit = getList(r.level).find((u) => u.id === r.unitId);
    if (!unit) {
      skipped += 1;
      return;
    }

    if (r.entryType === 'blueprint') {
      if (mode === 'append' && (unit.blueprintAssignments[r.roleId] || '').trim()) {
        skipped += 1;
        return;
      }
      unit.blueprintAssignments[r.roleId] = r.assignedPerson;
      updated += 1;
      return;
    }

    const existingDev = unit.nonBlueprintRoles.find(
      (d) =>
        (r.roleId && d.id.toLowerCase() === r.roleId.toLowerCase()) ||
        d.roleName.toLowerCase() === r.roleName.toLowerCase()
    );

    if (existingDev) {
      if (mode === 'append') {
        skipped += 1;
        return;
      }
      existingDev.roleName = r.roleName;
      existingDev.holder = r.assignedPerson || existingDev.holder;
      if (r.justification) existingDev.justification = r.justification;
      existingDev.status = r.status;
      if (r.pmoNote) existingDev.pmoNote = r.pmoNote;
      if (r.status === 'approved_coo' && !existingDev.cooDecisionDate) {
        existingDev.cooDecisionDate = '2026-11-19';
      }
      updated += 1;
      return;
    }

    const newDev: NonBlueprintRole = {
      id: r.roleId || `nbr_csv_${Date.now()}_${idx}`,
      roleName: r.roleName,
      holder: r.assignedPerson || 'TBD',
      justification: r.justification || 'Imported via CSV',
      status: r.status,
      pmoNote: r.pmoNote || `Submitted to ${getParentPortfolioPmo(state, r.level, unit)} via CSV`,
      cooDecisionDate: r.status === 'approved_coo' ? '2026-11-19' : null,
    };
    unit.nonBlueprintRoles.push(newDev);
    created += 1;
  });

  return { portfolios, journeyLabs, domains, squads, created, updated, skipped };
}

/* ============================================================================
 * 4. QUARTERLY GOALS & ALIGNMENT CSV EXPORT / IMPORT
 * ========================================================================== */

export type GoalsCsvField =
  | 'quarter'
  | 'level'
  | 'teamName'
  | 'code'
  | 'name'
  | 'unit'
  | 'direction'
  | 'goal'
  | 'minExpected'
  | 'parentGoalCode'
  | 'actual'
  | 'docUrl';
export type GoalsCsvMapping = Record<GoalsCsvField, string>;

export const GOALS_CSV_FIELDS: CsvFieldMeta<GoalsCsvField>[] = [
  { field: 'quarter', label: 'Quarter', hint: 'e.g., Q4 2026 (defaults to active planning quarter)' },
  { field: 'level', label: 'Org Level', required: true, hint: 'Portfolio, Journey Lab, Domain, or Squad' },
  { field: 'teamName', label: 'Team Name', required: true, hint: 'Existing owning team name or ID' },
  { field: 'code', label: 'Goal Code', required: true, hint: 'Short identifier e.g., TTM, TTE, REV-CONV' },
  { field: 'name', label: 'Goal Name', required: true, hint: 'Descriptive quarterly goal title' },
  { field: 'goal', label: 'Goal Target', required: true, hint: 'Numeric aspirational target' },
  { field: 'minExpected', label: 'Min Expected', hint: 'Numeric minimum threshold (defaults to Goal)' },
  { field: 'unit', label: 'Unit', hint: 'e.g., %, days, $, pts (defaults to %)' },
  { field: 'direction', label: 'Direction', hint: 'higher or lower (defaults to higher)' },
  { field: 'parentGoalCode', label: 'Parent Goal Code', hint: 'Maps child goal to parent team goal code' },
  { field: 'actual', label: 'Actual Value', hint: 'Optional numeric actual/override (blank keeps live/unset)' },
  { field: 'docUrl', label: 'Methodology Doc URL', hint: 'Optional measurement documentation URL' },
];

export function exportQuarterlyGoalsCsv(state: AppState, quarter?: string): string {
  const q = quarter || state.activeQuarter;
  const targets = getScopedTargets(state);
  const headers = [
    'Quarter',
    'Level',
    'Team Name',
    'Goal Code',
    'Goal Name',
    'Unit',
    'Direction',
    'Goal',
    'Min Expected',
    'Parent Goal Code',
    'Actual',
    'Methodology Doc URL',
  ];
  const rows: Array<Array<string | number>> = [];

  targets.forEach(({ level, unit }) => {
    const rec = ensureKpiRecord(state, level, unit.id, q);
    rec.items.forEach((k) => {
      const parentKpi = k.parentKpiRef ? findKpiById(state, k.parentKpiRef) : null;
      rows.push([
        q,
        LEVEL_INFO[level].label,
        unit.name,
        k.code,
        k.name,
        k.unit,
        k.direction,
        k.goal,
        k.minExpected,
        parentKpi?.code || '',
        k.actual !== null && k.actual !== undefined ? k.actual : '',
        k.docUrl || '',
      ]);
    });
  });

  return serializeCsv(headers, rows);
}

export function suggestGoalsColumnMapping(headers: string[]): GoalsCsvMapping {
  return {
    quarter: findHeader(headers, [/^quarter$/i, /^planning\s*quarter$/i, /^qtr$/i]),
    level: findHeader(headers, [/^level$/i, /^org\s*level$/i]),
    teamName: findHeader(headers, [/^team\s*name$/i, /^team$/i, /^owner$/i, /^unit$/i]),
    code: findHeader(headers, [/^goal\s*code$/i, /^okr\s*code$/i, /^kpi\s*code$/i, /^code$/i]),
    name: findHeader(headers, [/^goal\s*name$/i, /^okr\s*name$/i, /^kpi\s*name$/i, /^name$/i, /^title$/i]),
    unit: findHeader(headers, [/^unit$/i, /^metric\s*unit$/i]),
    direction: findHeader(headers, [/^direction$/i, /^polarity$/i]),
    goal: findHeader(headers, [/^goal$/i, /^goal\s*target$/i, /^target$/i]),
    minExpected: findHeader(headers, [/^min\s*expected$/i, /^minimum$/i, /^min$/i]),
    parentGoalCode: findHeader(headers, [/^parent\s*goal\s*code$/i, /^parent\s*okr/i, /^parent\s*code$/i, /^parent$/i]),
    actual: findHeader(headers, [/^actual$/i, /^actual\s*value$/i, /^current\s*actual$/i]),
    docUrl: findHeader(headers, [/^methodology\s*doc\s*url$/i, /^doc\s*url$/i, /^url$/i, /^documentation$/i]),
  };
}

export interface GoalsImportPreviewRow {
  rowNumber: number;
  quarter: string;
  level: OrgLevel | null;
  unitId: string | null;
  teamName: string;
  code: string;
  name: string;
  unit: string;
  direction: 'higher' | 'lower';
  goal: number;
  minExpected: number;
  parentGoalCode: string;
  actual: number | null;
  hasActual: boolean;
  docUrl: string;
  existingKpiId: string | null;
  error: string | null;
}

export function buildGoalsImportPreview(
  state: AppState,
  rows: Record<string, string>[],
  mapping: GoalsCsvMapping,
  defaultQuarter?: string
): GoalsImportPreviewRow[] {
  const fallbackQ = defaultQuarter || state.activeQuarter;

  return rows.map((row, idx) => {
    const get = (f: GoalsCsvField) => (mapping[f] ? (row[mapping[f]] || '').trim() : '');
    const quarter = get('quarter') || fallbackQ;
    const level = normalizeOrgLevel(get('level'));
    const teamQuery = get('teamName');
    const unit = level ? findUnitByNameOrId(state, level, teamQuery) : null;
    const code = get('code').toUpperCase();
    const name = get('name');
    const metricUnit = get('unit') || '%';
    const dirRaw = get('direction').toLowerCase();
    const direction: 'higher' | 'lower' =
      dirRaw.includes('low') || dirRaw.includes('down') || dirRaw.includes('desc') || dirRaw === '<' || dirRaw === '<='
        ? 'lower'
        : 'higher';

    const goalRaw = get('goal');
    const goalNum = parseFloat(goalRaw);
    const minRaw = get('minExpected');
    const minNum = minRaw ? parseFloat(minRaw) : goalNum;
    const actualRaw = get('actual');
    const hasActual = actualRaw !== '';
    const actualNum = hasActual ? parseFloat(actualRaw) : NaN;
    const parentGoalCode = get('parentGoalCode').toUpperCase();
    const docUrl = get('docUrl');

    let existingKpiId: string | null = null;
    if (level && unit && code) {
      const rec = ensureKpiRecord(state, level, unit.id, quarter);
      const found = rec.items.find((k) => k.code.toUpperCase() === code);
      existingKpiId = found?.id || null;
    }

    let error: string | null = null;
    if (!level) error = 'Invalid or missing Org Level';
    else if (!unit) error = `Team "${teamQuery}" not found at ${LEVEL_INFO[level].label} level`;
    else if (!code) error = 'Missing Goal Code';
    else if (!name) error = 'Missing Goal Name';
    else if (Number.isNaN(goalNum)) error = 'Goal Target must be a number';
    else if (minRaw && Number.isNaN(minNum)) error = 'Min Expected must be a number';
    else if (hasActual && Number.isNaN(actualNum)) error = 'Actual Value must be a number';

    return {
      rowNumber: idx + 2,
      quarter,
      level,
      unitId: unit?.id || null,
      teamName: unit?.name || teamQuery,
      code,
      name,
      unit: metricUnit,
      direction,
      goal: Number.isNaN(goalNum) ? 0 : goalNum,
      minExpected: Number.isNaN(minNum) ? (Number.isNaN(goalNum) ? 0 : goalNum) : minNum,
      parentGoalCode,
      actual: hasActual && !Number.isNaN(actualNum) ? actualNum : null,
      hasActual,
      docUrl,
      existingKpiId,
      error,
    };
  });
}

export function applyGoalsCsvImport(
  state: AppState,
  previewRows: GoalsImportPreviewRow[],
  mode: 'upsert' | 'append' = 'upsert'
): { quarterlyKpis: QuarterlyKpiRecord[]; created: number; updated: number; skipped: number } {
  const nextRecords: QuarterlyKpiRecord[] = state.quarterlyKpis.map((r) => ({
    ...r,
    items: r.items.map((it) => ({ ...it })),
  }));

  const getOrCreateRecord = (level: OrgLevel, unitId: string, quarter: string): QuarterlyKpiRecord => {
    let rec = nextRecords.find((r) => r.ownerType === level && r.ownerId === unitId && r.quarter === quarter);
    if (!rec) {
      const base = ensureKpiRecord(state, level, unitId, quarter);
      rec = { ...base, items: base.items.map((it) => ({ ...it })) };
      nextRecords.push(rec);
    }
    return rec;
  };

  let created = 0;
  let updated = 0;
  let skipped = 0;

  const pendingParentLinks: Array<{
    quarter: string;
    level: OrgLevel;
    unitId: string;
    code: string;
    parentGoalCode: string;
  }> = [];

  previewRows.forEach((r) => {
    if (r.error || !r.level || !r.unitId) {
      skipped += 1;
      return;
    }
    const rec = getOrCreateRecord(r.level, r.unitId, r.quarter);
    const existing = rec.items.find((it) => it.code.toUpperCase() === r.code);

    if (existing) {
      if (mode === 'append') {
        skipped += 1;
        return;
      }
      existing.name = r.name;
      existing.unit = r.unit;
      existing.direction = r.direction;
      existing.goal = r.goal;
      existing.minExpected = r.minExpected;
      if (r.hasActual) existing.actual = r.actual;
      if (r.docUrl) existing.docUrl = r.docUrl;
      if (r.parentGoalCode) {
        pendingParentLinks.push({
          quarter: r.quarter,
          level: r.level,
          unitId: r.unitId,
          code: r.code,
          parentGoalCode: r.parentGoalCode,
        });
      }
      updated += 1;
      return;
    }

    const qSlug = r.quarter.replace(/\s+/g, '');
    const newItem: QuarterlyKpiItem = {
      id: `k_${r.level}_${r.unitId}_${qSlug}_${r.code}`,
      code: r.code,
      name: r.name,
      unit: r.unit,
      direction: r.direction,
      goal: r.goal,
      minExpected: r.minExpected,
      docUrl: r.docUrl || null,
      parentKpiRef: null,
      actual: r.hasActual ? r.actual : null,
    };
    rec.items.push(newItem);
    if (r.parentGoalCode) {
      pendingParentLinks.push({
        quarter: r.quarter,
        level: r.level,
        unitId: r.unitId,
        code: r.code,
        parentGoalCode: r.parentGoalCode,
      });
    }
    created += 1;
  });

  // Resolve parentGoalCode links across parent org units (including newly added parent goals)
  pendingParentLinks.forEach((link) => {
    if (link.level === 'portfolio') return;
    const unit = getUnitsForLevel(state, link.level).find((u) => u.id === link.unitId);
    if (!unit) return;
    const lin = getLineageFor(state, link.level, unit);
    const parentLevel: OrgLevel =
      link.level === 'lab' ? 'portfolio' : link.level === 'domain' ? 'lab' : 'domain';
    const parentUnit =
      link.level === 'lab' ? lin.portfolio : link.level === 'domain' ? lin.lab : lin.domain;
    if (!parentUnit) return;

    const parentRec = getOrCreateRecord(parentLevel, parentUnit.id, link.quarter);
    const parentGoal = parentRec.items.find((k) => k.code.toUpperCase() === link.parentGoalCode);
    const childRec = getOrCreateRecord(link.level, link.unitId, link.quarter);
    const childGoal = childRec.items.find((k) => k.code.toUpperCase() === link.code);
    if (parentGoal && childGoal) {
      childGoal.parentKpiRef = parentGoal.id;
    }
  });

  return { quarterlyKpis: nextRecords, created, updated, skipped };
}

/* ============================================================================
 * 5. WAYS OF WORKING & STAGE GOALS CSV EXPORT / IMPORT
 * ========================================================================== */

export type WowCsvField =
  | 'targetType'
  | 'level'
  | 'teamName'
  | 'stage'
  | 'stageGoal'
  | 'procedureName'
  | 'sopId'
  | 'docUrl'
  | 'raci'
  | 'versionName'
  | 'changeSummary';
export type WowCsvMapping = Record<WowCsvField, string>;

export const WOW_CSV_FIELDS: CsvFieldMeta<WowCsvField>[] = [
  { field: 'targetType', label: 'Target Type', hint: 'Default or Team (auto-inferred from Team Name if blank)' },
  { field: 'level', label: 'Org Level', required: true, hint: 'Portfolio, Journey Lab, Domain, or Squad' },
  { field: 'teamName', label: 'Team Name', hint: 'Required for Team targets (leave blank or "Default" for Default WoW)' },
  { field: 'stage', label: 'PDLC Stage', required: true, hint: 'INTAKE, BACKLOG, IDEATE, READY, IN PROGRESS, DONE, RELEASED' },
  { field: 'stageGoal', label: 'High-Level Stage Goal', hint: 'Updates per-level High-Level Stage Goal description' },
  { field: 'procedureName', label: 'Procedure Name', hint: 'Name of the stage procedure' },
  { field: 'sopId', label: 'SOP ID / Title', hint: 'Linked in-app SOP identifier (e.g., sop_intake_pm)' },
  { field: 'docUrl', label: 'External Doc URL', hint: 'Optional external SOP/Confluence documentation URL' },
  { field: 'raci', label: 'RACI Assignments', hint: 'Semicolon pairs e.g., Product Manager:A; Tech Lead:R (strictly 1 A)' },
  { field: 'versionName', label: 'Named Version', hint: 'Descriptive version name (never numeric-only like v1.0)' },
  { field: 'changeSummary', label: 'Change Summary', hint: 'Summary logged to Ways of Working History' },
];

function serializeRaci(state: AppState, level: OrgLevel, unit: BaseOrgUnit, raci: Record<string, RaciValue>): string {
  const roles = getEffectiveRolesForUnit(state, level, unit);
  const parts: string[] = [];
  roles.forEach((r) => {
    const v = raci[r.id];
    if (v) parts.push(`${r.name}:${v}`);
  });
  return parts.join('; ');
}

export function exportWowConfigCsv(
  state: AppState,
  selectedTarget?: { level: OrgLevel; unit: BaseOrgUnit; isDefault: boolean } | null
): string {
  const headers = [
    'Target Type',
    'Level',
    'Team Name',
    'Stage',
    'Stage Goal',
    'Procedure Name',
    'SOP ID',
    'Doc URL',
    'RACI',
    'Version Name',
    'Change Summary',
  ];
  const rows: Array<Array<string>> = [];

  const appendTargetRows = (level: OrgLevel, unit: BaseOrgUnit, isDefault: boolean) => {
    STAGES.forEach((st) => {
      const proc = getStageProcedure(state, level, unit, st.id);
      rows.push([
        isDefault ? 'Default' : 'Team',
        LEVEL_INFO[level].label,
        isDefault ? 'Default' : unit.name,
        st.code,
        state.stageGoals[level]?.[st.id] || '',
        proc.name,
        proc.sopId,
        proc.docUrl || '',
        serializeRaci(state, level, unit, proc.raci),
        unit.activeVersionName || state.defaultWowVersionNames[level] || 'Baseline Ways of Working',
        '',
      ]);
    });
  };

  if (selectedTarget) {
    appendTargetRows(selectedTarget.level, selectedTarget.unit, selectedTarget.isDefault);
  } else {
    // Export all 4 Default WoW levels plus any teams with custom stage procedures
    ORG_LEVELS.forEach((lv) => {
      appendTargetRows(lv, getDefaultWowUnit(state, lv), true);
    });
    ORG_LEVELS.forEach((lv) => {
      getUnitsForLevel(state, lv).forEach((u) => {
        if (u.stageProcedures && Object.keys(u.stageProcedures).length > 0) {
          appendTargetRows(lv, u, false);
        }
      });
    });
  }

  return serializeCsv(headers, rows);
}

export function suggestWowColumnMapping(headers: string[]): WowCsvMapping {
  return {
    targetType: findHeader(headers, [/^target\s*type$/i, /^scope\s*type$/i, /^type$/i]),
    level: findHeader(headers, [/^level$/i, /^org\s*level$/i]),
    teamName: findHeader(headers, [/^team\s*name$/i, /^team$/i, /^target$/i]),
    stage: findHeader(headers, [/^stage$/i, /^pdlc\s*stage$/i]),
    stageGoal: findHeader(headers, [/^stage\s*goal$/i, /^high[- ]level\s*stage\s*goal$/i, /^goal$/i]),
    procedureName: findHeader(headers, [/^procedure\s*name$/i, /^procedure$/i]),
    sopId: findHeader(headers, [/^sop\s*id/i, /^sop$/i]),
    docUrl: findHeader(headers, [/^doc\s*url$/i, /^documentation/i, /^url$/i]),
    raci: findHeader(headers, [/^raci/i]),
    versionName: findHeader(headers, [/^version\s*name$/i, /^named\s*version$/i, /^version$/i]),
    changeSummary: findHeader(headers, [/^change\s*summary$/i, /^summary$/i]),
  };
}

function parseRaciCell(
  state: AppState,
  level: OrgLevel,
  unit: BaseOrgUnit,
  raw: string
): { raci: Record<string, RaciValue>; error: string | null } {
  const roles = getEffectiveRolesForUnit(state, level, unit);
  const raci: Record<string, RaciValue> = {};
  const entries = raw
    .split(/[;|]/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const entry of entries) {
    const colonIdx = entry.lastIndexOf(':');
    if (colonIdx <= 0) {
      return { raci, error: `Invalid RACI entry "${entry}" (use Role:A; Role2:R)` };
    }
    const roleQuery = entry.slice(0, colonIdx).trim().toLowerCase();
    const val = entry.slice(colonIdx + 1).trim().toUpperCase();
    if (!['A', 'R', 'C', 'I'].includes(val)) {
      return { raci, error: `Invalid RACI code "${val}" (must be A, R, C, or I)` };
    }
    const matchedRole = roles.find(
      (r) =>
        r.id.toLowerCase() === roleQuery ||
        r.name.toLowerCase() === roleQuery ||
        r.short.toLowerCase() === roleQuery
    );
    if (!matchedRole) {
      return { raci, error: `Unknown role "${entry.slice(0, colonIdx).trim()}" for ${LEVEL_INFO[level].label}` };
    }
    raci[matchedRole.id] = val as RaciValue;
  }

  const accountableCount = Object.values(raci).filter((v) => v === 'A').length;
  if (accountableCount !== 1) {
    return { raci, error: `RACI must have strictly 1 Accountable (A) (found ${accountableCount})` };
  }
  return { raci, error: null };
}

function resolveSopId(raw: string, fallbackSopId: string): string {
  const q = (raw || '').trim();
  if (!q) return fallbackSopId;
  if (SOPS[q]) return q;
  const byTitle = Object.values(SOPS).find((s) => s.title.toLowerCase() === q.toLowerCase());
  return byTitle?.id || fallbackSopId;
}

export interface WowImportPreviewRow {
  rowNumber: number;
  isDefault: boolean;
  level: OrgLevel | null;
  unitId: string | null;
  targetLabel: string;
  stageId: StageId | null;
  stageGoal: string;
  procedureName: string;
  sopId: string;
  docUrl: string;
  raciRaw: string;
  parsedRaci: Record<string, RaciValue> | null;
  versionName: string;
  changeSummary: string;
  error: string | null;
}

export function buildWowImportPreview(
  state: AppState,
  rows: Record<string, string>[],
  mapping: WowCsvMapping
): WowImportPreviewRow[] {
  return rows.map((row, idx) => {
    const get = (f: WowCsvField) => (mapping[f] ? (row[mapping[f]] || '').trim() : '');
    const level = normalizeOrgLevel(get('level'));
    const stageId = normalizeStageId(get('stage'));
    const rawTargetType = get('targetType').toLowerCase();
    const teamQuery = get('teamName');
    const isDefault =
      rawTargetType === 'default' ||
      (!rawTargetType && (!teamQuery || teamQuery.toLowerCase().startsWith('default')));

    const unit = level
      ? isDefault
        ? getDefaultWowUnit(state, level)
        : findUnitByNameOrId(state, level, teamQuery)
      : null;

    const stageGoal = get('stageGoal');
    const procedureName = get('procedureName');
    const sopId = get('sopId');
    const docUrl = get('docUrl');
    const raciRaw = get('raci');
    const versionName = get('versionName');
    const changeSummary = get('changeSummary');

    let parsedRaci: Record<string, RaciValue> | null = null;
    let error: string | null = null;

    if (!level) error = 'Invalid or missing Org Level';
    else if (!stageId) error = 'Invalid or missing PDLC Stage';
    else if (!isDefault && !unit) error = `Team "${teamQuery}" not found at ${LEVEL_INFO[level].label} level`;
    else if (versionName) {
      const vCheck = validateNamedVersion(versionName);
      if (!vCheck.valid) error = vCheck.error || 'Invalid version name';
    }

    if (!error && raciRaw && level && unit) {
      const res = parseRaciCell(state, level, unit, raciRaw);
      if (res.error) error = res.error;
      else parsedRaci = res.raci;
    }

    if (!error && !stageGoal && !procedureName && !sopId && !docUrl && !raciRaw) {
      error = 'No procedure or stage goal fields to update';
    }

    return {
      rowNumber: idx + 2,
      isDefault,
      level,
      unitId: unit?.id || null,
      targetLabel: isDefault ? `Default (${level ? LEVEL_INFO[level].label : '—'})` : unit?.name || teamQuery,
      stageId,
      stageGoal,
      procedureName,
      sopId,
      docUrl,
      raciRaw,
      parsedRaci,
      versionName,
      changeSummary,
      error,
    };
  });
}

export function applyWowCsvImport(
  state: AppState,
  previewRows: WowImportPreviewRow[]
): {
  stageGoals: Record<OrgLevel, Record<StageId, string>>;
  defaultStageProcedures: Record<OrgLevel, Partial<Record<StageId, StageProcedure>>>;
  defaultWowVersionNames: Record<OrgLevel, string>;
  portfolios: Portfolio[];
  journeyLabs: JourneyLab[];
  domains: Domain[];
  squads: Squad[];
  approachVersions: ApproachVersion[];
  updated: number;
  skipped: number;
} {
  const stageGoals: Record<OrgLevel, Record<StageId, string>> = {
    portfolio: { ...state.stageGoals.portfolio },
    lab: { ...state.stageGoals.lab },
    domain: { ...state.stageGoals.domain },
    squad: { ...state.stageGoals.squad },
  };
  const defaultStageProcedures: Record<OrgLevel, Partial<Record<StageId, StageProcedure>>> = {
    portfolio: { ...state.defaultStageProcedures.portfolio },
    lab: { ...state.defaultStageProcedures.lab },
    domain: { ...state.defaultStageProcedures.domain },
    squad: { ...state.defaultStageProcedures.squad },
  };
  const defaultWowVersionNames: Record<OrgLevel, string> = { ...state.defaultWowVersionNames };

  const cloneUnits = <T extends BaseOrgUnit>(arr: T[]): T[] =>
    arr.map((u) => ({
      ...u,
      stageProcedures: u.stageProcedures ? { ...u.stageProcedures } : undefined,
    }));

  const portfolios = cloneUnits(state.portfolios);
  const journeyLabs = cloneUnits(state.journeyLabs);
  const domains = cloneUnits(state.domains);
  const squads = cloneUnits(state.squads);
  const approachVersions = [...state.approachVersions];

  const getList = (lv: OrgLevel): BaseOrgUnit[] =>
    lv === 'portfolio' ? portfolios : lv === 'lab' ? journeyLabs : lv === 'domain' ? domains : squads;

  let updated = 0;
  let skipped = 0;

  // Track version logs per (level, unitId) so bulk imports create one clean version entry per target
  const changedTargets = new Map<
    string,
    { level: OrgLevel; unitId: string; versionName: string; stages: Set<string>; summary: string }
  >();

  previewRows.forEach((r) => {
    if (r.error || !r.level || !r.stageId) {
      skipped += 1;
      return;
    }

    if (r.stageGoal) {
      stageGoals[r.level][r.stageId] = r.stageGoal;
    }

    const hasProcChanges = !!(r.procedureName || r.sopId || r.docUrl || r.parsedRaci);
    if (hasProcChanges) {
      const targetUnit = r.isDefault
        ? getDefaultWowUnit(state, r.level)
        : getList(r.level).find((u) => u.id === r.unitId);

      if (!targetUnit) {
        skipped += 1;
        return;
      }

      const currentProc = getStageProcedure(state, r.level, targetUnit, r.stageId);
      const nextProc: StageProcedure = {
        ...currentProc,
        name: r.procedureName || currentProc.name,
        sopId: resolveSopId(r.sopId, currentProc.sopId),
        docUrl: r.docUrl ? r.docUrl : currentProc.docUrl,
        isCustom: !r.isDefault,
        raci: r.parsedRaci ? { ...r.parsedRaci } : { ...currentProc.raci },
        notes: { ...currentProc.notes },
      };

      const vName = r.versionName || 'CSV Configuration Update';
      if (r.isDefault) {
        defaultStageProcedures[r.level][r.stageId] = nextProc;
        defaultWowVersionNames[r.level] = vName;
      } else {
        targetUnit.stageProcedures = { ...(targetUnit.stageProcedures || {}), [r.stageId]: nextProc };
        targetUnit.activeVersionName = vName;
      }

      const tKey = `${r.level}:${r.isDefault ? '__default__' : targetUnit.id}`;
      const existingLog = changedTargets.get(tKey);
      if (existingLog) {
        existingLog.stages.add(r.stageId.toUpperCase());
        if (r.versionName) existingLog.versionName = r.versionName;
        if (r.changeSummary) existingLog.summary = r.changeSummary;
      } else {
        changedTargets.set(tKey, {
          level: r.level,
          unitId: r.isDefault ? '__default__' : targetUnit.id,
          versionName: vName,
          stages: new Set([r.stageId.toUpperCase()]),
          summary: r.changeSummary || 'Bulk Ways of Working update imported via CSV.',
        });
      }
    }

    updated += 1;
  });

  let vIdx = 0;
  changedTargets.forEach((entry) => {
    approachVersions.unshift({
      id: `ver_csv_${Date.now()}_${vIdx++}`,
      level: entry.level,
      unitId: entry.unitId,
      name: entry.versionName,
      effectiveDate: '2026-11-19',
      author: 'Ways of Working Lead (CSV)',
      area: Array.from(entry.stages).join(', '),
      summary: entry.summary,
    });
  });

  return {
    stageGoals,
    defaultStageProcedures,
    defaultWowVersionNames,
    portfolios,
    journeyLabs,
    domains,
    squads,
    approachVersions,
    updated,
    skipped,
  };
}
