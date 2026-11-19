import type { AppState, OrgLevel, RagScore, StageId, WorkItem } from '@/types/pdlc';
import { STAGES, STANDARD_CHECKS } from '@/data/framework';
import { getStageIndex } from '@/domain/qualityModel';
import { getUnitsForLevel } from '@/domain/orgHelpers';

export type WorkItemImportField =
  | 'key'
  | 'title'
  | 'issueType'
  | 'currentStage'
  | 'parentKey'
  | 'teamName'
  | 'targetStart'
  | 'targetEnd'
  | 'dueDate'
  | 'resolutionDate'
  | 'outcome'
  | 'lessons';

export type JiraColumnMapping = Record<WorkItemImportField, string>;

export interface WorkItemFieldMeta {
  field: WorkItemImportField;
  label: string;
  required?: boolean;
  hint: string;
}

export const WORK_ITEM_IMPORT_FIELDS: WorkItemFieldMeta[] = [
  { field: 'key', label: 'Issue Key', required: true, hint: 'e.g., Issue key (PUR-88)' },
  { field: 'title', label: 'Title / Summary', required: true, hint: 'e.g., Summary' },
  { field: 'issueType', label: 'Issue Type (Level)', hint: 'Portfolio Epic / Business Epic / Capability / Feature' },
  { field: 'currentStage', label: 'Stage / Status', hint: 'Maps Jira status to INTAKE..RELEASED' },
  { field: 'parentKey', label: 'Parent Key / Epic Link', hint: 'Links 1-N parent deliverable by Jira key' },
  { field: 'teamName', label: 'Owning Team', hint: 'Matches Portfolio, Lab, Domain, or Squad name' },
  { field: 'targetStart', label: 'Target Start Date', hint: 'YYYY-MM-DD or Jira date' },
  { field: 'targetEnd', label: 'Target End Date', hint: 'YYYY-MM-DD or Jira date' },
  { field: 'dueDate', label: 'Due Date', hint: 'YYYY-MM-DD or Jira date' },
  { field: 'resolutionDate', label: 'Resolution Date', hint: 'Completed date (sets status to Completed)' },
  { field: 'outcome', label: 'Measured Outcome', hint: 'Business/customer outcome summary' },
  { field: 'lessons', label: 'Lessons Learnt', hint: 'Retrospective lessons text' },
];

export const SAMPLE_JIRA_CSV = `Issue key,Summary,Issue Type,Status,Parent key,Owning Team,Target start,Target end,Due date,Resolved,Outcome,Lessons
PF-25,"Global Instant Checkout Expansion",Portfolio Epic,In Progress,,Consumer Commerce Portfolio,2026-10-01,2026-12-20,2026-12-20,,"Expanding instant checkout across 3 regions","Early legal review avoided scope creep"
PUR-88,"One-Click Guest Address Autofill",Business Epic,Released,PF-25,Purchase & Checkout Lab,2026-10-05,2026-11-12,2026-11-15,2026-11-11,"Checkout completion rose +3.1%","Prototype testing caught mobile keyboard overlap"
PAY-310,"Saved Card Vault Token Refresh",Capability,Ready,PUR-88,Payments & Checkout Domain,2026-11-01,2026-12-10,2026-12-10,,,"Need automated contract mocks before build"`;

/** RFC-4180 compliant CSV parser handling quoted fields, embedded commas, escaped quotes, and CRLF/LF */
export function parseCsv(text: string): { headers: string[]; rows: Record<string, string>[] } {
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return { headers: [], rows: [] };

  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      matrix.push(row);
      row = [];
      cell = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell.trim());
      matrix.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) matrix.push(row);

  if (!matrix.length) return { headers: [], rows: [] };
  const headers = matrix[0].map((h, idx) => h || `Column ${idx + 1}`);
  const rows = matrix.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}

export function suggestJiraColumnMapping(headers: string[]): JiraColumnMapping {
  const find = (patterns: RegExp[]): string => {
    for (const pat of patterns) {
      const match = headers.find((h) => pat.test(h.trim()));
      if (match) return match;
    }
    return '';
  };

  return {
    key: find([/^issue\s*key$/i, /^jira\s*key$/i, /^key$/i, /^id$/i]),
    title: find([/^summary$/i, /^title$/i, /^name$/i, /^issue\s*summary$/i]),
    issueType: find([/^issue\s*type$/i, /^type$/i, /^level$/i, /^hierarchy$/i]),
    currentStage: find([/^status$/i, /^stage$/i, /^pdlc\s*stage$/i, /^workflow\s*status$/i]),
    parentKey: find([/^parent\s*key$/i, /^parent\s*id$/i, /^parent$/i, /^epic\s*link$/i]),
    teamName: find([/^owning\s*team$/i, /^team$/i, /^squad$/i, /^component/i]),
    targetStart: find([/^target\s*start/i, /^start\s*date$/i]),
    targetEnd: find([/^target\s*end/i, /^end\s*date$/i]),
    dueDate: find([/^due\s*date$/i, /^due$/i]),
    resolutionDate: find([/^resolved$/i, /^resolution\s*date$/i, /^completed\s*date$/i]),
    outcome: find([/^outcome/i, /^measured\s*outcome/i, /^impact$/i]),
    lessons: find([/^lesson/i, /^retrospective/i, /^notes$/i]),
  };
}

