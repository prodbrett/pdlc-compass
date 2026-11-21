import type {
  AppState,
  OrgLevel,
  RagDistribution,
  RagScore,
  WorkItem,
  WorkMixCategoryDef,
} from '@/types/pdlc';
import { DEFAULT_WORK_MIX_CATEGORIES, STANDARD_CHECKS } from '@/data/framework';
import { computeStageRagMap, evaluateKpiStatus, getStageIndex } from '@/domain/qualityModel';
import { getLineageFor, getUnitsForLevel } from '@/domain/orgHelpers';
import { ensureKpiRecord, getTtmTteTargets } from '@/domain/kpiEngine';

export function computeWorkItemFlow(item: WorkItem): { tte: number; ttm: number } {
  const tte = +(item.durations.ideate || 0).toFixed(1);
  const ttm = +(
    (item.durations.ideate || 0) +
    (item.durations.ready || 0) +
    (item.durations.in_progress || 0)
  ).toFixed(1);
  return { tte, ttm };
}

export function getWorkItemPortfolioId(state: AppState, item: WorkItem): string {
  const u = getUnitsForLevel(state, item.level).find((x) => x.id === item.unitId);
  if (!u) return state.portfolios[0]?.id || '';
  return getLineageFor(state, item.level, u).portfolio?.id || '';
}

export function getDeliveryLineage(state: AppState, item: WorkItem) {
  const byId = new Map(state.workItems.map((w) => [w.id, w]));
  const chain: WorkItem[] = [];
  let cur: WorkItem | undefined = item;
  while (cur) {
    chain.unshift(cur);
    cur = cur.parentWorkItemId ? byId.get(cur.parentWorkItemId) : undefined;
  }
  return {
    portfolioId: getWorkItemPortfolioId(state, item),
    portfolioEpicId: chain.find((c) => c.level === 'portfolio')?.id || 'all',
    businessEpicId: chain.find((c) => c.level === 'lab')?.id || 'all',
    capabilityId: chain.find((c) => c.level === 'domain')?.id || 'all',
    featureId: chain.find((c) => c.level === 'squad')?.id || 'all',
  };
}

export function getScopedDeliveryWorkItemSet(state: AppState): Set<string> {
  const ds = state.deliveryScope;
  const byId = new Map(state.workItems.map((w) => [w.id, w]));
  const childrenMap = new Map<string, WorkItem[]>();
  state.workItems.forEach((w) => {
    if (w.parentWorkItemId) {
      if (!childrenMap.has(w.parentWorkItemId)) childrenMap.set(w.parentWorkItemId, []);
      childrenMap.get(w.parentWorkItemId)!.push(w);
    }
  });

  const focusId =
    ds.featureId !== 'all'
      ? ds.featureId
      : ds.capabilityId !== 'all'
        ? ds.capabilityId
        : ds.businessEpicId !== 'all'
          ? ds.businessEpicId
          : ds.portfolioEpicId !== 'all'
            ? ds.portfolioEpicId
            : null;

  if (focusId && byId.has(focusId)) {
    const keep = new Set<string>();
    let up: WorkItem | undefined = byId.get(focusId);
    while (up) {
      keep.add(up.id);
      up = up.parentWorkItemId ? byId.get(up.parentWorkItemId) : undefined;
    }
    const down = (id: string) => {
      keep.add(id);
      (childrenMap.get(id) || []).forEach((c) => down(c.id));
    };
    down(focusId);
    return keep;
  }

  if (ds.teamFilter && ds.teamFilter.level && ds.teamFilter.unitId) {
    const tf = ds.teamFilter;
    const keep = new Set<string>();
    const matchesTeamSubtree = (w: WorkItem): boolean => {
      const u = getUnitsForLevel(state, w.level).find((x) => x.id === w.unitId);
      if (!u) return false;
      const lin = getLineageFor(state, w.level, u);
      if (tf.level === 'portfolio') return lin.portfolio?.id === tf.unitId;
      if (tf.level === 'lab') return lin.lab?.id === tf.unitId;
      if (tf.level === 'domain') return lin.domain?.id === tf.unitId;
      return lin.squad?.id === tf.unitId;
    };
    const addUp = (w: WorkItem) => {
      let up: WorkItem | undefined = w;
      while (up) {
        keep.add(up.id);
        up = up.parentWorkItemId ? byId.get(up.parentWorkItemId) : undefined;
      }
    };
    const addDown = (id: string) => {
      keep.add(id);
      (childrenMap.get(id) || []).forEach((c) => addDown(c.id));
    };
    state.workItems.forEach((w) => {
      if (matchesTeamSubtree(w)) {
        addUp(w);
        addDown(w.id);
      }
    });
    return keep;
  }

  if (ds.portfolioId !== 'all') {
    return new Set(
      state.workItems.filter((w) => getWorkItemPortfolioId(state, w) === ds.portfolioId).map((w) => w.id)
    );
  }
  return new Set(state.workItems.map((w) => w.id));
}

