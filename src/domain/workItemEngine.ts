import type { AppState, OrgLevel, RagScore, WorkItem } from '@/types/pdlc';
import { STANDARD_CHECKS } from '@/data/framework';
import { getLineageFor, getUnitsForLevel } from '@/domain/orgHelpers';
import { ensureKpiRecord } from '@/domain/kpiEngine';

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

export function childLevelPlural(level: OrgLevel): string {
  if (level === 'portfolio') return 'Business Epics';
  if (level === 'lab') return 'Capabilities';
  if (level === 'domain') return 'Features';
  return 'Items';
}