export function normalizeJiraIssueType(raw: string, fallback: OrgLevel = 'lab'): OrgLevel {
  const s = (raw || '').trim().toLowerCase();
  if (!s) return fallback;
  if (s.includes('portfolio')) return 'portfolio';
  if (s.includes('business') || s === 'epic' || s.includes('lab')) return 'lab';
  if (s.includes('capabil') || s.includes('domain')) return 'domain';
  if (s.includes('feat') || s.includes('story') || s.includes('squad')) return 'squad';
  return fallback;
}

export function normalizeJiraStatusToStage(raw: string, hasResolutionDate: boolean): StageId {
  if (hasResolutionDate) return 'released';
  const s = (raw || '').trim().toLowerCase();
  if (!s) return 'backlog';
  if (s.includes('release') || s.includes('closed') || s.includes('live') || s.includes('deployed')) return 'released';
  if (s.includes('done') || s.includes('verified') || s.includes('qa') || s.includes('uat')) return 'done';
  if (s.includes('progress') || s.includes('build') || s.includes('dev') || s.includes('active')) return 'in_progress';
  if (s.includes('ready') || s.includes('refined') || s.includes('selected')) return 'ready';
  if (s.includes('ideat') || s.includes('discov') || s.includes('elaborat') || s.includes('design')) return 'ideate';
  if (s.includes('intake') || s.includes('triage') || s.includes('new') || s.includes('funnel')) return 'intake';
  return 'backlog';
}

export function normalizeCsvDate(raw: string): string {
  const s = (raw || '').trim();
  if (!s) return '';
  const isoMatch = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return '';
}

function matchUnitIdForLevel(state: AppState, level: OrgLevel, teamName: string, fallbackUnitId?: string): string {
  const units = getUnitsForLevel(state, level);
  if (teamName.trim()) {
    const q = teamName.trim().toLowerCase();
    const exact = units.find((u) => u.name.toLowerCase() === q || u.id.toLowerCase() === q);
    if (exact) return exact.id;
    const partial = units.find((u) => u.name.toLowerCase().includes(q) || q.includes(u.name.toLowerCase()));
    if (partial) return partial.id;
  }
  if (fallbackUnitId && units.some((u) => u.id === fallbackUnitId)) return fallbackUnitId;
  return units[0]?.id || '';
}

export interface ImportedPreviewRow {
  rowNumber: number;
  key: string;
  title: string;
  level: OrgLevel;
  unitId: string;
  unitName: string;
  currentStage: StageId;
  parentKey: string;
  targetStart: string;
  targetEnd: string;
  dueDate: string;
  resolutionDate: string;
  outcome: string;
  lessons: string;
  existingItemId: string | null;
  error: string | null;
}

export function buildJiraImportPreview(
  state: AppState,
  rows: Record<string, string>[],
  mapping: JiraColumnMapping,
  defaultLevel: OrgLevel = 'lab',
  defaultUnitId?: string
): ImportedPreviewRow[] {
  const existingByKey = new Map(state.workItems.map((w) => [w.key.toUpperCase(), w]));

  return rows.map((row, idx) => {
    const get = (f: WorkItemImportField) => (mapping[f] ? (row[mapping[f]] || '').trim() : '');
    const key = get('key').toUpperCase();
    const title = get('title');
    const level = normalizeJiraIssueType(get('issueType'), defaultLevel);
    const resolutionDate = normalizeCsvDate(get('resolutionDate'));
    const currentStage = normalizeJiraStatusToStage(get('currentStage'), !!resolutionDate);
    const unitId = matchUnitIdForLevel(state, level, get('teamName'), defaultUnitId);
    const unit = getUnitsForLevel(state, level).find((u) => u.id === unitId);
    const existing = key ? existingByKey.get(key) || null : null;

    let error: string | null = null;
    if (!key) error = 'Missing Issue Key';
    else if (!title) error = 'Missing Title / Summary';
    else if (!unitId) error = `No ${level} team available`;

    return {
      rowNumber: idx + 2,
      key,
      title,
      level,
      unitId,
      unitName: unit?.name || '—',
      currentStage,
      parentKey: get('parentKey').toUpperCase(),
      targetStart: normalizeCsvDate(get('targetStart')),
      targetEnd: normalizeCsvDate(get('targetEnd')),
      dueDate: normalizeCsvDate(get('dueDate')),
      resolutionDate,
      outcome: get('outcome'),
      lessons: get('lessons'),
      existingItemId: existing?.id || null,
      error,
    };
  });
}