export function matchesDeliveryReviewFilter(
  w: WorkItem,
  filter: 'all' | 'in_flight' | 'at_risk' | 'missing_outcome',
  todayIso = '2026-11-19'
): boolean {
  if (!filter || filter === 'all') return true;
  if (filter === 'in_flight') return !w.resolutionDate;
  if (filter === 'at_risk') {
    const isOverdue = !w.resolutionDate && !!w.dueDate && w.dueDate < todayIso;
    const isLate = !!w.resolutionDate && !!w.dueDate && w.resolutionDate > w.dueDate;
    return isOverdue || isLate || w.outcomeRating === 'missed' || w.outcomeRating === 'partial';
  }
  if (filter === 'missing_outcome') return !w.outcome || !w.outcome.trim();
  return true;
}

export function getWorkItemCheckRatings(item: WorkItem): Record<string, RagScore> {
  if (item.checkRatings && Object.keys(item.checkRatings).length > 0) return item.checkRatings;
  const out: Record<string, RagScore> = {};
  STANDARD_CHECKS.filter((c) => c.level === item.level).forEach((c) => {
    out[c.id] = item.stageRag[c.stageId] || 'amber';
  });
  return out;
}

export function getTeamOkrs(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string
): Array<{ id: string; code: string; name: string; unit: string; ownerType: OrgLevel; ownerId: string; ownerName: string }> {
  const rec = ensureKpiRecord(state, ownerType, ownerId, state.activeQuarter);
  const owner = getUnitsForLevel(state, ownerType).find((u) => u.id === ownerId);
  return rec.items.map((it) => ({
    id: it.id,
    code: it.code,
    name: it.name,
    unit: it.unit,
    ownerType,
    ownerId,
    ownerName: owner?.name || ownerId,
  }));
}

export function scheduleStatusInfo(item: WorkItem, todayIso = '2026-11-19'): { rag: RagScore; label: string } {
  if (item.resolutionDate) {
    if (!item.dueDate || item.resolutionDate <= item.dueDate) {
      return { rag: 'green', label: 'Delivered On Time' };
    }
    return { rag: 'red', label: 'Delivered Late' };
  }
  if (item.dueDate && item.dueDate < todayIso) {
    return { rag: 'red', label: 'Past Due' };
  }
  return { rag: 'amber', label: 'In Flight' };
}

export function getWorkMixCategories(state: AppState): WorkMixCategoryDef[] {
  return state.workMixCategories && state.workMixCategories.length > 0
    ? state.workMixCategories
    : DEFAULT_WORK_MIX_CATEGORIES;
}

export function findWorkMixCategory(
  state: AppState,
  catId?: string | null
): WorkMixCategoryDef | null {
  if (!catId) return null;
  const clean = String(catId).trim().toLowerCase();
  return getWorkMixCategories(state).find((c) => c.id.toLowerCase() === clean) || null;
}

export interface ResolvedKpiWorkMix {
  category: WorkMixCategoryDef | null;
  sourceKpiCode: string | null;
  inherited: boolean;
}

export function resolveKpiWorkMix(
  state: AppState,
  kpiId?: string | null
): ResolvedKpiWorkMix {
  if (!kpiId) return { category: null, sourceKpiCode: null, inherited: false };
  const findRawKpi = (id: string) => {
    for (const rec of state.quarterlyKpis) {
      const hit = rec.items.find((it) => it.id === id);
      if (hit) return hit;
    }
    return null;
  };
  const visited = new Set<string>();
  let curId: string | null | undefined = kpiId;
  let depth = 0;
  while (curId && !visited.has(curId)) {
    visited.add(curId);
    const k = findRawKpi(curId);
    if (!k) break;
    if (k.workMixId) {
      const cat = findWorkMixCategory(state, k.workMixId);
      if (cat) {
        return { category: cat, sourceKpiCode: k.code, inherited: depth > 0 };
      }
    }
    curId = k.parentKpiRef;
    depth += 1;
  }
  return { category: null, sourceKpiCode: null, inherited: false };
}

export interface ResolvedWorkMix {
  category: WorkMixCategoryDef | null;
  source: 'explicit' | 'goal' | 'portfolio_epic' | 'unclassified';
  sourceLabel: string;
}

