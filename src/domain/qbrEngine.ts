import type {
  AppState,
  ApproachVersion,
  GoalRagScore,
  ImprovementAction,
  OrgLevel,
  Portfolio,
  RagDistribution,
  RagScore,
  StageDefinition,
  WorkItem,
} from '@/types/pdlc';
import { LEVEL_INFO, STAGES } from '@/data/framework';
import {
  computeRagDistFromCounts,
  computeStageRagMap,
  computeStandardRagDist,
  dominantRagFromDist,
  evaluateGoalStatus,
  evaluateKpiStatus,
  formatKpiVal,
  getQuarterForIsoDate,
  isImprovementActionOverdue,
  shiftQuarter,
} from '@/domain/qualityModel';
import {
  getBlueprintRoles,
  getDomainsForScope,
  getLabsForPortfolio,
  getLatestHealthcheck,
  getScopeDisplayName,
  getSquadsForScope,
  getUnitsForLevel,
} from '@/domain/orgHelpers';
import {
  ensureKpiRecord,
  getResultKpiActual,
  getTtmTteTargets,
  hasActiveWorkForGoal,
} from '@/domain/kpiEngine';
import {
  computeWorkItemFlow,
  computeWorkMixAndOutcomeSummary,
  getWorkItemPortfolioId,
  type WorkMixOutcomeSummary,
} from '@/domain/workItemEngine';

export interface QbrOkrPoint {
  quarter: string;
  val: number | null;
  rag: GoalRagScore | null;
  label: string;
}

export interface QbrOkrRow {
  ownerType: OrgLevel;
  ownerId: string;
  ownerName: string;
  code: string;
  name: string;
  unit: string;
  direction: 'lower' | 'higher';
  goal: number;
  minExpected: number;
  docUrl: string | null;
  histVals: QbrOkrPoint[];
  current: QbrOkrPoint;
  projVals: QbrOkrPoint[];
}

export interface QbrTrajectoryPoint {
  quarter: string;
  isProjected: boolean;
  isCurrent: boolean;
  blue: number;
  green: number;
  amber: number;
  red: number;
  total: number;
  greenPct: number;
  amberPct: number;
  redPct: number;
}

export interface QbrDeliveryGroup {
  portfolio: Portfolio;
  epics: Array<{
    portfolioEpic: { id: string; key: string; title: string; primaryKpiId: string | null };
    businessEpics: WorkItem[];
  }>;
}

export interface QbrPortfolioWowGroup {
  portfolio: Portfolio;
  labCount: number;
  labNames: string[];
  businessEpicCount: number;
  businessEpicKeys: string[];
  openActionsCount: number;
  dist: RagDistribution;
  stageOverview: Array<RagDistribution & { stage: StageDefinition; rag: RagScore }>;
  avgTte: number;
  avgTtm: number;
  tteSt: { rag: RagScore; label: string };
  ttmSt: { rag: RagScore; label: string };
}

export interface QbrData {
  quarter: string;
  scopeName: string;
  histQuarters: string[];
  projQuarters: string[];
  all6Quarters: string[];
  okrRows: QbrOkrRow[];
  okrScopeLevel: OrgLevel;
  okrScopeLabel: string;
  trajectorySeries: QbrTrajectoryPoint[];
  completedBusEpics: WorkItem[];
  deliveryGroups: QbrDeliveryGroup[];
  dueUnresolvedBusEpics: WorkItem[];
  dueUnresolvedGroups: QbrDeliveryGroup[];
  deliveryWorkMix: WorkMixOutcomeSummary;
  wowOverall: RagDistribution & {
    labCount: number;
    businessEpicCount: number;
    avgTte: number;
    avgTtm: number;
    bpFillPct: number;
    bpFilled: number;
    bpTotal: number;
    devPending: number;
    devEscalated: number;
    devApproved: number;
    openActionsCount: number;
  };
  stageOverview: Array<RagDistribution & { stage: StageDefinition; rag: RagScore }>;
  portfolioWowGroups: QbrPortfolioWowGroup[];
  recentVersions: ApproachVersion[];
  openScopedActions: Array<ImprovementAction & { unitName: string; levelLabel: string; overdue: boolean }>;
}

