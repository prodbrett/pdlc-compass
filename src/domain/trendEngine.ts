import type {
  AppState,
  ApproachVersion,
  BaseOrgUnit,
  ImprovementAction,
  OrgLevel,
  RagDistribution,
  StageDefinition,
  StageId,
  WorkItem,
} from '@/types/pdlc';
import { LEVEL_INFO, STAGES } from '@/data/framework';
import {
  computeRagDistFromCounts,
  computeStageRagMap,
  computeStandardRagDist,
} from '@/domain/qualityModel';
import {
  getDomainsForScope,
  getLabsForPortfolio,
  getSquadsForScope,
  getUnitHealthchecks,
} from '@/domain/orgHelpers';
import { getTtmTteTargets } from '@/domain/kpiEngine';
import {
  computeStageCausalityDiagnostics,
  getWorkItemPortfolioId,
  type StageCausalityDiagnostics,
} from '@/domain/workItemEngine';

export interface TrendSeriesPoint {
  recordedAt: string;
  periodLabel: string;
  label: string;
  dist: RagDistribution;
  tteDays: number;
  ttmDays: number;
  teamCount: number;
  teamNames: string[];
}

export interface TrendsData {
  scopeLevel: 'all' | OrgLevel;
  scopeUnit: BaseOrgUnit | null;
  scopeName: string;
  ragLevel: OrgLevel;
  allowedRagLevels: OrgLevel[];
  targetUnits: BaseOrgUnit[];
  isAggregated: boolean;
  stageFilter: 'all' | StageId;
  stageObj: StageDefinition | null;
  scopedActions: ImprovementAction[];
  series: TrendSeriesPoint[];
  versions: ApproachVersion[];
  resolvedItems: WorkItem[];
  kpi: ReturnType<typeof getTtmTteTargets>;
  causality: StageCausalityDiagnostics;
}