export function applyJiraCsvImport(
  state: AppState,
  previewRows: ImportedPreviewRow[],
  mode: 'upsert' | 'append' = 'upsert'
): { nextWorkItems: WorkItem[]; created: number; updated: number; skipped: number } {
  const validRows = previewRows.filter((r) => !r.error);
  const skipped = previewRows.length - validRows.length;
  const nextList = state.workItems.map((w) => ({ ...w }));
  const keyToItem = new Map(nextList.map((w) => [w.key.toUpperCase(), w]));
  const parentKeyByItemId = new Map<string, string>();
  let created = 0;
  let updated = 0;

  validRows.forEach((r, idx) => {
    const existing = keyToItem.get(r.key.toUpperCase());
    const maxIdx = getStageIndex(r.currentStage);

    if (existing && mode === 'upsert') {
      existing.title = r.title;
      existing.level = r.level;
      existing.unitId = r.unitId;
      existing.currentStage = r.currentStage;
      existing.status = r.currentStage === 'released' ? 'Completed' : 'In Flight';
      if (r.targetStart) existing.targetStart = r.targetStart;
      if (r.targetEnd) existing.targetEnd = r.targetEnd;
      if (r.dueDate) existing.dueDate = r.dueDate;
      existing.resolutionDate = r.currentStage === 'released' ? r.resolutionDate || existing.resolutionDate || '2026-11-19' : '';
      if (r.outcome) existing.outcome = r.outcome;
      if (r.lessons) existing.lessons = r.lessons;
      STAGES.forEach((st, sIdx) => {
        if (sIdx > maxIdx) existing.stageRag[st.id] = null;
        else if (!existing.stageRag[st.id]) existing.stageRag[st.id] = 'green';
      });
      if (r.parentKey) parentKeyByItemId.set(existing.id, r.parentKey);
      updated += 1;
      return;
    }

    if (existing && mode === 'append') {
      return;
    }

    const unit = getUnitsForLevel(state, r.level).find((u) => u.id === r.unitId);
    const stageRag = {} as Record<StageId, RagScore | null>;
    STAGES.forEach((st, sIdx) => {
      stageRag[st.id] = sIdx <= maxIdx ? (sIdx < 2 ? 'green' : 'amber') : null;
    });
    const checkRatings: Record<string, RagScore> = {};
    STANDARD_CHECKS.filter((c) => c.level === r.level).forEach((c) => {
      checkRatings[c.id] = stageRag[c.stageId] || 'amber';
    });

    const newItem: WorkItem = {
      id: `wi_csv_${Date.now()}_${idx}`,
      level: r.level,
      unitId: r.unitId,
      parentWorkItemId: null,
      key: r.key,
      title: r.title,
      versionName: unit?.activeVersionName || 'Baseline Ways of Working',
      currentStage: r.currentStage,
      status: r.currentStage === 'released' ? 'Completed' : 'In Flight',
      outcomeRating: r.currentStage === 'released' ? 'met' : 'on_track',
      targetStart: r.targetStart,
      targetEnd: r.targetEnd,
      dueDate: r.dueDate,
      resolutionDate: r.currentStage === 'released' ? r.resolutionDate || '2026-11-19' : '',
      primaryKpiId: null,
      secondaryKpiIds: [],
      durations: {
        intake: 2,
        backlog: 3,
        ideate: maxIdx >= 2 ? 4 : 0,
        ready: maxIdx >= 3 ? 3 : 0,
        in_progress: maxIdx >= 4 ? 8 : 0,
        done: maxIdx >= 5 ? 1.5 : 0,
        released: maxIdx >= 6 ? 1 : 0,
      },
      checkRatings,
      stageRag,
      outcome: r.outcome,
      lessons: r.lessons,
      recommendedApproachChange: '',
      checksHistory: [],
    };
    nextList.unshift(newItem);
    keyToItem.set(r.key.toUpperCase(), newItem);
    if (r.parentKey) parentKeyByItemId.set(newItem.id, r.parentKey);
    created += 1;
  });

  // Resolve 1-N parentWorkItemId links across both existing and newly imported items
  parentKeyByItemId.forEach((parentKey, childId) => {
    const parent = keyToItem.get(parentKey.toUpperCase());
    const child = nextList.find((w) => w.id === childId);
    if (parent && child && parent.id !== child.id) {
      child.parentWorkItemId = parent.id;
    }
  });

  return { nextWorkItems: nextList, created, updated, skipped };
}