/**
 * Option A Cascade Resolution Order:
 * 1. Explicit assignment on the Work Item itself (set directly on Portfolio Epics; optional override on children)
 * 2. Primary Goal (primaryKpiId) walking up parentKpiRef to the nearest categorized Goal (typically Portfolio Goal)
 * 3. Ancestor Work Item chain (parentWorkItemId) walking up to the nearest categorized Portfolio Epic
 * 4. Unclassified if neither chain defines a category
 */
export function resolveWorkItemWorkMix(state: AppState, item: WorkItem): ResolvedWorkMix {
  // 1. Explicit assignment on the item itself
  if (item.workMix) {
    const directCat = findWorkMixCategory(state, item.workMix);
    if (directCat) {
      return {
        category: directCat,
        source: 'explicit',
        sourceLabel: item.level === 'portfolio' ? 'Portfolio Epic' : 'Explicit Override',
      };
    }
  }

  // 2. Primary Goal cascade (Option A: Goal takes precedence over parent Portfolio Epic)
  if (item.primaryKpiId) {
    const kpiRes = resolveKpiWorkMix(state, item.primaryKpiId);
    if (kpiRes.category) {
      return {
        category: kpiRes.category,
        source: 'goal',
        sourceLabel: `Goal ${kpiRes.sourceKpiCode || ''}`.trim(),
      };
    }
  }

  // 3. Ancestor Work Item / Portfolio Epic fallback
  const byId = new Map(state.workItems.map((w) => [w.id, w]));
  const visited = new Set<string>([item.id]);
  let curParentId = item.parentWorkItemId;
  while (curParentId && !visited.has(curParentId)) {
    visited.add(curParentId);
    const parent = byId.get(curParentId);
    if (!parent) break;
    if (parent.workMix) {
      const parentCat = findWorkMixCategory(state, parent.workMix);
      if (parentCat) {
        return {
          category: parentCat,
          source: 'portfolio_epic',
          sourceLabel: `${parent.level === 'portfolio' ? 'Portfolio Epic' : 'Parent'} ${parent.key}`,
        };
      }
    }
    curParentId = parent.parentWorkItemId;
  }

  return { category: null, source: 'unclassified', sourceLabel: 'Unclassified' };
}

export interface WorkMixBreakdownEntry {
  key: string;
  label: string;
  icon: string;
  badgeClass: string;
  count: number;
  pct: number;
}

export interface WorkMixOutcomeSummary {
  total: number;
  breakdown: WorkMixBreakdownEntry[];
  evaluatedCount: number;
  hits: number;
  misses: number;
  hitRatePct: number;
}

export function computeWorkMixAndOutcomeSummary(
  state: AppState,
  items: WorkItem[]
): WorkMixOutcomeSummary {
  const cats = getWorkMixCategories(state);
  const counts: Record<string, number> = {};
  cats.forEach((c) => {
    counts[c.id] = 0;
  });
  let unclassified = 0;

  items.forEach((w) => {
    const res = resolveWorkItemWorkMix(state, w);
    if (res.category && counts[res.category.id] !== undefined) {
      counts[res.category.id] += 1;
    } else {
      unclassified += 1;
    }
  });

  const total = items.length;
  const breakdown: WorkMixBreakdownEntry[] = cats.map((c) => ({
    key: c.id,
    label: c.label,
    icon: c.icon || '🏷️',
    badgeClass: c.badgeClass || 'badge-standard',
    count: counts[c.id] || 0,
    pct: total ? Math.round(((counts[c.id] || 0) / total) * 100) : 0,
  }));

  if (unclassified > 0) {
    breakdown.push({
      key: 'unclassified',
      label: 'Unclassified',
      icon: '⬜',
      badgeClass: 'badge-standard',
      count: unclassified,
      pct: total ? Math.round((unclassified / total) * 100) : 0,
    });
  }

  const evaluated = items.filter((w) => w.outcomeRating !== 'on_track');
  const hits = evaluated.filter(
    (w) => w.outcomeRating === 'exceeded' || w.outcomeRating === 'met'
  ).length;
  const misses = evaluated.filter(
    (w) => w.outcomeRating === 'partial' || w.outcomeRating === 'missed'
  ).length;
  const hitRatePct = evaluated.length ? Math.round((hits / evaluated.length) * 100) : 0;

  return {
    total,
    breakdown,
    evaluatedCount: evaluated.length,
    hits,
    misses,
    hitRatePct,
  };
}