export function resolveTrendsData(state: AppState): TrendsData {
  const s = state.scope;
  let scopeLevel: 'all' | OrgLevel = 'all';
  let scopeUnit: BaseOrgUnit | null = null;
  if (s.squadId !== 'all') {
    scopeLevel = 'squad';
    scopeUnit = state.squads.find((x) => x.id === s.squadId) || null;
  } else if (s.domainId !== 'all') {
    scopeLevel = 'domain';
    scopeUnit = state.domains.find((x) => x.id === s.domainId) || null;
  } else if (s.labId !== 'all') {
    scopeLevel = 'lab';
    scopeUnit = state.journeyLabs.find((x) => x.id === s.labId) || null;
  } else if (s.portfolioId !== 'all') {
    scopeLevel = 'portfolio';
    scopeUnit = state.portfolios.find((x) => x.id === s.portfolioId) || null;
  }

  const allowedRagLevels: OrgLevel[] =
    scopeLevel === 'all' || scopeLevel === 'portfolio'
      ? ['portfolio', 'lab', 'domain']
      : scopeLevel === 'lab'
        ? ['lab', 'domain']
        : [scopeLevel];

  const defaultRagLevel: OrgLevel = scopeLevel === 'all' ? 'lab' : scopeLevel;
  const ragLevel: OrgLevel =
    state.trendsRagLevel !== 'auto' && allowedRagLevels.includes(state.trendsRagLevel)
      ? state.trendsRagLevel
      : defaultRagLevel;

  let targetUnits: BaseOrgUnit[] = [];
  if (ragLevel === 'portfolio') {
    targetUnits = s.portfolioId === 'all' ? state.portfolios : state.portfolios.filter((p) => p.id === s.portfolioId);
  } else if (ragLevel === 'lab') {
    targetUnits = s.labId !== 'all' ? state.journeyLabs.filter((l) => l.id === s.labId) : getLabsForPortfolio(state, s.portfolioId);
  } else if (ragLevel === 'domain') {
    targetUnits = s.domainId !== 'all' ? state.domains.filter((d) => d.id === s.domainId) : getDomainsForScope(state, s.portfolioId, s.labId);
  } else {
    targetUnits = s.squadId !== 'all' ? state.squads.filter((sq) => sq.id === s.squadId) : getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);
  }

  const targetIds = new Set(targetUnits.map((u) => u.id));
  const isAggregated = targetUnits.length > 1;
  const stageFilter = state.trendsStageFilter || 'all';
  const stageObj = stageFilter === 'all' ? null : STAGES.find((st) => st.id === stageFilter) || null;
  const distForRatings = (ratings: Record<string, 'blue' | 'green' | 'amber' | 'red'>) =>
    stageObj ? computeStageRagMap(ragLevel, ratings)[stageObj.id] : computeStandardRagDist(ragLevel, ratings);

  let series: TrendSeriesPoint[] = [];
  if (!isAggregated && targetUnits.length === 1) {
    const u = targetUnits[0];
    const hcs = getUnitHealthchecks(state, ragLevel, u.id);
    series = hcs.map((h) => ({
      recordedAt: h.recordedAt,
      periodLabel: h.recordedAt.slice(0, 7),
      label: h.label,
      dist: distForRatings(h.ratings),
      tteDays: h.tteDays,
      ttmDays: h.ttmDays,
      teamCount: 1,
      teamNames: [u.name],
    }));
  } else if (targetUnits.length > 1) {
    const unitHcsMap = new Map(targetUnits.map((u) => [u.id, getUnitHealthchecks(state, ragLevel, u.id)]));
    const monthsSet = new Set<string>();
    unitHcsMap.forEach((hcs) => hcs.forEach((h) => monthsSet.add(h.recordedAt.slice(0, 7))));
    const sortedMonths = Array.from(monthsSet).sort();
    series = sortedMonths.map((ym) => {
      let b = 0;
      let g = 0;
      let a = 0;
      let r = 0;
      let tteSum = 0;
      let ttmSum = 0;
      let cnt = 0;
      let latestDate = `${ym}-15`;
      const includedNames: string[] = [];
      targetUnits.forEach((u) => {
        const hcs = unitHcsMap.get(u.id) || [];
        const match = [...hcs].reverse().find((h) => h.recordedAt.slice(0, 7) <= ym);
        if (match) {
          const d = distForRatings(match.ratings);
          b += d.blue;
          g += d.green;
          a += d.amber;
          r += d.red;
          tteSum += match.tteDays || 0;
          ttmSum += match.ttmDays || 0;
          cnt += 1;
          includedNames.push(u.name);
          if (match.recordedAt.slice(0, 7) === ym && match.recordedAt > latestDate) latestDate = match.recordedAt;
        }
      });
      return {
        recordedAt: latestDate,
        periodLabel: ym,
        label: `${ym} Aggregate (${cnt} ${LEVEL_INFO[ragLevel].label}${cnt === 1 ? '' : 's'})`,
        dist: computeRagDistFromCounts(g, a, r, b),
        tteDays: cnt ? +(tteSum / cnt).toFixed(1) : 0,
        ttmDays: cnt ? +(ttmSum / cnt).toFixed(1) : 0,
        teamCount: cnt,
        teamNames: includedNames,
      };
    });
  }

  const versions = state.approachVersions
    .filter((v) => v.level === ragLevel && targetIds.has(v.unitId))
    .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
  const resolvedItems = state.workItems
    .filter((w) => w.level === ragLevel && targetIds.has(w.unitId) && !!w.resolutionDate)
    .sort((a, b) => a.resolutionDate.localeCompare(b.resolutionDate));
  const scopedActions = state.improvementActions.filter(
    (a) => a.level === ragLevel && targetIds.has(a.unitId) && (!stageObj || a.stageId === stageObj.id)
  );

  const kpiAnchorLevel: OrgLevel = scopeUnit && scopeLevel !== 'all' ? scopeLevel : ragLevel;
  const kpiAnchorUnitId = scopeUnit ? scopeUnit.id : targetUnits[0]?.id || state.portfolios[0].id;
  const kpi = getTtmTteTargets(state, kpiAnchorLevel, kpiAnchorUnitId);
  const scopeName = scopeUnit ? scopeUnit.name : 'All Portfolios';

  const scopedDeliverables = state.workItems.filter((w) => {
    if (s.squadId !== 'all') return w.level === 'squad' && w.unitId === s.squadId;
    if (s.domainId !== 'all') {
      if (w.level === 'domain' && w.unitId === s.domainId) return true;
      const sqIds = new Set(getSquadsForScope(state, s.portfolioId, s.labId, s.domainId).map((x) => x.id));
      return w.level === 'squad' && sqIds.has(w.unitId);
    }
    if (s.labId !== 'all') {
      if (w.level === 'lab' && w.unitId === s.labId) return true;
      const domIds = new Set(getDomainsForScope(state, s.portfolioId, s.labId).map((x) => x.id));
      const sqIds = new Set(getSquadsForScope(state, s.portfolioId, s.labId, 'all').map((x) => x.id));
      return (w.level === 'domain' && domIds.has(w.unitId)) || (w.level === 'squad' && sqIds.has(w.unitId));
    }
    if (s.portfolioId !== 'all') return getWorkItemPortfolioId(state, w) === s.portfolioId;
    return true;
  });
  const causality = computeStageCausalityDiagnostics(state, scopedDeliverables);

  return {
    scopeLevel,
    scopeUnit,
    scopeName,
    ragLevel,
    allowedRagLevels,
    targetUnits,
    isAggregated,
    stageFilter,
    stageObj,
    scopedActions,
    series,
    versions,
    resolvedItems,
    kpi,
    causality,
  };
}
