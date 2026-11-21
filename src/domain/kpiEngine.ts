import type {
  AppState,
  BaseOrgUnit,
  OrgLevel,
  QuarterlyKpiItem,
  QuarterlyKpiRecord,
} from '@/types/pdlc';
import { RESULTS_QUARTERS } from '@/data/framework';
import {
  computeRagDistFromCounts,
  computeStandardRagDist,
  evaluateGoalStatus,
} from '@/domain/qualityModel';
import { getLatestHealthcheck, getLineageFor, getUnitsForLevel } from '@/domain/orgHelpers';

export function isAutoDerivedKpiCode(code: string): boolean {
  return code === 'TTM' || code === 'TTE' || code === 'Q-GREEN';
}

export function ensureKpiRecord(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string,
  quarter: string
): QuarterlyKpiRecord {
  const existing = state.quarterlyKpis.find(
    (k) => k.ownerType === ownerType && k.ownerId === ownerId && k.quarter === quarter
  );
  if (existing) return existing;

  // Fallback blueprint cloned from latest quarter for this owner or built-in TTM/TTE
  const template = state.quarterlyKpis.find((k) => k.ownerType === ownerType && k.ownerId === ownerId);
  const qSlug = quarter.replace(/\s+/g, '');
  const items: QuarterlyKpiItem[] = template
    ? template.items.map((it) => ({
        ...it,
        id: `k_${ownerType}_${ownerId}_${qSlug}_${it.code}`,
        actual: null,
        resultNote: '',
        parentKpiRef: it.parentKpiRef ? it.parentKpiRef.replace(/Q[1-4]\d{4}/, qSlug) : null,
      }))
    : ownerType === 'portfolio' || ownerType === 'lab'
      ? [
          {
            id: `k_${ownerType}_${ownerId}_${qSlug}_TTM`,
            code: 'TTM',
            name: 'Time to Market (IDEATE+READY+IN PROGRESS)',
            unit: 'days',
            direction: 'lower',
            goal: 20,
            minExpected: 26,
            builtIn: true,
            docUrl: 'https://docs.pdlc-compass.org/okrs/ttm',
            actual: null,
          },
          {
            id: `k_${ownerType}_${ownerId}_${qSlug}_TTE`,
            code: 'TTE',
            name: 'Time to Elaborate (IDEATE)',
            unit: 'days',
            direction: 'lower',
            goal: 5.0,
            minExpected: 7.0,
            builtIn: true,
            docUrl: 'https://docs.pdlc-compass.org/okrs/tte',
            actual: null,
          },
        ]
      : [];

  return {
    id: `kset_${ownerType}_${ownerId}_${qSlug}`,
    ownerType,
    ownerId,
    quarter,
    items,
  };
}

export function getLiveAutoMetricValue(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string,
  quarter: string,
  kItem: QuarterlyKpiItem
): number | null {
  const isCurrentQ = quarter === RESULTS_QUARTERS[RESULTS_QUARTERS.length - 1];
  if (!isCurrentQ || !isAutoDerivedKpiCode(kItem.code)) return null;
  const hc = getLatestHealthcheck(state, ownerType, ownerId);
  if (kItem.code === 'TTM') return hc.ttmDays;
  if (kItem.code === 'TTE') return hc.tteDays;
  if (kItem.code === 'Q-GREEN') {
    const dist = computeStandardRagDist(ownerType, hc.ratings);
    return dist.bluePct + dist.greenPct;
  }
  return null;
}

export function isManualOverrideOnAutoKpi(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string,
  quarter: string,
  kItem: QuarterlyKpiItem
): boolean {
  const liveVal = getLiveAutoMetricValue(state, ownerType, ownerId, quarter, kItem);
  if (liveVal === null) return false;
  return (
    kItem.actual !== undefined &&
    kItem.actual !== null &&
    Number(kItem.actual) !== Number(liveVal)
  );
}

export function getResultKpiActual(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string,
  quarter: string,
  kItem: QuarterlyKpiItem
): number | null {
  if (kItem.actual !== undefined && kItem.actual !== null) return kItem.actual;
  return getLiveAutoMetricValue(state, ownerType, ownerId, quarter, kItem);
}

export function getTtmTteTargets(
  state: AppState,
  level: OrgLevel,
  unitId: string
): {
  ttm: { direction: 'lower'; goal: number; minExpected: number };
  tte: { direction: 'lower'; goal: number; minExpected: number };
} {
  let targetLevel: OrgLevel = level;
  let targetId = unitId;
  if (level === 'domain' || level === 'squad') {
    const u = getUnitsForLevel(state, level).find((x) => x.id === unitId);
    if (u) {
      const lin = getLineageFor(state, level, u);
      if (lin.lab) {
        targetLevel = 'lab';
        targetId = lin.lab.id;
      } else if (lin.portfolio) {
        targetLevel = 'portfolio';
        targetId = lin.portfolio.id;
      }
    }
  }
  const rec = ensureKpiRecord(state, targetLevel, targetId, state.activeQuarter);
  const ttmItem = rec.items.find((i) => i.code === 'TTM');
  const tteItem = rec.items.find((i) => i.code === 'TTE');
  return {
    ttm: { direction: 'lower', goal: ttmItem?.goal ?? 20, minExpected: ttmItem?.minExpected ?? 26 },
    tte: { direction: 'lower', goal: tteItem?.goal ?? 5.0, minExpected: tteItem?.minExpected ?? 7.0 },
  };
}