export function childLevelPlural(level: OrgLevel): string {
  if (level === 'portfolio') return 'Business Epics';
  if (level === 'lab') return 'Capabilities';
  if (level === 'domain') return 'Features';
  return 'Items';
}

export interface StageCausalityDiagnostics {
  sampleCount: number;
  ideateToOutcome: {
    greenIdeateTotal: number;
    greenIdeateSuccess: number;
    greenIdeateHitRatePct: number;
    weakIdeateTotal: number;
    weakIdeateSuccess: number;
    weakIdeateHitRatePct: number;
    hitRateLiftPts: number;
    greenIdeateAvgTte: number;
    weakIdeateAvgTte: number;
  };
  execToTtm: {
    greenExecTotal: number;
    greenExecAvgTtm: number;
    greenExecOnTimePct: number;
    weakExecTotal: number;
    weakExecAvgTtm: number;
    weakExecOnTimePct: number;
    ttmSavedDays: number;
  };
}

export interface ItemStageDiagnostic {
  ideateDist: RagDistribution;
  readyDist: RagDistribution;
  inProgressDist: RagDistribution;
  ideateGreen: boolean;
  execGreen: boolean;
  ideateSignal: RagScore;
  ideateCausalNote: string;
  ttmSignal: RagScore;
  ttmCausalNote: string;
  tte: number;
  ttm: number;
  tteGoal: number;
  ttmGoal: number;
}

function getWorkItemStageFlags(item: WorkItem) {
  const smap = computeStageRagMap(item.level, getWorkItemCheckRatings(item));
  const ideateDist = smap.ideate;
  const readyDist = smap.ready;
  const inProgressDist = smap.in_progress;
  const ideateGreen = ideateDist.red === 0 && ideateDist.bluePct + ideateDist.greenPct >= 67;
  const execGreen =
    readyDist.red === 0 &&
    inProgressDist.red === 0 &&
    readyDist.bluePct + readyDist.greenPct >= 67 &&
    inProgressDist.bluePct + inProgressDist.greenPct >= 67;
  return { ideateDist, readyDist, inProgressDist, ideateGreen, execGreen };
}

export function computeStageCausalityDiagnostics(
  _state: AppState,
  items: WorkItem[]
): StageCausalityDiagnostics {
  let greenIdeateTotal = 0;
  let greenIdeateSuccess = 0;
  let greenIdeateTteSum = 0;
  let weakIdeateTotal = 0;
  let weakIdeateSuccess = 0;
  let weakIdeateTteSum = 0;

  let greenExecTotal = 0;
  let greenExecTtmSum = 0;
  let greenExecOnTime = 0;
  let weakExecTotal = 0;
  let weakExecTtmSum = 0;
  let weakExecOnTime = 0;

  items.forEach((w) => {
    const idx = getStageIndex(w.currentStage);
    const { ideateGreen, execGreen } = getWorkItemStageFlags(w);
    const flow = computeWorkItemFlow(w);
    const outcomeMet = w.outcomeRating === 'exceeded' || w.outcomeRating === 'met';
    const onTime = !!w.resolutionDate && (!w.dueDate || w.resolutionDate <= w.dueDate);

    if (idx >= 2) {
      if (ideateGreen) {
        greenIdeateTotal += 1;
        if (outcomeMet) greenIdeateSuccess += 1;
        greenIdeateTteSum += flow.tte;
      } else {
        weakIdeateTotal += 1;
        if (outcomeMet) weakIdeateSuccess += 1;
        weakIdeateTteSum += flow.tte;
      }
    }

    if (idx >= 4) {
      if (execGreen) {
        greenExecTotal += 1;
        greenExecTtmSum += flow.ttm;
        if (onTime) greenExecOnTime += 1;
      } else {
        weakExecTotal += 1;
        weakExecTtmSum += flow.ttm;
        if (onTime) weakExecOnTime += 1;
      }
    }
  });

  const greenIdeateHitRatePct = greenIdeateTotal
    ? Math.round((greenIdeateSuccess / greenIdeateTotal) * 100)
    : 0;
  const weakIdeateHitRatePct = weakIdeateTotal
    ? Math.round((weakIdeateSuccess / weakIdeateTotal) * 100)
    : 0;
  const greenExecAvgTtm = greenExecTotal ? +(greenExecTtmSum / greenExecTotal).toFixed(1) : 0;
  const weakExecAvgTtm = weakExecTotal ? +(weakExecTtmSum / weakExecTotal).toFixed(1) : 0;
  const ttmSavedDays =
    greenExecTotal && weakExecTotal ? +(weakExecAvgTtm - greenExecAvgTtm).toFixed(1) : 0;

  return {
    sampleCount: items.length,
    ideateToOutcome: {
      greenIdeateTotal,
      greenIdeateSuccess,
      greenIdeateHitRatePct,
      weakIdeateTotal,
      weakIdeateSuccess,
      weakIdeateHitRatePct,
      hitRateLiftPts: greenIdeateHitRatePct - weakIdeateHitRatePct,
      greenIdeateAvgTte: greenIdeateTotal ? +(greenIdeateTteSum / greenIdeateTotal).toFixed(1) : 0,
      weakIdeateAvgTte: weakIdeateTotal ? +(weakIdeateTteSum / weakIdeateTotal).toFixed(1) : 0,
    },
    execToTtm: {
      greenExecTotal,
      greenExecAvgTtm,
      greenExecOnTimePct: greenExecTotal ? Math.round((greenExecOnTime / greenExecTotal) * 100) : 0,
      weakExecTotal,
      weakExecAvgTtm,
      weakExecOnTimePct: weakExecTotal ? Math.round((weakExecOnTime / weakExecTotal) * 100) : 0,
      ttmSavedDays,
    },
  };
}