export function computeQbrData(state: AppState, selectedQ: string): QbrData {
  const s = state.scope;
  const scopedPfs = s.portfolioId === 'all' ? state.portfolios : state.portfolios.filter((p) => p.id === s.portfolioId);
  const scopedLabs = s.labId !== 'all' ? state.journeyLabs.filter((l) => l.id === s.labId) : getLabsForPortfolio(state, s.portfolioId);
  const scopedDoms = s.domainId !== 'all' ? state.domains.filter((d) => d.id === s.domainId) : getDomainsForScope(state, s.portfolioId, s.labId);
  const scopedSqs = s.squadId !== 'all' ? state.squads.filter((sq) => sq.id === s.squadId) : getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);

  const allTargets = [
    ...scopedPfs.map((o) => ({ ownerType: 'portfolio' as const, owner: o })),
    ...scopedLabs.map((o) => ({ ownerType: 'lab' as const, owner: o })),
    ...scopedDoms.map((o) => ({ ownerType: 'domain' as const, owner: o })),
    ...scopedSqs.map((o) => ({ ownerType: 'squad' as const, owner: o })),
  ];

  const histQuarters = [-3, -2, -1, 0].map((d) => shiftQuarter(selectedQ, d));
  const projQuarters = [1, 2].map((d) => shiftQuarter(selectedQ, d));
  const all6Quarters = [...histQuarters, ...projQuarters];

  // Show only the single highest OKR org level based on the current Scope Selector
  let okrScopeLevel: OrgLevel = 'portfolio';
  let okrTargets: Array<{ ownerType: OrgLevel; owner: (typeof scopedPfs)[number] | (typeof scopedLabs)[number] | (typeof scopedDoms)[number] | (typeof scopedSqs)[number] }> =
    scopedPfs.map((o) => ({ ownerType: 'portfolio' as const, owner: o }));
  let okrScopeLabel = 'Portfolio Goals';

  if (s.squadId !== 'all') {
    okrScopeLevel = 'squad';
    okrTargets = scopedSqs.map((o) => ({ ownerType: 'squad' as const, owner: o }));
    okrScopeLabel = 'Squad Goals';
  } else if (s.domainId !== 'all') {
    okrScopeLevel = 'domain';
    okrTargets = scopedDoms.map((o) => ({ ownerType: 'domain' as const, owner: o }));
    okrScopeLabel = 'Domain Goals';
  } else if (s.labId !== 'all') {
    okrScopeLevel = 'lab';
    okrTargets = scopedLabs.map((o) => ({ ownerType: 'lab' as const, owner: o }));
    okrScopeLabel = 'Journey Lab Goals';
  }

  const okrRows: QbrOkrRow[] = [];
  okrTargets.forEach(({ ownerType, owner }) => {
    const curRec = ensureKpiRecord(state, ownerType, owner.id, selectedQ);
    curRec.items.forEach((curItem) => {
      const activeWork = hasActiveWorkForGoal(state, ownerType, owner.id, curItem.code);
      const histVals: QbrOkrPoint[] = histQuarters.map((qLabel) => {
        const qRec = state.quarterlyKpis.find(
          (r) => r.ownerType === ownerType && r.ownerId === owner.id && r.quarter === qLabel
        );
        const mItem = qRec?.items.find((it) => it.code === curItem.code);
        if (!mItem) return { quarter: qLabel, val: null, rag: null, label: 'Unmeasured' };
        const val = getResultKpiActual(state, ownerType, owner.id, qLabel, mItem);
        const st = val !== null ? evaluateGoalStatus(val, mItem, activeWork) : null;
        return { quarter: qLabel, val, rag: st?.rag || null, label: st?.label || 'Unmeasured' };
      });
      const validPts = histVals
        .map((h, i) => ({ x: i, y: h.val }))
        .filter((p): p is { x: number; y: number } => p.y !== null && !Number.isNaN(p.y));
      let slope = 0;
      if (validPts.length >= 2) {
        const first = validPts[0];
        const last = validPts[validPts.length - 1];
        slope = ((last.y - first.y) / Math.max(1, last.x - first.x)) * 0.75;
      }
      const lastVal = validPts.length ? validPts[validPts.length - 1].y : null;
      const decimals =
        curItem.unit === '%' && (curItem.goal > 95 || curItem.goal < 1)
          ? 2
          : curItem.unit === 'cnt'
            ? 0
            : 1;
      const projVals: QbrOkrPoint[] = projQuarters.map((qLabel, pIdx) => {
        const fRec = state.quarterlyKpis.find(
          (r) => r.ownerType === ownerType && r.ownerId === owner.id && r.quarter === qLabel
        );
        const fItem = fRec?.items.find((it) => it.code === curItem.code) || curItem;
        let proj = lastVal !== null ? +(lastVal + slope * (pIdx + 1)).toFixed(decimals) : null;
        if (proj !== null && curItem.unit === '%') proj = Math.max(0, Math.min(100, proj));
        if (proj !== null && curItem.direction === 'lower') proj = Math.max(0, proj);
        const st = proj !== null ? evaluateGoalStatus(proj, fItem, activeWork) : null;
        return { quarter: qLabel, val: proj, rag: st?.rag || null, label: st?.label || 'Projected' };
      });

      okrRows.push({
        ownerType,
        ownerId: owner.id,
        ownerName: owner.name,
        code: curItem.code,
        name: curItem.name,
        unit: curItem.unit,
        direction: curItem.direction,
        goal: curItem.goal,
        minExpected: curItem.minExpected,
        docUrl: curItem.docUrl || null,
        histVals,
        current: histVals[3],
        projVals,
      });
    });
  });

  const trajectorySeries: QbrTrajectoryPoint[] = all6Quarters.map((qLabel, idx) => {
    const isProjected = idx >= 4;
    let b = 0;
    let g = 0;
    let a = 0;
    let r = 0;
    let total = 0;
    okrRows.forEach((row) => {
      const pt = isProjected ? row.projVals[idx - 4] : row.histVals[idx];
      if (pt && pt.rag) {
        total += 1;
        if (pt.rag === 'blue') b += 1;
        else if (pt.rag === 'green') g += 1;
        else if (pt.rag === 'amber') a += 1;
        else r += 1;
      }
    });
    const dist = computeRagDistFromCounts(b + g, a, r);
    return {
      quarter: qLabel,
      isProjected,
      isCurrent: idx === 3,
      blue: b,
      green: g,
      amber: a,
      red: r,
      total,
      greenPct: dist.greenPct,
      amberPct: dist.amberPct,
      redPct: dist.redPct,
    };
  });

  const pfIdSet = new Set(scopedPfs.map((p) => p.id));
  const labIdSet = new Set(scopedLabs.map((l) => l.id));
  const scopedBusEpics = state.workItems.filter(
    (w) => w.level === 'lab' && labIdSet.has(w.unitId) && pfIdSet.has(getWorkItemPortfolioId(state, w))
  );
  const completedBusEpics = scopedBusEpics
    .filter((w) => !!w.resolutionDate && getQuarterForIsoDate(w.resolutionDate) === selectedQ)
    .sort((a, b) => (b.resolutionDate || '').localeCompare(a.resolutionDate || ''));
  const dueUnresolvedBusEpics = scopedBusEpics
    .filter((w) => !w.resolutionDate && !!w.dueDate && getQuarterForIsoDate(w.dueDate) === selectedQ)
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  const groupBusEpicsByPortfolio = (items: WorkItem[]): QbrDeliveryGroup[] => {
    const groups: QbrDeliveryGroup[] = [];
    scopedPfs.forEach((pf) => {
      const pfItems = items.filter((be) => getWorkItemPortfolioId(state, be) === pf.id);
      if (!pfItems.length) return;
      const epicMap = new Map<string, QbrDeliveryGroup['epics'][number]>();
      pfItems.forEach((be) => {
        const pe = state.workItems.find((w) => w.id === be.parentWorkItemId) || {
          id: '__unlinked__',
          key: 'UNLINKED',
          title: 'Standalone Portfolio Delivery',
          primaryKpiId: null,
        };
        if (!epicMap.has(pe.id)) {
          epicMap.set(pe.id, {
            portfolioEpic: { id: pe.id, key: pe.key, title: pe.title, primaryKpiId: pe.primaryKpiId },
            businessEpics: [],
          });
        }
        epicMap.get(pe.id)!.businessEpics.push(be);
      });
      groups.push({ portfolio: pf, epics: Array.from(epicMap.values()) });
    });
    return groups;
  };

  let totalBlue = 0;
  let totalGreen = 0;
  let totalAmber = 0;
  let totalRed = 0;
  let tteSum = 0;
  let ttmSum = 0;
  let totalLabCount = 0;
  const stageCounts: Record<string, { blue: number; green: number; amber: number; red: number }> = {};
  STAGES.forEach((st) => {
    stageCounts[st.id] = { blue: 0, green: 0, amber: 0, red: 0 };
  });
  const portfolioWowGroups: QbrPortfolioWowGroup[] = [];
  let bpTotal = 0;
  let bpFilled = 0;
  let devPending = 0;
  let devEscalated = 0;
  let devApproved = 0;

  scopedPfs.forEach((pf) => {
    const pfLabs = scopedLabs.filter((l) => l.portfolioId === pf.id);
    const pfBusEpics = scopedBusEpics.filter((be) => getWorkItemPortfolioId(state, be) === pf.id);
    if (!pfLabs.length) return;
    let pfB = 0;
    let pfG = 0;
    let pfA = 0;
    let pfR = 0;
    let pfTteSum = 0;
    let pfTtmSum = 0;
    const pfStageCounts: Record<string, { blue: number; green: number; amber: number; red: number }> = {};
    STAGES.forEach((st) => {
      pfStageCounts[st.id] = { blue: 0, green: 0, amber: 0, red: 0 };
    });

    pfLabs.forEach((lab) => {
      const hc = getLatestHealthcheck(state, 'lab', lab.id);
      const dist = computeStandardRagDist('lab', hc.ratings);
      const smap = computeStageRagMap('lab', hc.ratings);

      pfB += dist.blue;
      pfG += dist.green;
      pfA += dist.amber;
      pfR += dist.red;
      pfTteSum += hc.tteDays || 0;
      pfTtmSum += hc.ttmDays || 0;

      totalBlue += dist.blue;
      totalGreen += dist.green;
      totalAmber += dist.amber;
      totalRed += dist.red;
      tteSum += hc.tteDays || 0;
      ttmSum += hc.ttmDays || 0;
      totalLabCount += 1;

      STAGES.forEach((st) => {
        pfStageCounts[st.id].blue += smap[st.id].blue;
        pfStageCounts[st.id].green += smap[st.id].green;
        pfStageCounts[st.id].amber += smap[st.id].amber;
        pfStageCounts[st.id].red += smap[st.id].red;
        stageCounts[st.id].blue += smap[st.id].blue;
        stageCounts[st.id].green += smap[st.id].green;
        stageCounts[st.id].amber += smap[st.id].amber;
        stageCounts[st.id].red += smap[st.id].red;
      });
    });

    const pfDist = computeRagDistFromCounts(pfG, pfA, pfR, pfB);
    const pfAvgTte = +(pfTteSum / pfLabs.length).toFixed(1);
    const pfAvgTtm = +(pfTtmSum / pfLabs.length).toFixed(1);
    const pfKpi = getTtmTteTargets(state, 'portfolio', pf.id);
    const pfLabIds = new Set(pfLabs.map((l) => l.id));
    const pfOpenActions = state.improvementActions.filter(
      (a) =>
        a.status !== 'done' &&
        ((a.level === 'portfolio' && a.unitId === pf.id) || (a.level === 'lab' && pfLabIds.has(a.unitId)))
    ).length;

    portfolioWowGroups.push({
      portfolio: pf,
      labCount: pfLabs.length,
      labNames: pfLabs.map((l) => l.name),
      businessEpicCount: pfBusEpics.length,
      businessEpicKeys: pfBusEpics.map((be) => be.key),
      openActionsCount: pfOpenActions,
      dist: pfDist,
      stageOverview: STAGES.map((st) => {
        const c = pfStageCounts[st.id];
        const d = computeRagDistFromCounts(c.green, c.amber, c.red, c.blue);
        return { stage: st, ...d, rag: dominantRagFromDist(d) };
      }),
      avgTte: pfAvgTte,
      avgTtm: pfAvgTtm,
      tteSt: evaluateKpiStatus(pfAvgTte, pfKpi.tte),
      ttmSt: evaluateKpiStatus(pfAvgTtm, pfKpi.ttm),
    });
  });

  allTargets.forEach(({ ownerType, owner }) => {
    const bpRoles = getBlueprintRoles(state, ownerType) || [];
    bpTotal += bpRoles.length;
    bpRoles.forEach((r) => {
      const val = (owner.blueprintAssignments?.[r.id] || '').trim();
      if (val && val.toLowerCase() !== 'vacant') bpFilled += 1;
    });
    (owner.nonBlueprintRoles || []).forEach((d) => {
      if (d.status === 'pending_pmo') devPending += 1;
      else if (d.status === 'escalated_coo') devEscalated += 1;
      else if (d.status === 'approved_coo') devApproved += 1;
    });
  });

  const scopedUnitKeys = new Set(allTargets.map((t) => `${t.ownerType}:${t.owner.id}`));
  const openScopedActions = state.improvementActions
    .filter((a) => a.status !== 'done' && scopedUnitKeys.has(`${a.level}:${a.unitId}`))
    .map((a) => {
      const u = getUnitsForLevel(state, a.level).find((x) => x.id === a.unitId);
      return {
        ...a,
        unitName: u?.name || a.unitId,
        levelLabel: LEVEL_INFO[a.level].label,
        overdue: isImprovementActionOverdue(a),
      };
    })
    .sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'));

  const wowDist = computeRagDistFromCounts(totalGreen, totalAmber, totalRed, totalBlue);
  const stageOverview = STAGES.map((st) => {
    const c = stageCounts[st.id];
    const dist = computeRagDistFromCounts(c.green, c.amber, c.red, c.blue);
    return { stage: st, ...dist, rag: dominantRagFromDist(dist) };
  });

  const recentVersions = state.approachVersions
    .filter((v) => scopedUnitKeys.has(`${v.level}:${v.unitId}`))
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))
    .slice(0, 6);

  return {
    quarter: selectedQ,
    scopeName: getScopeDisplayName(state),
    histQuarters,
    projQuarters,
    all6Quarters,
    okrRows,
    okrScopeLevel,
    okrScopeLabel,
    trajectorySeries,
    completedBusEpics,
    deliveryGroups: groupBusEpicsByPortfolio(completedBusEpics),
    dueUnresolvedBusEpics,
    dueUnresolvedGroups: groupBusEpicsByPortfolio(dueUnresolvedBusEpics),
    deliveryWorkMix: computeWorkMixAndOutcomeSummary(state, [...completedBusEpics, ...dueUnresolvedBusEpics]),
    wowOverall: {
      ...wowDist,
      labCount: totalLabCount,
      businessEpicCount: scopedBusEpics.length,
      avgTte: totalLabCount ? +(tteSum / totalLabCount).toFixed(1) : 0,
      avgTtm: totalLabCount ? +(ttmSum / totalLabCount).toFixed(1) : 0,
      bpFillPct: bpTotal ? Math.round((bpFilled / bpTotal) * 100) : 100,
      bpFilled,
      bpTotal,
      devPending,
      devEscalated,
      devApproved,
      openActionsCount: openScopedActions.length,
    },
    stageOverview,
    portfolioWowGroups,
    recentVersions,
    openScopedActions,
  };
}

