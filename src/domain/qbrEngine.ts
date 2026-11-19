import type {
  AppState,
  ApproachVersion,
  ImprovementAction,
  OrgLevel,
  Portfolio,
  RagDistribution,
  RagScore,
  StageDefinition,
  WorkItem,
} from '@/types/pdlc';
import { BLUEPRINT_ROLES, LEVEL_INFO, STAGES } from '@/data/framework';
import {
  computeRagDistFromCounts,
  computeStageRagMap,
  computeStandardRagDist,
  dominantRagFromDist,
  evaluateKpiStatus,
  formatKpiVal,
  getQuarterForIsoDate,
  isImprovementActionOverdue,
  shiftQuarter,
} from '@/domain/qualityModel';
import {
  getDomainsForScope,
  getLabsForPortfolio,
  getLatestHealthcheck,
  getScopeDisplayName,
  getSquadsForScope,
  getUnitsForLevel,
} from '@/domain/orgHelpers';
import { ensureKpiRecord, getResultKpiActual, getTtmTteTargets } from '@/domain/kpiEngine';
import { computeWorkItemFlow, getWorkItemPortfolioId } from '@/domain/workItemEngine';

export interface QbrOkrPoint {
  quarter: string;
  val: number | null;
  rag: RagScore | null;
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
  allOkrCount: number;
  execOkrCount: number;
  canToggleExecOkrs: boolean;
  okrScopeMode: 'exec' | 'all';
  okrScopeLabel: string;
  trajectorySeries: QbrTrajectoryPoint[];
  completedBusEpics: WorkItem[];
  deliveryGroups: QbrDeliveryGroup[];
  dueUnresolvedBusEpics: WorkItem[];
  dueUnresolvedGroups: QbrDeliveryGroup[];
  wowOverall: RagDistribution & {
    labCount: number;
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

  const okrRows: QbrOkrRow[] = [];
  allTargets.forEach(({ ownerType, owner }) => {
    const curRec = ensureKpiRecord(state, ownerType, owner.id, selectedQ);
    curRec.items.forEach((curItem) => {
      const histVals: QbrOkrPoint[] = histQuarters.map((qLabel) => {
        const qRec = state.quarterlyKpis.find(
          (r) => r.ownerType === ownerType && r.ownerId === owner.id && r.quarter === qLabel
        );
        const mItem = qRec?.items.find((it) => it.code === curItem.code);
        if (!mItem) return { quarter: qLabel, val: null, rag: null, label: 'Unmeasured' };
        const val = getResultKpiActual(state, ownerType, owner.id, qLabel, mItem);
        const st = val !== null ? evaluateKpiStatus(val, mItem) : null;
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
        const st = proj !== null ? evaluateKpiStatus(proj, fItem) : null;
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

  const canToggleExecOkrs = s.domainId === 'all' && s.squadId === 'all';
  const execOkrRows = okrRows.filter((r) => r.ownerType === 'portfolio' || r.ownerType === 'lab');
  const okrScopeMode: 'exec' | 'all' = canToggleExecOkrs ? (state.qbrOkrScope === 'all' ? 'all' : 'exec') : 'all';
  const activeOkrRows = canToggleExecOkrs && okrScopeMode === 'exec' ? execOkrRows : okrRows;
  const okrScopeLabel = okrScopeMode === 'exec' ? 'Portfolio & Journey Lab OKRs' : 'All Scoped Org Levels';

  const trajectorySeries: QbrTrajectoryPoint[] = all6Quarters.map((qLabel, idx) => {
    const isProjected = idx >= 4;
    let g = 0;
    let a = 0;
    let r = 0;
    let total = 0;
    activeOkrRows.forEach((row) => {
      const pt = isProjected ? row.projVals[idx - 4] : row.histVals[idx];
      if (pt && pt.rag) {
        total += 1;
        if (pt.rag === 'green') g += 1;
        else if (pt.rag === 'amber') a += 1;
        else r += 1;
      }
    });
    const dist = computeRagDistFromCounts(g, a, r);
    return {
      quarter: qLabel,
      isProjected,
      isCurrent: idx === 3,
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

  let totalGreen = 0;
  let totalAmber = 0;
  let totalRed = 0;
  let tteSum = 0;
  let ttmSum = 0;
  let totalLabCount = 0;
  const stageCounts: Record<string, { green: number; amber: number; red: number }> = {};
  STAGES.forEach((st) => {
    stageCounts[st.id] = { green: 0, amber: 0, red: 0 };
  });
  const portfolioWowGroups: QbrPortfolioWowGroup[] = [];
  let bpTotal = 0;
  let bpFilled = 0;
  let devPending = 0;
  let devEscalated = 0;
  let devApproved = 0;

  scopedPfs.forEach((pf) => {
    const pfLabs = scopedLabs.filter((l) => l.portfolioId === pf.id);
    if (!pfLabs.length) return;
    let pfG = 0;
    let pfA = 0;
    let pfR = 0;
    let pfTteSum = 0;
    let pfTtmSum = 0;
    const pfStageCounts: Record<string, { green: number; amber: number; red: number }> = {};
    STAGES.forEach((st) => {
      pfStageCounts[st.id] = { green: 0, amber: 0, red: 0 };
    });

    pfLabs.forEach((lab) => {
      const hc = getLatestHealthcheck(state, 'lab', lab.id);
      const dist = computeStandardRagDist('lab', hc.ratings);
      const smap = computeStageRagMap('lab', hc.ratings);
      pfG += dist.green;
      pfA += dist.amber;
      pfR += dist.red;
      pfTteSum += hc.tteDays || 0;
      pfTtmSum += hc.ttmDays || 0;
      totalGreen += dist.green;
      totalAmber += dist.amber;
      totalRed += dist.red;
      tteSum += hc.tteDays || 0;
      ttmSum += hc.ttmDays || 0;
      totalLabCount += 1;

      STAGES.forEach((st) => {
        pfStageCounts[st.id].green += smap[st.id].green;
        pfStageCounts[st.id].amber += smap[st.id].amber;
        pfStageCounts[st.id].red += smap[st.id].red;
        stageCounts[st.id].green += smap[st.id].green;
        stageCounts[st.id].amber += smap[st.id].amber;
        stageCounts[st.id].red += smap[st.id].red;
      });
    });

    const pfDist = computeRagDistFromCounts(pfG, pfA, pfR);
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
      openActionsCount: pfOpenActions,
      dist: pfDist,
      stageOverview: STAGES.map((st) => {
        const c = pfStageCounts[st.id];
        const d = computeRagDistFromCounts(c.green, c.amber, c.red);
        return { stage: st, ...d, rag: dominantRagFromDist(d) };
      }),
      avgTte: pfAvgTte,
      avgTtm: pfAvgTtm,
      tteSt: evaluateKpiStatus(pfAvgTte, pfKpi.tte),
      ttmSt: evaluateKpiStatus(pfAvgTtm, pfKpi.ttm),
    });
  });

  allTargets.forEach(({ ownerType, owner }) => {
    const bpRoles = BLUEPRINT_ROLES[ownerType] || [];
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

  const wowDist = computeRagDistFromCounts(totalGreen, totalAmber, totalRed);
  const stageOverview = STAGES.map((st) => {
    const c = stageCounts[st.id];
    const dist = computeRagDistFromCounts(c.green, c.amber, c.red);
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
    okrRows: activeOkrRows,
    allOkrCount: okrRows.length,
    execOkrCount: execOkrRows.length,
    canToggleExecOkrs,
    okrScopeMode,
    okrScopeLabel,
    trajectorySeries,
    completedBusEpics,
    deliveryGroups: groupBusEpicsByPortfolio(completedBusEpics),
    dueUnresolvedBusEpics,
    dueUnresolvedGroups: groupBusEpicsByPortfolio(dueUnresolvedBusEpics),
    wowOverall: {
      ...wowDist,
      labCount: totalLabCount,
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

export function buildQbrPresentationHtml(state: AppState, qbr: QbrData, startDark: boolean): string {
  const curPt = qbr.trajectorySeries[3];
  const prevPt = qbr.trajectorySeries[2];
  const proj2Pt = qbr.trajectorySeries[5];
  const qoqGoalDelta = curPt.green - prevPt.green;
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

  return `<!DOCTYPE html>
<html lang="en"${startDark ? ' data-theme="dark"' : ''}>
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Quarterly Business Review — ${qbr.quarter} (${qbr.scopeName})</title>
<style>
  :root { --bg:#f1f2f4;--slide-bg:#fff;--surface:#f7f8f9;--border:#dcdfe4;--text:#172b4d;--muted:#44546f;--soft:#626f86;--blue:#0c66e4;--blue-bg:#e9f2ff;--blue-txt:#0055cc;--purp:#6e5dc6;--purp-bg:#f3f0ff;--purp-txt:#5e4db2;--green:#1f845a;--green-bg:#dcfff1;--green-txt:#216e4e;--amber:#b38600;--amber-bg:#fff7d6;--amber-txt:#7f5f01;--red:#c9372c;--red-bg:#ffeceb;--red-txt:#ae2e24; }
  [data-theme="dark"] { --bg:#101214;--slide-bg:#1d2125;--surface:#22272b;--border:#38414a;--text:#b6c2cf;--muted:#9fadbc;--soft:#8c9bab;--blue:#579dff;--blue-bg:#1c2b41;--blue-txt:#85b8ff;--purp:#9f8fef;--purp-bg:#2b273f;--purp-txt:#b8acf6;--green:#4bce97;--green-bg:#1c3329;--green-txt:#7ee2b8;--amber:#f5cd47;--amber-bg:#332e1b;--amber-txt:#f5cd47;--red:#f87168;--red-bg:#42221f;--red-txt:#fd9891; }
  *{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--text);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;}
  .deck{padding:24px;display:flex;flex-direction:column;align-items:center;gap:20px;}
  .slide{display:none;width:min(1280px,100%);min-height:680px;background:var(--slide-bg);border:1px solid var(--border);border-radius:6px;padding:34px 44px;flex-direction:column;}
  .slide.active{display:flex;}
  .loz{display:inline-block;padding:2px 7px;border-radius:3px;font-size:11px;font-weight:700;text-transform:uppercase;margin-right:3px;}
  .loz-green{background:var(--green-bg);color:var(--green-txt)}.loz-amber{background:var(--amber-bg);color:var(--amber-txt)}.loz-red{background:var(--red-bg);color:var(--red-txt)}.loz-blue{background:var(--blue-bg);color:var(--blue-txt)}.loz-purp{background:var(--purp-bg);color:var(--purp-txt)}
  table{width:100%;border-collapse:collapse;font-size:12.5px} th,td{padding:7px 9px;border-bottom:1px solid var(--border);text-align:left}
  .kpi-row{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:18px 0}.kpi-box{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:14px}
  .two-col{display:grid;grid-template-columns:1fr 1fr;gap:16px}.panel{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:14px}
  .pipe{display:grid;grid-template-columns:repeat(7,1fr);gap:8px}.pipe-box{background:var(--slide-bg);border:1px solid var(--border);border-radius:4px;padding:8px 6px;text-align:center}
</style>
</head>
<body>
<div class="deck">
  <section class="slide active">
    <h1>Quarterly Business Review — ${qbr.quarter}</h1>
    <p>Scope: <strong>${qbr.scopeName}</strong> (${qbr.okrScopeLabel})</p>
    <div class="kpi-row">
      <div class="kpi-box"><div>OKR Attainment (${qbr.quarter})</div><div>${loz('green', `${curPt.green} Goals Met/Exceeded`)}${loz('amber', `${curPt.amber} Minimums Met`)}${loz('red', `${curPt.red} Below Minimum`)}</div><div>${curPt.total} measured OKRs (${qoqGoalDelta >= 0 ? '+' : ''}${qoqGoalDelta} vs ${prevPt.quarter})</div></div>
      <div class="kpi-box"><div>Projected (${qbr.projQuarters[1]})</div><div>${loz('green', `${proj2Pt.green} Goals Met/Exceeded`)}${loz('amber', `${proj2Pt.amber} Minimums Met`)}${loz('red', `${proj2Pt.red} Below Minimum`)}</div></div>
      <div class="kpi-box"><div>Business Epics (${qbr.quarter})</div><div>${qbr.completedBusEpics.length} Resolved · ${qbr.dueUnresolvedBusEpics.length} Due Unresolved</div></div>
      <div class="kpi-box"><div>Ways of Working Health</div><div>${ragDist(qbr.wowOverall)}</div><div>${qbr.wowOverall.green}G · ${qbr.wowOverall.amber}A · ${qbr.wowOverall.red}R</div></div>
    </div>
  </section>
  <section class="slide">
    <h2>01 · OKR Attainment Counts Trajectory</h2>
    <table><thead><tr><th>Quarter</th><th>Goals Met/Exceeded</th><th>Minimums Met</th><th>Below Minimum</th></tr></thead>
    <tbody>${qbr.trajectorySeries.map((pt) => `<tr><td>${pt.quarter}</td><td>${pt.green}</td><td>${pt.amber}</td><td>${pt.red}</td></tr>`).join('')}</tbody></table>
  </section>
  <section class="slide">
    <h2>01 · Quarterly OKR Scorecard (${qbr.okrScopeLabel})</h2>
    <table><thead><tr><th>Team & OKR</th><th>Goal / Min</th><th>${qbr.quarter}</th></tr></thead>
    <tbody>${slideOkrRows.map((r) => `<tr><td>${r.ownerName} · ${r.code}</td><td>${formatKpiVal(r.goal, r.unit)} / ${formatKpiVal(r.minExpected, r.unit)}</td><td>${formatKpiVal(r.current.val, r.unit)}</td></tr>`).join('')}</tbody></table>
    ${extraOkrCount > 0 ? `<p>Showing first ${slideOkrRows.length} of ${qbr.okrRows.length} OKRs.</p>` : ''}
  </section>
  <section class="slide">
    <h2>02 · Business Epics (${qbr.completedBusEpics.length} Completed · ${qbr.dueUnresolvedBusEpics.length} Due & Unresolved)</h2>
    <table><thead><tr><th>Business Epic</th><th>Status</th><th>TTE / TTM</th><th>Outcome</th></tr></thead>
    <tbody>${qbr.completedBusEpics.map((be) => { const f = computeWorkItemFlow(be); return `<tr><td>${be.key} · ${be.title}</td><td>Resolved ${be.resolutionDate}</td><td>TTE ${f.tte}d / TTM ${f.ttm}d</td><td>${be.outcome || '—'}</td></tr>`; }).join('')}</tbody></table>
  </section>
  <section class="slide">
    <h2>03 · Ways of Working Healthcheck Overview — ${qbr.quarter}</h2>
    ${qbr.portfolioWowGroups.map((pfGrp) => `<div style="margin-bottom:12px;">
      <div><strong>${pfGrp.portfolio.name}</strong> (${pfGrp.labCount} Journey Labs) ${pfGrp.openActionsCount > 0 ? loz('purp', `🎯 ${pfGrp.openActionsCount} Open Action${pfGrp.openActionsCount === 1 ? '' : 's'}`) : ''}</div>
      <div class="pipe">${pfGrp.stageOverview.map((st) => {
        const cap = st.red > 0 ? `${st.red} Red · ${st.greenPct}% G` : st.amber > 0 ? `${st.greenPct}% G · ${st.amberPct}% A` : '100% Green';
        return `<div class="pipe-box"><div>${st.stage.code}</div><div style="display:flex;height:6px;"><span style="width:${st.greenPct}%;background:var(--green)"></span><span style="width:${st.amberPct}%;background:var(--amber)"></span><span style="width:${st.redPct}%;background:var(--red)"></span></div><div>${cap}</div></div>`;
      }).join('')}</div>
    </div>`).join('')}
  </section>
  <section class="slide">
    <h2>04 · Focus Areas & Next Quarter Priorities (${qbr.projQuarters[0]})</h2>
    <div class="two-col">
      <div class="panel">
        <h3>Strongest & Focus PDLC Stages</h3>
        <ul>${strongStages.map((s) => `<li>${s.stage.code}: ${s.greenPct}% Green</li>`).join('')}${focusStages.map((s) => `<li>Focus ${s.stage.code}: ${s.redPct}% Red</li>`).join('')}</ul>
      </div>
      <div class="panel">
        <h3>Active Improvement Actions for ${qbr.projQuarters[0]} (${qbr.openScopedActions.length} Open)</h3>
        <ul>${qbr.openScopedActions.slice(0, 5).map((a) => `<li><strong>${a.unitName}:</strong> ${a.text} (${a.owner} · due ${a.targetDate})</li>`).join('') || '<li>None</li>'}</ul>
        <h3>Recommended Approach Updates from Delivered Epics</h3>
        <ul>${recUpdates.map((r) => `<li>${r.key}: ${r.rec}</li>`).join('') || '<li>Continue CoP sharing.</li>'}</ul>
      </div>
    </div>
  </section>
</div>
</body>
</html>`;
}
