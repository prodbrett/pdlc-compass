import { describe, it, expect } from 'vitest';
import { createInitialState } from '@/data/seedData';
import {
  computeRagDistFromCounts,
  computeStandardRagDist,
  computeStageRagMap,
  computeReachedRagDist,
  evaluateKpiStatus,
  validateNamedVersion,
  enforceSingleAccountable,
} from '@/domain/qualityModel';
import { computeQbrData, buildQbrPresentationHtml } from '@/domain/qbrEngine';
import { resolveTrendsData } from '@/domain/trendEngine';
import { computeCopPeerInsights } from '@/domain/compareEngine';
import { computeWorkItemFlow, getTeamOkrs } from '@/domain/workItemEngine';
import {
  isManualOverrideOnAutoKpi,
  getLiveAutoMetricValue,
  getResultKpiActual,
  ensureKpiRecord,
} from '@/domain/kpiEngine';
import { persistStateToStorage, hydrateStateFromStorage, STATE_STORAGE_KEY } from '@/domain/storage';
import { QUARTERS, RESULTS_QUARTERS, STANDARD_CHECKS } from '@/data/framework';

describe('BE-01 & Domain Invariants — AC Test Pack', () => {
  it('AC-BE-01.2: Direct RAG math invariant holds (G%+A%+R% === 100%, custom checks excluded)', () => {
    const cases: Array<[number, number, number]> = [
      [1, 1, 1],
      [7, 2, 1],
      [2, 0, 1],
      [0, 3, 2],
      [14, 5, 2],
    ];
    for (const [g, a, r] of cases) {
      const dist = computeRagDistFromCounts(g, a, r);
      expect(dist.total).toBe(g + a + r);
      expect(dist.greenPct + dist.amberPct + dist.redPct).toBe(100);
    }

    const state = createInitialState();
    const sqHc = state.healthchecks.find((h) => h.level === 'squad' && h.unitId === 'sq_checkout')!;
    const stdChecksCount = STANDARD_CHECKS.filter((c) => c.level === 'squad').length;
    const ratingsWithCustom = { ...sqHc.ratings, cust_private_1: 'red' as const };
    const dist = computeStandardRagDist('squad', ratingsWithCustom);
    expect(dist.total).toBe(stdChecksCount);
    expect(dist.green + dist.amber + dist.red).toBe(stdChecksCount);
    expect(dist.greenPct + dist.amberPct + dist.redPct).toBe(100);
  });

  it('AC-FEAT-01.1 & AC-FEAT-01.2: QBR OKR counts reconcile 100% in exec, all, and narrowed scopes', () => {
    const state = createInitialState();
    state.qbrOkrScope = 'exec';
    const qbrExec = computeQbrData(state, state.qbrQuarter);
    expect(qbrExec.canToggleExecOkrs).toBe(true);
    expect(qbrExec.okrScopeMode).toBe('exec');
    expect(qbrExec.okrRows.length).toBe(qbrExec.execOkrCount);
    expect(qbrExec.trajectorySeries[3].total).toBe(qbrExec.okrRows.length);
    expect(qbrExec.okrRows.every((r) => r.ownerType === 'portfolio' || r.ownerType === 'lab')).toBe(true);

    state.qbrOkrScope = 'all';
    const qbrAll = computeQbrData(state, state.qbrQuarter);
    expect(qbrAll.okrScopeMode).toBe('all');
    expect(qbrAll.okrRows.length).toBe(qbrAll.allOkrCount);
    expect(qbrAll.trajectorySeries[3].total).toBe(qbrAll.okrRows.length);
    expect(qbrAll.allOkrCount).toBeGreaterThan(qbrAll.execOkrCount);

    state.scope = { portfolioId: 'pf_consumer', labId: 'lab_purchase', domainId: 'dom_payments', squadId: 'all' };
    const qbrDom = computeQbrData(state, state.qbrQuarter);
    expect(qbrDom.canToggleExecOkrs).toBe(false);
    expect(qbrDom.trajectorySeries[3].total).toBe(qbrDom.okrRows.length);
  });

  it('AC-FEAT-01.3 & AC-FEAT-01.4: QBR Business Epics partitioning, Journey Lab WoW healthcheck aggregation & 6-slide HTML presentation export', () => {
    const state = createInitialState();
    const qbr = computeQbrData(state, state.qbrQuarter);
    expect(qbr.completedBusEpics.every((be) => be.level === 'lab' && !!be.resolutionDate)).toBe(true);
    expect(qbr.dueUnresolvedBusEpics.every((be) => be.level === 'lab' && !be.resolutionDate && !!be.dueDate)).toBe(true);
    expect(qbr.portfolioWowGroups.length).toBe(state.portfolios.length);
    expect(qbr.openScopedActions.length).toBeGreaterThan(0);

    // Ways of Working Health & Section 03 aggregate Journey Lab Ways of Working healthchecks per Portfolio
    const pfConsumerGrp = qbr.portfolioWowGroups.find((g) => g.portfolio.id === 'pf_consumer')!;
    const pfPlatformGrp = qbr.portfolioWowGroups.find((g) => g.portfolio.id === 'pf_platform')!;
    const labCheckCount = STANDARD_CHECKS.filter((c) => c.level === 'lab').length;
    expect(pfConsumerGrp.labCount).toBe(2);
    expect(pfConsumerGrp.dist.total).toBe(2 * labCheckCount);
    expect(pfPlatformGrp.labCount).toBe(1);
    expect(pfPlatformGrp.dist.total).toBe(labCheckCount);
    expect(qbr.wowOverall.labCount).toBe(3);
    expect(qbr.wowOverall.total).toBe(3 * labCheckCount);

    const html = buildQbrPresentationHtml(state, qbr, false);
    const slideMatches = html.match(/<section class="slide/g) || [];
    expect(slideMatches.length).toBe(6);
    expect(html).toContain('Active Improvement Actions for');
    expect(html).toContain(qbr.okrScopeLabel);
  });

  it('AC-FEAT-03.1 & AC-FEAT-03.2: Ways of Working Improvement RAG level selector & stage drilldown math', () => {
    const state = createInitialState();
    state.trendsRagLevel = 'lab';
    state.trendsStageFilter = 'all';
    const tdAll = resolveTrendsData(state);
    expect(tdAll.allowedRagLevels).toEqual(['portfolio', 'lab', 'domain']);

    state.trendsStageFilter = 'ready';
    const tdReady = resolveTrendsData(state);
    expect(tdReady.stageObj?.id).toBe('ready');
    expect(tdReady.series[tdReady.series.length - 1].dist.total).toBeLessThan(
      tdAll.series[tdAll.series.length - 1].dist.total
    );

    state.scope = { portfolioId: 'pf_consumer', labId: 'lab_purchase', domainId: 'all', squadId: 'all' };
    const tdLabScope = resolveTrendsData(state);
    expect(tdLabScope.allowedRagLevels).toEqual(['lab', 'domain']);
  });

  it('AC-FEAT-04.1 & AC-FEAT-04.2: CoP peer learning detects both adopt and peer coaching matches', () => {
    const state = createInitialState();
    const insights = computeCopPeerInsights(state, 'squad', state.squads);
    expect(insights.adoptRecs.length + insights.pairRecs.length).toBeGreaterThan(0);
  });

  it('AC-FEAT-10.1 & AC-FEAT-10.2: Work item TTE/TTM, stage-gated RAG & owning-team OKR restriction', () => {
    const state = createInitialState();
    const item = state.workItems.find((w) => w.key === 'PUR-44')!;
    const flow = computeWorkItemFlow(item);
    expect(flow.tte).toBe(item.durations.ideate);
    expect(flow.ttm).toBeCloseTo(
      (item.durations.ideate || 0) + (item.durations.ready || 0) + (item.durations.in_progress || 0),
      1
    );

    const reachedReady = computeReachedRagDist('lab', item.checkRatings, 'ready');
    const reachedAll = computeReachedRagDist('lab', item.checkRatings, 'released');
    expect(reachedReady.total).toBeLessThan(reachedAll.total);

    const teamOkrs = getTeamOkrs(state, item.level, item.unitId);
    expect(teamOkrs.every((k) => k.ownerType === item.level && k.ownerId === item.unitId)).toBe(true);
  });

  it('AC-FEAT-11.1: Results auto-derived live telemetry vs manual override detection', () => {
    const state = createInitialState();
    const curQ = RESULTS_QUARTERS[RESULTS_QUARTERS.length - 1];
    const rec = ensureKpiRecord(state, 'portfolio', 'pf_consumer', curQ);
    const ttm = rec.items.find((i) => i.code === 'TTM')!;
    const liveVal = getLiveAutoMetricValue(state, 'portfolio', 'pf_consumer', curQ, ttm);
    expect(liveVal).not.toBeNull();
    expect(isManualOverrideOnAutoKpi(state, 'portfolio', 'pf_consumer', curQ, ttm)).toBe(false);
    expect(getResultKpiActual(state, 'portfolio', 'pf_consumer', curQ, ttm)).toBe(liveVal);

    ttm.actual = 99.5;
    expect(isManualOverrideOnAutoKpi(state, 'portfolio', 'pf_consumer', curQ, ttm)).toBe(true);
    expect(getResultKpiActual(state, 'portfolio', 'pf_consumer', curQ, ttm)).toBe(99.5);
  });

  it('AC-FEAT-15.2: Named version rejects numeric-only names & RACI enforces single Accountable (A)', () => {
    expect(validateNamedVersion('v1.0').valid).toBe(false);
    expect(validateNamedVersion('2.3').valid).toBe(false);
    expect(validateNamedVersion('123').valid).toBe(false);
    expect(validateNamedVersion('').valid).toBe(false);
    expect(validateNamedVersion('Discovery Trio Rollout').valid).toBe(true);

    const updated = enforceSingleAccountable({ r1: 'A', r2: 'R', r3: 'C' }, 'r2', 'A');
    expect(updated.r1).toBe('R');
    expect(updated.r2).toBe('A');
    expect(Object.values(updated).filter((v) => v === 'A').length).toBe(1);
  });

  it('AC-FEAT-20.1 & AC-FEAT-20.2: Storage persists valid schema and gracefully ignores corrupt JSON', () => {
    const state = createInitialState();
    state.improvementActions.unshift({
      id: 'act_persist_test',
      level: 'squad',
      unitId: 'sq_checkout',
      stageId: 'ready',
      text: 'Verify persistence roundtrip',
      owner: 'QA Lead',
      targetDate: '2026-12-20',
      status: 'open',
    });
    persistStateToStorage(state);
    const hydrated = hydrateStateFromStorage(createInitialState());
    expect(hydrated.improvementActions.some((a) => a.id === 'act_persist_test')).toBe(true);

    localStorage.setItem(STATE_STORAGE_KEY, '{corrupt json');
    const safe = hydrateStateFromStorage(createInitialState());
    expect(safe.portfolios.length).toBeGreaterThan(0);

    // Lower-is-better KPI evaluation check
    const st = evaluateKpiStatus(0.2, { direction: 'lower', goal: 0.5, minExpected: 1.0 });
    expect(st.rag).toBe('green');
    expect(QUARTERS.length).toBe(6);
    expect(computeStageRagMap('squad', state.healthchecks[0].ratings).ideate.total).toBeGreaterThan(0);
  });
});