function buildQbrGoalTrendSvgHtml(qbr: QbrData, dark: boolean): string {
  const series = qbr.trajectorySeries;
  const W = 920;
  const H = 315;
  const pad = { top: 56, right: 32, bottom: 72, left: 52 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxTotal = Math.max(4, ...series.map((p) => p.total));
  const step = maxTotal <= 10 ? 2 : maxTotal <= 25 ? 5 : 10;
  const yMax = Math.ceil(maxTotal / step) * step;
  const slotW = plotW / series.length;
  const barW = Math.min(72, slotW * 0.52);
  const xCenter = (i: number) => pad.left + slotW * (i + 0.5);
  const yVal = (v: number) => pad.top + plotH - (v / yMax) * plotH;

  const cGrid = dark ? '#38414a' : '#dcdfe4';
  const cAxis = dark ? '#8c9bab' : '#626f86';
  const cText = dark ? '#b6c2cf' : '#172b4d';
  const cBlue = dark ? '#579dff' : '#0c66e4';
  const cBlueSoft = dark ? '#1c2b41' : '#e9f2ff';
  const cPurp = dark ? '#9f8fef' : '#6e5dc6';
  const cPurpSoft = dark ? '#352c63' : '#f3f0ff';
  const cGrnFill = dark ? '#1f845a' : '#22a06b';
  const cAmbFill = dark ? '#cf9f02' : '#e2b203';
  const cRedFill = dark ? '#c9372c' : '#e2483d';
  const cGrnBg = dark ? '#1c3329' : '#dcfff1';
  const cGrnTxt = dark ? '#7ee2b8' : '#216e4e';
  const cAmbBg = dark ? '#332e1b' : '#fff7d6';
  const cAmbTxt = dark ? '#f5cd47' : '#7f5f01';
  const cRedBg = dark ? '#42221f' : '#ffeceb';
  const cRedTxt = dark ? '#fd9891' : '#ae2e24';

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += step) yTicks.push(v);

  const curColX = pad.left + slotW * 3;
  const projStartX = pad.left + slotW * 4;
  const projWidth = W - pad.right - projStartX;
  const projCenterX = projStartX + projWidth / 2;
  const curX = xCenter(3);

  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
    <rect x="${curColX}" y="${pad.top}" width="${slotW}" height="${plotH}" fill="${cBlueSoft}" fill-opacity="0.42" />
    <rect x="${projStartX}" y="${pad.top}" width="${projWidth}" height="${plotH}" fill="${cPurpSoft}" fill-opacity="0.58" />
    ${yTicks
      .map(
        (v) =>
          `<line x1="${pad.left}" y1="${yVal(v)}" x2="${W - pad.right}" y2="${yVal(v)}" stroke="${cGrid}" stroke-dasharray="${v === 0 ? '0' : '3 3'}" /><text x="${pad.left - 10}" y="${yVal(v) + 4}" text-anchor="end" font-size="10.5" font-weight="600" fill="${cAxis}">${v}</text>`
      )
      .join('')}
    <rect x="${curX - 38}" y="8" width="76" height="20" rx="3" fill="${cBlueSoft}" stroke="${cBlue}" />
    <text x="${curX}" y="21.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="${cBlue}" letter-spacing="0.04em">CURRENT</text>
    <rect x="${projCenterX - 80}" y="8" width="160" height="20" rx="3" fill="${cPurpSoft}" stroke="${cPurp}" />
    <text x="${projCenterX}" y="21.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="${cPurp}" letter-spacing="0.05em">2-QUARTER PROJECTION</text>
    ${series
      .map((p, i) => {
        const cx = xCenter(i);
        const bx = cx - barW / 2;
        const bTop = yVal(p.blue);
        const bH = Math.max(0, yVal(0) - bTop);
        const gTop = yVal(p.blue + p.green);
        const gH = Math.max(0, bTop - gTop);
        const aTop = yVal(p.blue + p.green + p.amber);
        const aH = Math.max(0, gTop - aTop);
        const rTop = yVal(p.blue + p.green + p.amber + p.red);
        const rH = Math.max(0, aTop - rTop);
        const opacity = p.isProjected ? 0.72 : 0.94;
        const strokeAttr = p.isProjected ? `stroke="${cPurp}" stroke-width="1.2" stroke-dasharray="3 2"` : '';
        const subLbl = i < 3 ? `${i - 3}Q` : i === 3 ? 'Current' : `+${i - 3}Q Proj`;
        const pillW = 20;
        const pillGap = 2;
        const pillsTotalW = pillW * 4 + pillGap * 3;
        const px = cx - pillsTotalW / 2;
        const py = pad.top + plotH + 40;
        return `<g>
          ${p.blue > 0 ? `<rect x="${bx}" y="${bTop}" width="${barW}" height="${bH}" fill="${cBlue}" fill-opacity="${opacity}" ${strokeAttr} />` : ''}
          ${p.green > 0 ? `<rect x="${bx}" y="${gTop}" width="${barW}" height="${gH}" fill="${cGrnFill}" fill-opacity="${opacity}" ${strokeAttr} />` : ''}
          ${p.amber > 0 ? `<rect x="${bx}" y="${aTop}" width="${barW}" height="${aH}" fill="${cAmbFill}" fill-opacity="${opacity}" ${strokeAttr} />` : ''}
          ${p.red > 0 ? `<rect x="${bx}" y="${rTop}" width="${barW}" height="${rH}" fill="${cRedFill}" fill-opacity="${opacity}" ${strokeAttr} />` : ''}
          ${bH >= 15 ? `<text x="${cx}" y="${bTop + bH / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">${p.blue}</text>` : ''}
          ${gH >= 15 ? `<text x="${cx}" y="${gTop + gH / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">${p.green}</text>` : ''}
          ${aH >= 15 ? `<text x="${cx}" y="${aTop + aH / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#172b4d">${p.amber}</text>` : ''}
          ${rH >= 15 ? `<text x="${cx}" y="${rTop + rH / 2 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#ffffff">${p.red}</text>` : ''}
          <text x="${cx}" y="${rTop - 8}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${p.isProjected ? cPurp : cAxis}">${p.total} Goals</text>
          <text x="${cx}" y="${pad.top + plotH + 18}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${p.isCurrent ? cBlue : cText}">${p.quarter}</text>
          <text x="${cx}" y="${pad.top + plotH + 32}" text-anchor="middle" font-size="9.5" font-weight="600" fill="${p.isProjected ? cPurp : cAxis}">${subLbl}</text>
          <rect x="${px}" y="${py}" width="${pillW}" height="17" rx="3" fill="${cBlueSoft}" /><text x="${px + pillW / 2}" y="${py + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="${cBlue}">${p.blue}</text>
          <rect x="${px + pillW + pillGap}" y="${py}" width="${pillW}" height="17" rx="3" fill="${cGrnBg}" /><text x="${px + pillW + pillGap + pillW / 2}" y="${py + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="${cGrnTxt}">${p.green}</text>
          <rect x="${px + (pillW + pillGap) * 2}" y="${py}" width="${pillW}" height="17" rx="3" fill="${cAmbBg}" /><text x="${px + (pillW + pillGap) * 2 + pillW / 2}" y="${py + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="${cAmbTxt}">${p.amber}</text>
          <rect x="${px + (pillW + pillGap) * 3}" y="${py}" width="${pillW}" height="17" rx="3" fill="${cRedBg}" /><text x="${px + (pillW + pillGap) * 3 + pillW / 2}" y="${py + 12}" text-anchor="middle" font-size="10" font-weight="700" fill="${cRedTxt}">${p.red}</text>
        </g>`;
      })
      .join('')}
  </svg>`;
}

export function buildQbrPresentationHtml(state: AppState, qbr: QbrData, startDark: boolean): string {
  const curPt = qbr.trajectorySeries[3];
  const prevPt = qbr.trajectorySeries[2];
  const proj2Pt = qbr.trajectorySeries[5];
  const qoqGoalDelta = curPt.blue - prevPt.blue;
  const slideOkrRows = qbr.okrRows.slice(0, 12);
  const extraOkrCount = Math.max(0, qbr.okrRows.length - slideOkrRows.length);
  const focusStages = [...qbr.stageOverview].sort((a, b) => b.redPct - a.redPct || a.greenPct - b.greenPct).slice(0, 2);
  const strongStages = [...qbr.stageOverview].sort((a, b) => b.greenPct - a.greenPct || a.redPct - b.redPct).slice(0, 2);
  const recUpdates = qbr.completedBusEpics
    .map((b) => ({ key: b.key, title: b.title, rec: b.recommendedApproachChange }))
    .filter((x) => x.rec);
  const loz = (rag: string, txt: string) => `<span class="loz loz-${rag}">${txt}</span>`;
  const ragDist = (d: RagDistribution) =>
    `${loz('green', `${d.greenPct}%`)} ${loz('amber', `${d.amberPct}%`)} ${loz('red', `${d.redPct}%`)}`;
  const kpiPairSlide = (val: string | number, badgeHtml: string) =>
    `<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;"><span>${val}</span> ${badgeHtml}</span>`;
  const kpiRagSlide = (d: RagDistribution) =>
    `<div class="kpi-val" style="font-size:22px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:6px 0 4px;">${kpiPairSlide(`${d.greenPct}%`, loz('green', 'Green'))} ${kpiPairSlide(`${d.amberPct}%`, loz('amber', 'Amber'))} ${kpiPairSlide(`${d.redPct}%`, loz('red', 'Red'))}</div>`;
  const goalCountsHtml = (pt: QbrTrajectoryPoint) =>
    `<div class="kpi-val" style="font-size:20px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:6px 0 4px;">${kpiPairSlide(pt.blue, loz('blue', 'Met/Exceeded'))} ${kpiPairSlide(pt.green, loz('green', 'Above Min'))} ${kpiPairSlide(pt.amber, loz('amber', 'In Progress'))} ${kpiPairSlide(pt.red, loz('red', 'No Work'))}</div>`;
  const chartSvg = buildQbrGoalTrendSvgHtml(qbr, false);

  return `<!DOCTYPE html>
<html lang="en"${startDark ? ' data-theme="dark"' : ''}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Quarterly Business Review — ${qbr.quarter} (${qbr.scopeName})</title>
<style>
  :root {
    color-scheme: light;
    --bg: #f1f2f4; --slide-bg: #ffffff; --surface: #f7f8f9; --border: #dcdfe4;
    --text: #172b4d; --muted: #44546f; --soft: #626f86;
    --blue: #0c66e4; --blue-bg: #e9f2ff; --blue-txt: #0055cc;
    --purp: #6e5dc6; --purp-bg: #f3f0ff; --purp-txt: #5e4db2;
    --green: #1f845a; --green-bg: #dcfff1; --green-txt: #216e4e;
    --amber: #cf9f02; --amber-bg: #fff7d6; --amber-txt: #7f5f01;
    --red: #c9372c; --red-bg: #ffeceb; --red-txt: #ae2e24;
    --teal: #227d9b; --teal-bg: #c6edfb;
    --p-wow: #6e5dc6; --p-wow-pill: #5e4db2;
    --p-delivery: #227d9b; --p-delivery-pill: #206a83;
    --p-goals: #ae4787; --p-goals-pill: #ae4787;
    --btn-primary-txt: #ffffff;
    --font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, sans-serif;
    --mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  }
  [data-theme="dark"] {
    color-scheme: dark;
    --bg: #161a1d; --slide-bg: #1d2125; --surface: #22272b; --border: #38414a;
    --text: #dee4ea; --muted: #9fadbc; --soft: #8c9bab;
    --blue: #579dff; --blue-bg: #1c2b41; --blue-txt: #85b8ff;
    --purp: #9f8fef; --purp-bg: #352c63; --purp-txt: #dfd8fd;
    --green: #4bce97; --green-bg: #1c3329; --green-txt: #7ee2b8;
    --amber: #f5cd47; --amber-bg: #332e1b; --amber-txt: #f5cd47;
    --red: #f87168; --red-bg: #42221f; --red-txt: #fd9891;
    --teal: #6cc3e0; --teal-bg: #164555;
    --p-wow: #b8acf6; --p-wow-pill: #6e5dc6;
    --p-delivery: #6cc3e0; --p-delivery-pill: #206a83;
    --p-goals: #f797d2; --p-goals-pill: #ae4787;
    --btn-primary-txt: #1d2125;
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; height: 100%; background: var(--bg); color: var(--text); font-family: var(--font); overflow: hidden; }
  .deck { width: 100vw; height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px 28px 66px; }
  .slide {
    display: none; width: min(1320px, 100%); height: min(742px, 100%);
    background: var(--slide-bg); border: 1px solid var(--border); border-radius: 6px;
    box-shadow: 0 12px 32px rgba(9,30,66,0.16); padding: 36px 46px 30px;
    flex-direction: column; overflow-y: auto; position: relative;
  }
  .slide.active { display: flex; }
  .slide-kicker { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--blue); margin-bottom: 6px; }
  .slide-title { font-size: 28px; font-weight: 700; margin: 0 0 6px; letter-spacing: -0.02em; color: var(--text); }
  .slide-sub { font-size: 14px; color: var(--muted); margin: 0 0 20px; }
  .slide-footer { margin-top: auto; padding-top: 14px; border-top: 1px solid var(--border); display: flex; justify-content: space-between; font-size: 11px; color: var(--soft); }
  .kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 22px; }
  .kpi-box { background: var(--surface); border: 1px solid var(--border); border-radius: 4px; padding: 16px 18px; }
  .kpi-lbl { font-size: 11px; font-weight: 700; text-transform: uppercase; color: var(--soft); letter-spacing: 0.04em; }
  .kpi-val { font-size: 30px; font-weight: 700; margin: 6px 0 4px; color: var(--text); display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
  .kpi-meta { font-size: 12px; color: var(--muted); }
  .loz { display: inline-block; padding: 2px 7px; border-radius: 3px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em; white-space: nowrap; }
  .loz-green { background: var(--green-bg); color: var(--green-txt); }
  .loz-amber { background: var(--amber-bg); color: var(--amber-txt); }
  .loz-red { background: var(--red-bg); color: var(--red-txt); }
  .loz-blue { background: var(--blue-bg); color: var(--blue-txt); }
  .loz-purp { background: var(--purp-bg); color: var(--purp-txt); }
  .loz-neutral { background: var(--surface); color: var(--muted); border: 1px solid var(--border); }
  .mpill { display: inline-flex; align-items: center; gap: 4px; padding: 2px 9px; border-radius: 999px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.045em; color: #ffffff; border: 1.5px solid transparent; white-space: nowrap; }
  .mpill-wow { background: var(--p-wow-pill); border-color: var(--p-wow); }
  .mpill-delivery { background: var(--p-delivery-pill); border-color: var(--p-delivery); }
  .mpill-goals { background: var(--p-goals-pill); border-color: var(--p-goals); }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th { text-align: left; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--soft); padding: 8px 10px; border-bottom: 2px solid var(--border); }
  td { padding: 8px 10px; border-bottom: 1px solid var(--border); vertical-align: middle; }
  th.col-cur, td.col-cur { text-align: center; background: var(--blue-bg); }
  th.col-cur { color: var(--blue-txt); }
  th.col-proj, td.col-proj { text-align: center; background: var(--purp-bg); }
  th.col-proj { color: var(--purp-txt); }
  .pipe { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; margin-bottom: 14px; }
  .pipe-box { background: var(--slide-bg); border: 1px solid var(--border); border-radius: 4px; padding: 10px 6px; text-align: center; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
  .panel { background: var(--surface); border: 1px solid var(--border); border-radius: 4px; padding: 16px 18px; }
  .panel h3 { margin: 0 0 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--soft); }
  .controls {
    position: fixed; bottom: 0; left: 0; right: 0; height: 50px;
    background: var(--slide-bg); border-top: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; padding: 0 24px; gap: 12px;
  }
  .ctrl-group { display: flex; align-items: center; gap: 8px; }
  .btn { border: 1px solid var(--border); background: var(--surface); color: var(--text); border-radius: 3px; padding: 5px 12px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
  .btn:hover { background: var(--blue-bg); color: var(--blue-txt); border-color: var(--blue); }
  .btn-primary { background: var(--blue); color: var(--btn-primary-txt); border-color: var(--blue); }
  .progress-bar { position: fixed; bottom: 50px; left: 0; height: 3px; background: var(--blue); transition: width 0.2s ease; }
  .title-hero { flex: 1; display: flex; flex-direction: column; justify-content: center; }
  .title-hero h1 { font-size: 44px; margin: 0 0 10px; letter-spacing: -0.025em; }
  .title-hero p { font-size: 17px; color: var(--muted); margin: 0 0 28px; max-width: 820px; line-height: 1.5; }
  @media print {
    html, body { overflow: visible; height: auto; background: #fff; }
    .controls, .progress-bar { display: none !important; }
    .deck { display: block; padding: 0; width: auto; height: auto; }
    .slide { display: flex !important; width: 100%; height: 100vh; page-break-after: always; box-shadow: none; border: none; border-radius: 0; }
  }
</style>
</head>
<body>
<div class="deck">
  <section class="slide active">
    <div class="title-hero">
      <div class="slide-kicker">PDLC Compass · Executive Quarterly Business Review</div>
      <h1>Quarterly Business Review — ${qbr.quarter}</h1>
      <p>Strategic Goal counts (Goals Met/Exceeded, Minimums Met, Below Minimum), delivered vs. due &amp; undelivered Business Epics, and Ways of Working RAG breakdown for <strong>${qbr.scopeName}</strong>.</p>
      <div class="kpi-row">
        <div class="kpi-box" style="border-top:4px solid var(--p-goals);">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span class="mpill mpill-goals">🎯 Goals</span><div class="kpi-lbl">Goal Attainment (${qbr.quarter})</div></div>
          ${goalCountsHtml(curPt)}
          <div class="kpi-meta">${curPt.total} measured Goals (${qbr.okrScopeLabel}) · ${qoqGoalDelta >= 0 ? '+' : ''}${qoqGoalDelta} Goal${Math.abs(qoqGoalDelta) === 1 ? '' : 's'} Met/Exceeded vs ${prevPt.quarter}</div>
        </div>
        <div class="kpi-box" style="border-top:4px solid var(--p-goals);">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span class="mpill mpill-goals">🎯 Goals</span><div class="kpi-lbl">Projected (${qbr.projQuarters[1]})</div></div>
          ${goalCountsHtml(proj2Pt)}
          <div class="kpi-meta">2-quarter forward Goal count projection</div>
        </div>
        <div class="kpi-box" style="border-top:4px solid var(--p-delivery);">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span class="mpill mpill-delivery">📦 Delivery</span><div class="kpi-lbl">Business Epics (${qbr.quarter})</div></div>
          <div class="kpi-val" style="font-size:24px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;">${kpiPairSlide(qbr.completedBusEpics.length, loz('green', 'Delivered'))} ${kpiPairSlide(qbr.dueUnresolvedBusEpics.length, loz(qbr.dueUnresolvedBusEpics.length > 0 ? 'amber' : 'green', 'Due · Undelivered'))}</div>
          <div class="kpi-meta">${qbr.completedBusEpics.length} delivered in ${qbr.quarter} · ${qbr.dueUnresolvedBusEpics.length} due without Resolution Date</div>
        </div>
        <div class="kpi-box" style="border-top:4px solid var(--p-wow);">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;"><span class="mpill mpill-wow">🧭 WoW</span><div class="kpi-lbl">Ways of Working Health</div></div>
          ${kpiRagSlide(qbr.wowOverall)}
          <div class="kpi-meta">${qbr.wowOverall.green}G · ${qbr.wowOverall.amber}A · ${qbr.wowOverall.red}R (${qbr.wowOverall.total} Journey Lab checks across ${qbr.wowOverall.labCount} Lab${qbr.wowOverall.labCount === 1 ? '' : 's'})</div>
        </div>
      </div>
    </div>
    <div class="slide-footer"><span>PDLC Compass · ${qbr.scopeName}</span><span>Use ← → keys or Space to navigate · Press F for Fullscreen</span><span>Slide 1 / 6</span></div>
  </section>

  <section class="slide">
    <div class="slide-kicker" style="color:var(--p-goals);"><span class="mpill mpill-goals">🎯 Goals</span> &nbsp;01 · Strategic Goals Trajectory</div>
    <h2 class="slide-title">Goal Attainment Counts — 3-Quarter Trend &amp; 2-Quarter Projection</h2>
    <p class="slide-sub">Counts of Goals at Goals Met/Exceeded, Minimums Met, and Below Minimum from ${qbr.histQuarters[0]} through ${qbr.projQuarters[1]}.</p>
    <div style="background:#ffffff;border:1px solid var(--border);border-radius:4px;padding:12px 16px;margin-bottom:16px;">${chartSvg}</div>
    <div class="two-col">
      <div class="panel">
        <h3>Key Trajectory Highlights</h3>
        <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;">
          <li><strong>Goals Met / Exceeded (Blue)</strong> moved from <strong>${qbr.trajectorySeries[0].blue}</strong> (${qbr.histQuarters[0]}) to <strong>${curPt.blue}</strong> in <strong>${qbr.quarter}</strong>.</li>
          <li>Currently <strong>${curPt.green}</strong> Goals are <strong>Above Minimum</strong>, <strong>${curPt.amber}</strong> are <strong>Below Min (In Progress)</strong>, and <strong>${curPt.red}</strong> are <strong>Below Min (No Active Work)</strong> (out of ${curPt.total} measured).</li>
          <li>4-quarter trend projects <strong>${qbr.trajectorySeries[4].blue}</strong> Goals Met/Exceeded in ${qbr.projQuarters[0]} and <strong>${proj2Pt.blue}</strong> by ${qbr.projQuarters[1]} (${proj2Pt.red} Below Min · No Work).</li>
        </ul>
      </div>
      <div class="panel">
        <h3>Quarter-by-Quarter Goal Counts</h3>
        <table>
          <thead><tr><th>Quarter</th><th>Met/Exc</th><th>Above Min</th><th>In Prog</th><th>No Work</th><th>Status</th></tr></thead>
          <tbody>
            ${qbr.trajectorySeries
              .map(
                (pt) =>
                  `<tr><td><strong>${pt.quarter}</strong></td><td>${loz('blue', String(pt.blue))}</td><td>${loz('green', String(pt.green))}</td><td>${loz('amber', String(pt.amber))}</td><td>${loz('red', String(pt.red))}</td><td>${pt.isCurrent ? loz('blue', 'Current') : pt.isProjected ? loz('purp', 'Projected') : loz('neutral', 'Historical')}</td></tr>`
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
    <div class="slide-footer"><span>PDLC Compass · ${qbr.quarter} QBR</span><span>${qbr.scopeName}</span><span>Slide 2 / 6</span></div>
  </section>

  <section class="slide">
    <div class="slide-kicker" style="color:var(--p-goals);"><span class="mpill mpill-goals">🎯 Goals</span> &nbsp;01 · Quarterly Goal Scorecard</div>
    <h2 class="slide-title">Goal Delivery Scorecard (${qbr.histQuarters[0]} → ${qbr.projQuarters[1]})</h2>
    <p class="slide-sub">Actual values across the previous 3 quarters, current quarter attainment, and 2-quarter forward projections — <strong>${qbr.okrScopeLabel}</strong> (${qbr.okrRows.length} Goals reconciled with Slides 1–2).</p>
    <table>
      <thead>
        <tr>
          <th>Team &amp; Goal</th>
          <th>Goal / Min</th>
          ${qbr.histQuarters.slice(0, 3).map((qh) => `<th style="text-align:center;">${qh}</th>`).join('')}
          <th class="col-cur">${qbr.quarter} (Current)</th>
          ${qbr.projQuarters.map((qp) => `<th class="col-proj">${qp} (Proj.)</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${slideOkrRows
          .map(
            (r) => `<tr>
          <td><strong>${r.ownerName}</strong><div style="font-size:11.5px;color:var(--soft);margin-top:2px;">${r.name}</div></td>
          <td style="font-family:var(--mono);font-size:11.5px;">${r.direction === 'lower' ? '≤' : '≥'}${formatKpiVal(r.goal, r.unit)} / ${formatKpiVal(r.minExpected, r.unit)}</td>
          ${r.histVals.slice(0, 3).map((hv) => `<td style="text-align:center;font-family:var(--mono);">${formatKpiVal(hv.val, r.unit)}</td>`).join('')}
          <td class="col-cur"><strong>${formatKpiVal(r.current.val, r.unit)}</strong> ${r.current.rag ? loz(r.current.rag, r.current.label) : ''}</td>
          ${r.projVals.map((pv) => `<td class="col-proj"><strong>${formatKpiVal(pv.val, r.unit)}</strong> ${pv.rag ? loz(pv.rag, pv.label) : ''}</td>`).join('')}
        </tr>`
          )
          .join('')}
      </tbody>
    </table>
    ${extraOkrCount > 0 ? `<div style="margin-top:8px;font-size:11.5px;color:var(--soft);">Showing first ${slideOkrRows.length} of ${qbr.okrRows.length} Goals in ${qbr.okrScopeLabel}.</div>` : ''}
    <div class="slide-footer"><span>PDLC Compass · ${qbr.quarter} QBR</span><span>${qbr.scopeName}</span><span>Slide 3 / 6</span></div>
  </section>

  <section class="slide">
    <div class="slide-kicker" style="color:var(--p-delivery);"><span class="mpill mpill-delivery">📦 Delivery</span> &nbsp;02 · Quarter Delivery Outcomes</div>
    <h2 class="slide-title">Business Epics in ${qbr.quarter} — ${qbr.completedBusEpics.length} Delivered · ${qbr.dueUnresolvedBusEpics.length} Due &amp; Undelivered</h2>
    <p class="slide-sub">Business Epics delivered in ${qbr.quarter} (Resolution Date) alongside Business Epics with a Due Date in ${qbr.quarter} and no Resolution Date set.</p>
    <div class="panel" style="margin-bottom:12px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
      <div><strong>⚖️ Outcome Hit-Rate:</strong> ${loz(qbr.deliveryWorkMix.hitRatePct >= 75 ? 'green' : qbr.deliveryWorkMix.hitRatePct >= 50 ? 'amber' : 'red', `${qbr.deliveryWorkMix.hitRatePct}% (${qbr.deliveryWorkMix.hits}/${qbr.deliveryWorkMix.evaluatedCount} Met/Exceeded)`)}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;">
        ${qbr.deliveryWorkMix.breakdown.map((b) => `<span><strong>${b.icon} ${b.label}:</strong> ${b.count} (${b.pct}%)</span>`).join('')}
      </div>
    </div>
    ${
      qbr.deliveryGroups.length
        ? qbr.deliveryGroups
            .map(
              (grp) => `<div style="margin-bottom:12px;">
        <div style="font-size:13.5px;font-weight:700;margin-bottom:5px;display:flex;align-items:center;gap:8px;">${loz('blue', 'Portfolio')} ${grp.portfolio.name} ${loz('green', 'Delivered')}</div>
        ${grp.epics
          .map(
            (peGrp) => `<div style="border:1px solid var(--border);border-radius:4px;padding:9px 12px;margin-bottom:7px;background:var(--surface);">
            <div style="font-size:12px;font-weight:700;margin-bottom:5px;">${loz('purp', 'Portfolio Epic')} ${peGrp.portfolioEpic.title}</div>
            <table>
              <thead><tr><th>Delivered Business Epic</th><th>Owning Lab</th><th>Delivered</th><th>TTE / TTM</th><th>Measured Outcome</th></tr></thead>
              <tbody>
                ${peGrp.businessEpics
                  .map((be) => {
                    const lab = state.journeyLabs.find((l) => l.id === be.unitId);
                    const f = computeWorkItemFlow(be);
                    const kpi = getTtmTteTargets(state, 'lab', be.unitId);
                    return `<tr>
                    <td><strong>${be.title}</strong></td>
                    <td>${lab?.name || '—'}</td>
                    <td style="font-family:var(--mono);white-space:nowrap;">${be.resolutionDate}</td>
                    <td style="white-space:nowrap;">${loz(evaluateKpiStatus(f.tte, kpi.tte).rag, `TTE ${f.tte}d`)} ${loz(evaluateKpiStatus(f.ttm, kpi.ttm).rag, `TTM ${f.ttm}d`)}</td>
                    <td style="font-size:11.5px;">${be.outcome || '—'}</td>
                  </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>`
          )
          .join('')}
      </div>`
            )
            .join('')
        : `<div class="panel" style="margin-bottom:10px;">No Business Epics delivered during ${qbr.quarter} in this scope.</div>`
    }
    ${
      qbr.dueUnresolvedBusEpics.length
        ? `<div class="panel" style="border-left:4px solid var(--amber);">
        <h3>Due in ${qbr.quarter} — Resolution Date Not Set (${qbr.dueUnresolvedBusEpics.length})</h3>
        <table>
          <thead><tr><th>Business Epic</th><th>Parent Portfolio Epic</th><th>Owning Lab</th><th>Stage</th><th>Due Date</th></tr></thead>
          <tbody>
            ${qbr.dueUnresolvedBusEpics
              .map((be) => {
                const lab = state.journeyLabs.find((l) => l.id === be.unitId);
                const pe = state.workItems.find((w) => w.id === be.parentWorkItemId);
                return `<tr>
                <td><strong>${be.title}</strong></td>
                <td>${pe ? pe.title : '—'}</td>
                <td>${lab?.name || '—'}</td>
                <td>${loz('blue', (be.currentStage || 'in_progress').toUpperCase().replace('_', ' '))}</td>
                <td style="font-family:var(--mono);white-space:nowrap;">${be.dueDate}</td>
              </tr>`;
              })
              .join('')}
          </tbody>
        </table>
      </div>`
        : ''
    }
    <div class="slide-footer"><span>PDLC Compass · ${qbr.quarter} QBR</span><span>${qbr.scopeName}</span><span>Slide 4 / 6</span></div>
  </section>

  <section class="slide">
    <div class="slide-kicker" style="color:var(--p-wow);"><span class="mpill mpill-wow">🧭 WoW</span> &nbsp;03 · Execution Health &amp; Operating Model</div>
    <h2 class="slide-title">Ways of Working Healthcheck Overview — ${qbr.quarter}</h2>
    <p class="slide-sub">Broken down by Portfolio — aggregating Journey Lab level standard healthcheck checks (${qbr.wowOverall.labCount} Journey Lab${qbr.wowOverall.labCount === 1 ? '' : 's'}, ${qbr.wowOverall.total} checks total).</p>
    ${
      qbr.portfolioWowGroups
        .map(
          (pfGrp) => `<div style="border:1px solid var(--border);border-radius:4px;padding:10px 14px;margin-bottom:12px;background:var(--surface);">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            ${loz('blue', 'Portfolio')}
            <strong style="font-size:14px;">${pfGrp.portfolio.name}</strong>
            <span style="font-size:11.5px;color:var(--soft);">(${pfGrp.labCount} Journey Lab${pfGrp.labCount === 1 ? '' : 's'} aggregated)</span>
            ${pfGrp.openActionsCount > 0 ? loz('purp', `🎯 ${pfGrp.openActionsCount} Open Action${pfGrp.openActionsCount === 1 ? '' : 's'}`) : ''}
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${ragDist(pfGrp.dist)}
            <span style="font-family:var(--mono);font-size:11px;color:var(--soft);font-weight:600;">${pfGrp.dist.green}G · ${pfGrp.dist.amber}A · ${pfGrp.dist.red}R</span>
            ${loz(pfGrp.tteSt.rag, `TTE ${pfGrp.avgTte}d`)}
            ${loz(pfGrp.ttmSt.rag, `TTM ${pfGrp.avgTtm}d`)}
          </div>
        </div>
        <div class="pipe" style="margin-bottom:0;gap:7px;">
          ${pfGrp.stageOverview
            .map((st) => {
              const cap = st.total === 0 ? 'No checks' : st.red > 0 ? `${st.red} Red · ${st.greenPct}% G` : st.amber > 0 ? `${st.greenPct}% G · ${st.amberPct}% A` : '100% Green';
              const capCol = st.total === 0 ? 'var(--soft)' : st.red > 0 ? 'var(--red-txt)' : st.amber > 0 ? 'var(--amber-txt)' : 'var(--green-txt)';
              return `<div class="pipe-box" style="padding:8px 6px;border-top:3px solid var(--${st.rag});">
            <div style="font-size:10px;font-weight:700;margin-bottom:5px;">${st.stage.code}</div>
            <div style="display:flex;height:6px;border-radius:3px;overflow:hidden;margin-bottom:5px;background:var(--border);"><span style="width:${st.greenPct}%;background:var(--green);"></span><span style="width:${st.amberPct}%;background:var(--amber);"></span><span style="width:${st.redPct}%;background:var(--red);"></span></div>
            <div style="font-size:10px;font-weight:700;color:${capCol};margin-bottom:2px;">${cap}</div>
            <div style="font-size:9.5px;color:var(--soft);">${st.green}G · ${st.amber}A · ${st.red}R</div>
          </div>`;
            })
            .join('')}
        </div>
      </div>`
        )
        .join('') || '<div class="panel">No Journey Lab healthchecks in current scope.</div>'
    }
    <div class="kpi-row" style="margin-bottom:0;margin-top:4px;">
      <div class="kpi-box" style="padding:10px 14px;"><div class="kpi-lbl">Total Journey Lab RAG</div><div style="margin-top:5px;">${ragDist(qbr.wowOverall)}</div><div class="kpi-meta" style="margin-top:4px;">${qbr.wowOverall.green}G · ${qbr.wowOverall.amber}A · ${qbr.wowOverall.red}R (${qbr.wowOverall.total} checks)</div></div>
      <div class="kpi-box" style="padding:10px 14px;"><div class="kpi-lbl">Avg Journey Lab Flow</div><div class="kpi-val" style="font-size:20px;margin:4px 0 0;">TTE ${qbr.wowOverall.avgTte}d · TTM ${qbr.wowOverall.avgTtm}d</div></div>
      <div class="kpi-box" style="padding:10px 14px;"><div class="kpi-lbl">Blueprint Fill Rate</div><div class="kpi-val" style="font-size:20px;margin:4px 0 0;">${qbr.wowOverall.bpFillPct}%</div><div class="kpi-meta">${qbr.wowOverall.bpFilled}/${qbr.wowOverall.bpTotal} roles filled</div></div>
      <div class="kpi-box" style="padding:10px 14px;"><div class="kpi-lbl">PMO → COO Deviations</div><div class="kpi-val" style="font-size:20px;margin:4px 0 0;">${qbr.wowOverall.devApproved} Approved</div><div class="kpi-meta">${qbr.wowOverall.devPending + qbr.wowOverall.devEscalated} in review</div></div>
    </div>
    <div class="slide-footer"><span>PDLC Compass · ${qbr.quarter} QBR</span><span>${qbr.scopeName}</span><span>Slide 5 / 6</span></div>
  </section>

  <section class="slide">
    <div class="slide-kicker">04 · Executive Takeaways &amp; Actions</div>
    <h2 class="slide-title">Focus Areas &amp; Next Quarter Priorities (${qbr.projQuarters[0]})</h2>
    <p class="slide-sub">Synthesized strengths, systemic bottlenecks, and recommended Ways of Working improvements from ${qbr.quarter}.</p>
    <div class="two-col">
      <div class="panel">
        <h3>Strongest PDLC Stages &amp; Delivery Wins</h3>
        <ul style="margin:0 0 14px;padding-left:18px;font-size:13.5px;line-height:1.6;">
          ${strongStages.map((s) => `<li><strong>${s.stage.code}</strong>: ${loz('green', `${s.greenPct}%`)} Green · ${loz('amber', `${s.amberPct}%`)} Amber · ${loz('red', `${s.redPct}%`)} Red (${s.green}G · ${s.amber}A · ${s.red}R).</li>`).join('')}
          <li><strong>${qbr.completedBusEpics.length}</strong> Business Epics delivered in ${qbr.quarter} (${qbr.dueUnresolvedBusEpics.length} due in ${qbr.quarter} still awaiting delivery).</li>
        </ul>
        <h3>Stages Requiring Leadership Focus</h3>
        <ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.6;">
          ${focusStages.map((s) => `<li><strong>${s.stage.code}</strong>: ${loz('red', `${s.redPct}%`)} Red · ${loz('amber', `${s.amberPct}%`)} Amber · ${loz('green', `${s.greenPct}%`)} Green (${s.green}G · ${s.amber}A · ${s.red}R) — priority area for coaching.</li>`).join('')}
        </ul>
      </div>
      <div class="panel">
        <h3>Active Improvement Actions for ${qbr.projQuarters[0]} (${qbr.openScopedActions.length} Open)</h3>
        <ul style="margin:0 0 14px;padding-left:18px;font-size:13px;line-height:1.6;">
          ${qbr.openScopedActions.slice(0, 5).map((a) => `<li>${loz(a.overdue ? 'red' : 'purp', a.stageId.toUpperCase().replace('_', ' '))} <strong>${a.unitName}:</strong> ${a.text} <span style="color:var(--soft);">(${a.owner} · due ${a.targetDate})</span></li>`).join('') || '<li>No open improvement actions logged in scope.</li>'}
        </ul>
        <h3>Recommended Approach Updates from Delivered Epics</h3>
        <ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.6;">
          ${recUpdates.map((r) => `<li><strong>${r.title}:</strong> ${r.rec}</li>`).join('') || '<li>Continue scaling approved SOPs via Community of Practice peer benchmarking.</li>'}
        </ul>
      </div>
    </div>
    <div class="slide-footer"><span>PDLC Compass · ${qbr.quarter} QBR</span><span>${qbr.scopeName}</span><span>Slide 6 / 6</span></div>
  </section>
</div>

<div class="progress-bar" id="progressBar" style="width:16.6%;"></div>
<div class="controls">
  <div class="ctrl-group">
    <button class="btn" onclick="go(-1)">← Previous</button>
    <span id="slideCounter" style="font-size:12.5px;font-weight:700;min-width:64px;text-align:center;">1 / 6</span>
    <button class="btn btn-primary" onclick="go(1)">Next →</button>
  </div>
  <div style="font-size:12px;color:var(--soft);">Quarterly Business Review · ${qbr.quarter} · ${qbr.scopeName}</div>
  <div class="ctrl-group">
    <button class="btn" onclick="toggleTheme()">☀ / 🌙 Theme</button>
    <button class="btn" onclick="window.print()">🖨️ Print / PDF</button>
    <button class="btn" onclick="toggleFull()">⛶ Fullscreen</button>
  </div>
</div>

<script>
  const slides = Array.from(document.querySelectorAll('.slide'));
  let idx = 0;
  function show(n) {
    idx = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    document.getElementById('slideCounter').textContent = (idx + 1) + ' / ' + slides.length;
    document.getElementById('progressBar').style.width = (((idx + 1) / slides.length) * 100) + '%';
  }
  function go(delta) { show(idx + delta); }
  function toggleTheme() {
    if (document.documentElement.getAttribute('data-theme') === 'dark') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', 'dark');
  }
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
    else if (e.key.toLowerCase() === 'f') toggleFull();
  });
  show(0);
</script>
</body>
</html>`;
}