export function hasActiveWorkForGoal(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string,
  code: string
): boolean {
  const kpiLookup = new Map<
    string,
    { ownerType: OrgLevel; ownerId: string; code: string; parentKpiRef?: string | null }
  >();
  state.quarterlyKpis.forEach((r) => {
    r.items.forEach((it) => {
      kpiLookup.set(it.id, {
        ownerType: r.ownerType,
        ownerId: r.ownerId,
        code: it.code,
        parentKpiRef: it.parentKpiRef,
      });
    });
  });

  const matchesGoalChain = (kpiId?: string | null): boolean => {
    if (!kpiId) return false;
    const visited = new Set<string>();
    let cur: string | null | undefined = kpiId;
    while (cur && !visited.has(cur)) {
      visited.add(cur);
      const info = kpiLookup.get(cur);
      if (!info) break;
      if (info.ownerType === ownerType && info.ownerId === ownerId && info.code === code) {
        return true;
      }
      cur = info.parentKpiRef;
    }
    return false;
  };

  return state.workItems.some((w) => {
    const isInFlight = !w.resolutionDate && w.status !== 'Completed';
    if (!isInFlight) return false;
    if (matchesGoalChain(w.primaryKpiId)) return true;
    return (w.secondaryKpiIds || []).some((id) => matchesGoalChain(id));
  });
}

export function getQuarterAttainmentStats(
  state: AppState,
  targets: Array<{ ownerType: OrgLevel; owner: BaseOrgUnit }>,
  quarter: string
) {
  let b = 0;
  let g = 0;
  let a = 0;
  let r = 0;
  let measured = 0;
  let total = 0;
  targets.forEach(({ ownerType, owner }) => {
    const rec = ensureKpiRecord(state, ownerType, owner.id, quarter);
    rec.items.forEach((k) => {
      total += 1;
      const act = getResultKpiActual(state, ownerType, owner.id, quarter, k);
      if (act !== null) {
        measured += 1;
        const activeWork = hasActiveWorkForGoal(state, ownerType, owner.id, k.code);
        const st = evaluateGoalStatus(act, k, activeWork);
        if (st.rag === 'blue') b += 1;
        else if (st.rag === 'green') g += 1;
        else if (st.rag === 'amber') a += 1;
        else r += 1;
      }
    });
  });
  const dist = computeRagDistFromCounts(b + g, a, r);
  return {
    blue: b,
    green: g,
    amber: a,
    red: r,
    measured,
    total,
    greenPct: dist.greenPct,
    amberPct: dist.amberPct,
    redPct: dist.redPct,
  };
}

export function getParentKpiOptions(
  state: AppState,
  ownerType: OrgLevel,
  ownerId: string,
  quarter: string
): Array<{ id: string; code: string; name: string; ownerName: string }> {
  if (ownerType === 'portfolio') return [];
  const unit = getUnitsForLevel(state, ownerType).find((u) => u.id === ownerId);
  if (!unit) return [];
  const lin = getLineageFor(state, ownerType, unit);
  const parentLevel: OrgLevel = ownerType === 'lab' ? 'portfolio' : ownerType === 'domain' ? 'lab' : 'domain';
  const parentUnit = ownerType === 'lab' ? lin.portfolio : ownerType === 'domain' ? lin.lab : lin.domain;
  if (!parentUnit) return [];
  const rec = ensureKpiRecord(state, parentLevel, parentUnit.id, quarter);
  return rec.items.map((k) => ({ id: k.id, code: k.code, name: k.name, ownerName: parentUnit.name }));
}

export function getAlignedChildrenForKpi(
  state: AppState,
  kpiId: string,
  quarter: string
): Array<{ ownerName: string; kpiName: string; code: string }> {
  const out: Array<{ ownerName: string; kpiName: string; code: string }> = [];
  state.quarterlyKpis
    .filter((r) => r.quarter === quarter)
    .forEach((r) => {
      const u = getUnitsForLevel(state, r.ownerType).find((x) => x.id === r.ownerId);
      r.items.forEach((k) => {
        if (k.parentKpiRef === kpiId) {
          out.push({ ownerName: u?.name || r.ownerId, kpiName: k.name, code: k.code });
        }
      });
    });
  return out;
}

export function findKpiById(
  state: AppState,
  kpiId?: string | null
): { id: string; code: string; name: string; unit: string; ownerType: OrgLevel; ownerId: string; ownerName: string } | null {
  if (!kpiId) return null;
  for (const r of state.quarterlyKpis) {
    const found = r.items.find((i) => i.id === kpiId);
    if (found) {
      const u = getUnitsForLevel(state, r.ownerType).find((x) => x.id === r.ownerId);
      return {
        id: found.id,
        code: found.code,
        name: found.name,
        unit: found.unit,
        ownerType: r.ownerType,
        ownerId: r.ownerId,
        ownerName: u?.name || r.ownerId,
      };
    }
  }
  return null;
}