export function computeItemStageDiagnostic(state: AppState, item: WorkItem): ItemStageDiagnostic {
  const { ideateDist, readyDist, inProgressDist, ideateGreen, execGreen } =
    getWorkItemStageFlags(item);
  const kpi = getTtmTteTargets(state, item.level, item.unitId);
  const flow = computeWorkItemFlow(item);
  const ttmSt = evaluateKpiStatus(flow.ttm, kpi.ttm);
  const outcomeMet = item.outcomeRating === 'exceeded' || item.outcomeRating === 'met';

  const ideateSignal: RagScore =
    ideateGreen && outcomeMet
      ? 'green'
      : !ideateGreen && (item.outcomeRating === 'partial' || item.outcomeRating === 'missed')
        ? 'red'
        : 'amber';

  const ideateCausalNote =
    ideateGreen && outcomeMet
      ? `Green IDEATE discovery (${ideateDist.greenPct}% Green, TTE ${flow.tte}d vs ≤${kpi.tte.goal}d goal) validated customer value upfront and directly drove a ${item.outcomeRating.toUpperCase()} outcome.`
      : !ideateGreen && (item.outcomeRating === 'partial' || item.outcomeRating === 'missed')
        ? `Amber/Red IDEATE discovery (${ideateDist.greenPct}% Green, TTE ${flow.tte}d) left assumptions unvalidated early, contributing to a ${item.outcomeRating.toUpperCase()} outcome.`
        : ideateGreen
          ? `Green IDEATE discovery (${ideateDist.greenPct}% Green, TTE ${flow.tte}d) established a clear hypothesis while outcome verification is ${item.outcomeRating.replace('_', ' ')}.`
          : `Amber/Red IDEATE discovery (${ideateDist.greenPct}% Green, TTE ${flow.tte}d) signals discovery friction that required downstream compensation.`;

  const ttmSignal: RagScore =
    execGreen && ttmSt.rag === 'green'
      ? 'green'
      : !execGreen && ttmSt.rag !== 'green'
        ? 'red'
        : 'amber';

  const ttmCausalNote =
    execGreen && ttmSt.rag === 'green'
      ? `Green READY (${readyDist.greenPct}%G) & IN PROGRESS (${inProgressDist.greenPct}%G) discipline kept flow fast at TTM ${flow.ttm}d (beating ≤${kpi.ttm.goal}d goal).`
      : !execGreen && ttmSt.rag !== 'green'
        ? `Gaps in READY (${readyDist.greenPct}%G, ${readyDist.red}R) or IN PROGRESS (${inProgressDist.greenPct}%G, ${inProgressDist.red}R) inflated build rework and pushed TTM to ${flow.ttm}d (above ≤${kpi.ttm.goal}d goal).`
        : `READY (${readyDist.greenPct}%G) & IN PROGRESS (${inProgressDist.greenPct}%G) execution resulted in TTM ${flow.ttm}d (${ttmSt.label} vs ≤${kpi.ttm.goal}d goal).`;

  return {
    ideateDist,
    readyDist,
    inProgressDist,
    ideateGreen,
    execGreen,
    ideateSignal,
    ideateCausalNote,
    ttmSignal,
    ttmCausalNote,
    tte: flow.tte,
    ttm: flow.ttm,
    tteGoal: kpi.tte.goal,
    ttmGoal: kpi.ttm.goal,
  };
}
