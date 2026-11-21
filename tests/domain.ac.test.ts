import { describe, it, expect } from 'vitest';
import { createInitialState } from '@/data/seedData';
import {
  ACTION_WIP_LIMIT,
  computeRagDistFromCounts,
  computeStandardRagDist,
  computeStageRagMap,
  computeReachedRagDist,
  computeUnitProcessWeightSummary,
  evaluateGoalStatus,
  evaluateKpiStatus,
  validateNamedVersion,
  enforceSingleAccountable,
} from '@/domain/qualityModel';
import { getLatestHealthcheck, getRetrospectiveEvent, getStageProcedure } from '@/domain/orgHelpers';
import { computeQbrData, buildQbrPresentationHtml } from '@/domain/qbrEngine';
import { resolveTrendsData } from '@/domain/trendEngine';
import { computeCopPeerInsights } from '@/domain/compareEngine';
import {
  computeItemStageDiagnostic,
  computeStageCausalityDiagnostics,
  computeWorkItemFlow,
  computeWorkMixAndOutcomeSummary,
  getTeamOkrs,
  resolveKpiWorkMix,
  resolveWorkItemWorkMix,
} from '@/domain/workItemEngine';
import {
  isManualOverrideOnAutoKpi,
  getLiveAutoMetricValue,
  getQuarterAttainmentStats,
  getResultKpiActual,
  hasActiveWorkForGoal,
  ensureKpiRecord,
} from '@/domain/kpiEngine';
import { persistStateToStorage, hydrateStateFromStorage, STATE_STORAGE_KEY } from '@/domain/storage';
import {
  buildPlanningQuarters,
  buildResultsQuarters,
  CURRENT_QUARTER,
  getCurrentQuarter,
  QUARTERS,
  RESULTS_QUARTERS,
  STANDARD_CHECKS,
} from '@/data/framework';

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

  it('AC-FEAT-01.1 & AC-FEAT-01.2: QBR only shows the highest level of OKR based on the scope selector and reconciles 100%', () => {
    const state = createInitialState();

    // 1. Enterprise (All Portfolios) -> Portfolio Goals only
    const qbrEnt = computeQbrData(state, state.qbrQuarter);
    expect(qbrEnt.okrScopeLevel).toBe('portfolio');
    expect(qbrEnt.okrScopeLabel).toBe('Portfolio Goals');
    expect(qbrEnt.okrRows.length).toBeGreaterThan(0);
    expect(qbrEnt.okrRows.every((r) => r.ownerType === 'portfolio')).toBe(true);
    expect(qbrEnt.trajectorySeries[3].total).toBe(qbrEnt.okrRows.length);

    // 2. Specific Portfolio -> that Portfolio's Goals only
    state.scope = { portfolioId: 'pf_consumer', labId: 'all', domainId: 'all', squadId: 'all' };
    const qbrPf = computeQbrData(state, state.qbrQuarter);
    expect(qbrPf.okrScopeLevel).toBe('portfolio');
    expect(qbrPf.okrScopeLabel).toBe('Portfolio Goals');
    expect(qbrPf.okrRows.length).toBeGreaterThan(0);
    expect(qbrPf.okrRows.every((r) => r.ownerType === 'portfolio' && r.ownerId === 'pf_consumer')).toBe(true);
    expect(qbrPf.okrRows.length).toBeLessThan(qbrEnt.okrRows.length);
    expect(qbrPf.trajectorySeries[3].total).toBe(qbrPf.okrRows.length);

    // 3. Specific Journey Lab -> that Journey Lab's Goals only (no parent Portfolio or child Domain/Squad Goals)
    state.scope = { portfolioId: 'pf_consumer', labId: 'lab_purchase', domainId: 'all', squadId: 'all' };
    const qbrLab = computeQbrData(state, state.qbrQuarter);
    expect(qbrLab.okrScopeLevel).toBe('lab');
    expect(qbrLab.okrScopeLabel).toBe('Journey Lab Goals');
    expect(qbrLab.okrRows.length).toBeGreaterThan(0);
    expect(qbrLab.okrRows.every((r) => r.ownerType === 'lab' && r.ownerId === 'lab_purchase')).toBe(true);
    expect(qbrLab.trajectorySeries[3].total).toBe(qbrLab.okrRows.length);

    // 4. Specific Domain -> that Domain's Goals only
    state.scope = { portfolioId: 'pf_consumer', labId: 'lab_purchase', domainId: 'dom_payments', squadId: 'all' };
    const qbrDom = computeQbrData(state, state.qbrQuarter);
    expect(qbrDom.okrScopeLevel).toBe('domain');
    expect(qbrDom.okrScopeLabel).toBe('Domain Goals');
    expect(qbrDom.okrRows.length).toBeGreaterThan(0);
    expect(qbrDom.okrRows.every((r) => r.ownerType === 'domain' && r.ownerId === 'dom_payments')).toBe(true);
    expect(qbrDom.trajectorySeries[3].total).toBe(qbrDom.okrRows.length);

    // 5. Specific Squad -> that Squad's Goals only
    state.scope = { portfolioId: 'pf_consumer', labId: 'lab_purchase', domainId: 'dom_payments', squadId: 'sq_checkout' };
    const qbrSq = computeQbrData(state, state.qbrQuarter);
    expect(qbrSq.okrScopeLevel).toBe('squad');
    expect(qbrSq.okrScopeLabel).toBe('Squad Goals');
    expect(qbrSq.okrRows.length).toBeGreaterThan(0);
    expect(qbrSq.okrRows.every((r) => r.ownerType === 'squad' && r.ownerId === 'sq_checkout')).toBe(true);
    expect(qbrSq.trajectorySeries[3].total).toBe(qbrSq.okrRows.length);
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

  it('AC-FEAT-25.1 & AC-FEAT-25.2: Dynamic Quarter Calculation derives current quarter, 6-quarter planning horizon & 4-quarter results window across year boundaries', () => {
    // 1. Live system date consistency
    expect(CURRENT_QUARTER).toBe(getCurrentQuarter());
    expect(QUARTERS).toEqual(buildPlanningQuarters(5));
    expect(RESULTS_QUARTERS).toEqual(buildResultsQuarters(3));
    expect(QUARTERS.length).toBe(6);
    expect(RESULTS_QUARTERS.length).toBe(4);
    expect(QUARTERS[0]).toBe(CURRENT_QUARTER);
    expect(RESULTS_QUARTERS[RESULTS_QUARTERS.length - 1]).toBe(CURRENT_QUARTER);

    // 2. Arbitrary reference dates across Q1, Q2, Q3, Q4 and year boundaries
    const q1Date = new Date(2027, 1, 15); // Feb 15, 2027 -> Q1 2027
    expect(getCurrentQuarter(q1Date)).toBe('Q1 2027');
    expect(buildPlanningQuarters(5, q1Date)).toEqual([
      'Q1 2027',
      'Q2 2027',
      'Q3 2027',
      'Q4 2027',
      'Q1 2028',
      'Q2 2028',
    ]);
    expect(buildResultsQuarters(3, q1Date)).toEqual([
      'Q2 2026',
      'Q3 2026',
      'Q4 2026',
      'Q1 2027',
    ]);

    const q3Date = new Date(2028, 7, 10); // Aug 10, 2028 -> Q3 2028
    expect(getCurrentQuarter(q3Date)).toBe('Q3 2028');
    expect(buildPlanningQuarters(5, q3Date)).toEqual([
      'Q3 2028',
      'Q4 2028',
      'Q1 2029',
      'Q2 2029',
      'Q3 2029',
      'Q4 2029',
    ]);
    expect(buildResultsQuarters(3, q3Date)).toEqual([
      'Q4 2027',
      'Q1 2028',
      'Q2 2028',
      'Q3 2028',
    ]);

    // 3. Initial state dynamically binds to reference date
    const dynamicState = createInitialState(q1Date);
    expect(dynamicState.activeQuarter).toBe('Q1 2027');
    expect(dynamicState.resultsQuarter).toBe('Q1 2027');
    expect(dynamicState.qbrQuarter).toBe('Q1 2027');
    expect(dynamicState.quarterlyKpis.some((k) => k.quarter === 'Q1 2027')).toBe(true);
    expect(dynamicState.quarterlyKpis.some((k) => k.quarter === 'Q2 2026')).toBe(true);
    const pur44 = dynamicState.workItems.find((w) => w.key === 'PUR-44')!;
    expect(pur44.primaryKpiId).toBe('k_lab_lab_purchase_Q12027_CHK-DROP');
  });

  it('AC-FEAT-26.1 & AC-FEAT-26.2: Stage-to-Outcome & Stage-to-TTM causality engine proves IDEATE -> Outcome and READY+IN PROGRESS -> TTM relationships', () => {
    const state = createInitialState();
    const diag = computeStageCausalityDiagnostics(state, state.workItems);
    expect(diag.sampleCount).toBe(state.workItems.length);

    // 1. Cohort causality: Green IDEATE outperforms Amber/Red IDEATE on Outcome Hit-Rate
    expect(diag.ideateToOutcome.greenIdeateTotal).toBeGreaterThan(0);
    expect(diag.ideateToOutcome.weakIdeateTotal).toBeGreaterThan(0);
    expect(diag.ideateToOutcome.greenIdeateHitRatePct).toBeGreaterThan(
      diag.ideateToOutcome.weakIdeateHitRatePct
    );
    expect(diag.ideateToOutcome.hitRateLiftPts).toBeGreaterThan(0);

    // 2. Cohort causality: Green READY + IN PROGRESS achieves faster TTM than Amber/Red
    expect(diag.execToTtm.greenExecTotal).toBeGreaterThan(0);
    expect(diag.execToTtm.weakExecTotal).toBeGreaterThan(0);
    expect(diag.execToTtm.greenExecAvgTtm).toBeLessThan(diag.execToTtm.weakExecAvgTtm);
    expect(diag.execToTtm.ttmSavedDays).toBeGreaterThan(0);

    // 3. Per-item diagnostic: PUR-44 (all Green, Exceeded, TTM 17d <= 18d goal) vs PUR-51 (Amber IDEATE/READY, Red IN PROGRESS, Partial, TTM 20d > 18d goal)
    const pur44 = state.workItems.find((w) => w.key === 'PUR-44')!;
    const dPur44 = computeItemStageDiagnostic(state, pur44);
    expect(dPur44.ideateGreen).toBe(true);
    expect(dPur44.execGreen).toBe(true);
    expect(dPur44.ideateSignal).toBe('green');
    expect(dPur44.ttmSignal).toBe('green');
    expect(dPur44.ideateCausalNote).toMatch(/Green IDEATE discovery/i);
    expect(dPur44.ttmCausalNote).toMatch(/beating ≤18d goal/i);

    const pur51 = state.workItems.find((w) => w.key === 'PUR-51')!;
    const dPur51 = computeItemStageDiagnostic(state, pur51);
    expect(dPur51.ideateGreen).toBe(false);
    expect(dPur51.execGreen).toBe(false);
    expect(dPur51.ideateSignal).toBe('red');
    expect(dPur51.ttmSignal).toBe('red');
    expect(dPur51.ideateCausalNote).toMatch(/Amber\/Red IDEATE discovery/i);
    expect(dPur51.ttmCausalNote).toMatch(/Gaps in READY/i);
  });

  it('AC-FEAT-27.1: Process Weight analyzer detects Consultation Bloat (>=3 C or >=5 R+C) and Heavy SOP weight', () => {
    const state = createInitialState();
    const sq = state.squads.find((s) => s.id === 'sq_checkout')!;
    const summary = computeUnitProcessWeightSummary(state, 'squad', sq, getStageProcedure);
    expect(summary.stages.length).toBe(7);
    expect(summary.flaggedStages.length).toBeGreaterThan(0);
    // Squad IDEATE default has 3 C roles -> flagged for consultation bloat
    const ideateWeight = summary.stages.find((s) => s.stageId === 'ideate')!;
    expect(ideateWeight.hasConsultationBloat).toBe(true);
    expect(ideateWeight.warnings.some((w) => /Consultation bloat/i.test(w))).toBe(true);
    expect(ACTION_WIP_LIMIT).toBe(3);
  });

  it('AC-FEAT-28.1: Configurable Work Mix categories cascade via Option A (Explicit -> Primary Goal -> Portfolio Epic -> Unclassified) and calculate evaluated Outcome Hit-Rate', () => {
    const state = createInitialState();

    // 1. Goal cascade: Domain Goal PAY-AUTH inherits Strategic from Portfolio Goal REV-CONV
    const curQSlug = state.activeQuarter.replace(/\s+/g, '');
    const payAuthRes = resolveKpiWorkMix(state, `k_domain_dom_payments_${curQSlug}_PAY-AUTH`);
    expect(payAuthRes.category?.id).toBe('strategic');
    expect(payAuthRes.sourceKpiCode).toBe('REV-CONV');
    expect(payAuthRes.inherited).toBe(true);

    // 2. Option A precedence: PUR-44 has no direct workMix; parent PF-12 is Simplification,
    //    but Primary Goal CHK-DROP -> REV-CONV is Strategic -> Goal takes precedence over Portfolio Epic
    const pur44 = state.workItems.find((w) => w.key === 'PUR-44')!;
    expect(pur44.workMix).toBeUndefined();
    const pur44Res = resolveWorkItemWorkMix(state, pur44);
    expect(pur44Res.category?.id).toBe('strategic');
    expect(pur44Res.source).toBe('goal');
    expect(pur44Res.sourceLabel).toBe('Goal REV-CONV');

    // 3. Portfolio Epic fallback when deliverable has no Primary Goal
    const unlinkedChild = { ...pur44, id: 'wi_test_fallback', primaryKpiId: null, workMix: null };
    const fallbackRes = resolveWorkItemWorkMix(state, unlinkedChild);
    expect(fallbackRes.category?.id).toBe('simplification');
    expect(fallbackRes.source).toBe('portfolio_epic');

    // 4. Unclassified when neither Goal nor ancestor Epic has a category
    const orphanItem = { ...pur44, id: 'wi_test_orphan', primaryKpiId: null, parentWorkItemId: null, workMix: null };
    const orphanRes = resolveWorkItemWorkMix(state, orphanItem);
    expect(orphanRes.category).toBeNull();
    expect(orphanRes.source).toBe('unclassified');

    // 5. Summary across seeded items covers all 4 default categories and 83% hit-rate
    const summary = computeWorkMixAndOutcomeSummary(state, state.workItems);
    expect(summary.total).toBe(state.workItems.length);
    const countSum = summary.breakdown.reduce((acc, b) => acc + b.count, 0);
    expect(countSum).toBe(state.workItems.length);
    expect(summary.breakdown.map((b) => b.key)).toEqual([
      'strategic',
      'simplification',
      'resilience',
      'ktlo',
    ]);
    expect(summary.breakdown.every((b) => b.count >= 1)).toBe(true);
    expect(summary.evaluatedCount).toBe(6);
    expect(summary.hits).toBe(5);
    expect(summary.misses).toBe(1);
    expect(summary.hitRatePct).toBe(83);

    // 6. Configurable custom category cascades dynamically from Portfolio Goal to Deliverables
    state.workMixCategories.push({ id: 'regulatory', label: 'Regulatory', icon: '⚖️', badgeClass: 'badge-custom' });
    const pfConsumerRec = state.quarterlyKpis.find(
      (r) => r.ownerType === 'portfolio' && r.ownerId === 'pf_consumer' && r.quarter === state.activeQuarter
    )!;
    const revConv = pfConsumerRec.items.find((it) => it.code === 'REV-CONV')!;
    revConv.workMixId = 'regulatory';
    expect(resolveWorkItemWorkMix(state, pur44).category?.id).toBe('regulatory');
    const customSummary = computeWorkMixAndOutcomeSummary(state, state.workItems);
    expect(customSummary.breakdown.find((b) => b.key === 'regulatory')?.count).toBeGreaterThanOrEqual(3);

    // 7. QBR engine includes deliveryWorkMix and Slide 4 HTML includes Outcome Hit-Rate
    const qbr = computeQbrData(state, state.qbrQuarter);
    expect(qbr.deliveryWorkMix.total).toBe(
      qbr.completedBusEpics.length + qbr.dueUnresolvedBusEpics.length
    );
    const html = buildQbrPresentationHtml(state, qbr, false);
    expect(html).toContain('Outcome Hit-Rate:');
  });

  it('AC-FEAT-29.1: Ways of Working resolves a Key Agile Event (with deep-link) per stage and an All-Stages Retrospective Event per level/team', () => {
    const state = createInitialState();
    const sq = state.squads.find((s) => s.id === 'sq_checkout')!;

    // Every stage has a resolved Agile Event with a valid link
    const readyProc = getStageProcedure(state, 'squad', sq, 'ready');
    expect(readyProc.agileEvent?.name).toBe('Three Amigos Refinement');
    expect(readyProc.agileEvent?.link?.type).toBe('internal');
    expect(readyProc.agileEvent?.link?.viewId).toBe('run_review');

    // Legacy custom procedure without agileEvent falls back cleanly to level default
    const ideateProc = getStageProcedure(state, 'squad', sq, 'ideate');
    expect(ideateProc.agileEvent?.name).toBe('Product Trio Discovery Sync');

    // Overall All-Stages Retrospective Event resolves default and respects team override
    const defaultRetro = getRetrospectiveEvent(state, 'squad', sq);
    expect(defaultRetro.name).toMatch(/Squad Ways of Working Retrospective/i);
    expect(defaultRetro.link?.type).toBe('internal');
    expect(defaultRetro.link?.viewId).toBe('healthcheck');

    sq.retrospectiveEvent = {
      name: 'Checkout Retro Board',
      cadence: 'Weekly',
      link: { type: 'external', url: 'https://miro.com/checkout-retro', label: 'Miro Retro' },
    };
    const customRetro = getRetrospectiveEvent(state, 'squad', sq);
    expect(customRetro.name).toBe('Checkout Retro Board');
    expect(customRetro.link?.type).toBe('external');
    expect(customRetro.link?.url).toBe('https://miro.com/checkout-retro');
  });

  it('AC-FEAT-32.1 & AC-FEAT-32.2: 4-Tier Goal Attainment RAG assigns Blue (Met/Exceeded), Green (Above Min), Amber (Below Min w/ Active Work), and Red (Below Min w/ No Work)', () => {
    // 1. Direct 4-tier evaluator for higher-is-better and lower-is-better
    const higherTarget = { direction: 'higher' as const, goal: 10, minExpected: 6 };
    expect(evaluateGoalStatus(10, higherTarget, false).rag).toBe('blue');
    expect(evaluateGoalStatus(12, higherTarget, false).rag).toBe('blue');
    expect(evaluateGoalStatus(7, higherTarget, false).rag).toBe('green');
    expect(evaluateGoalStatus(6, higherTarget, false).rag).toBe('green');
    expect(evaluateGoalStatus(4, higherTarget, true).rag).toBe('amber');
    expect(evaluateGoalStatus(4, higherTarget, false).rag).toBe('red');

    const lowerTarget = { direction: 'lower' as const, goal: 14, minExpected: 18 };
    expect(evaluateGoalStatus(13.8, lowerTarget, false).rag).toBe('blue');
    expect(evaluateGoalStatus(16, lowerTarget, false).rag).toBe('green');
    expect(evaluateGoalStatus(20, lowerTarget, true).rag).toBe('amber');
    expect(evaluateGoalStatus(20, lowerTarget, false).rag).toBe('red');

    // 2. Active-work detection rolls up from In-Flight deliverables (PUR-51 -> CHK-DROP -> REV-CONV)
    const state = createInitialState();
    expect(hasActiveWorkForGoal(state, 'lab', 'lab_purchase', 'CHK-DROP')).toBe(true);
    expect(hasActiveWorkForGoal(state, 'portfolio', 'pf_consumer', 'REV-CONV')).toBe(true);
    expect(hasActiveWorkForGoal(state, 'portfolio', 'pf_platform', 'API-SLO')).toBe(true);
    expect(hasActiveWorkForGoal(state, 'squad', 'sq_wallet', 'WAL-FAIL')).toBe(false);

    // 3. Quarter attainment stats and QBR trajectory reconcile across all 4 buckets (blue + green + amber + red === measured)
    const allTargets = [
      ...state.portfolios.map((o) => ({ ownerType: 'portfolio' as const, owner: o })),
      ...state.journeyLabs.map((o) => ({ ownerType: 'lab' as const, owner: o })),
      ...state.domains.map((o) => ({ ownerType: 'domain' as const, owner: o })),
      ...state.squads.map((o) => ({ ownerType: 'squad' as const, owner: o })),
    ];
    const stats = getQuarterAttainmentStats(state, allTargets, state.resultsQuarter);
    expect(stats.blue + stats.green + stats.amber + stats.red).toBe(stats.measured);
    expect(stats.blue).toBeGreaterThan(0);
    // WAL-FAIL is below min (1.1% vs 1.0%) with no active work -> Red
    expect(stats.red).toBeGreaterThanOrEqual(1);

    const qbr = computeQbrData(state, state.qbrQuarter);
    const curPt = qbr.trajectorySeries[3];
    expect(curPt.blue + curPt.green + curPt.amber + curPt.red).toBe(curPt.total);
  });

  it('AC-FEAT-33.1: 4-tier Healthcheck RAG math includes Blue (Exceeded · No Longer Adding Value) and sums to 100%', () => {
    const dist = computeRagDistFromCounts(2, 1, 1, 2);
    expect(dist.blue).toBe(2);
    expect(dist.total).toBe(6);
    expect(dist.bluePct + dist.greenPct + dist.amberPct + dist.redPct).toBe(100);
    expect(dist.bluePct).toBe(33);

    const allBlue = computeRagDistFromCounts(0, 0, 0, 3);
    expect(allBlue.bluePct).toBe(100);
    expect(allBlue.greenPct).toBe(0);

    const state = createInitialState();
    const hc = getLatestHealthcheck(state, 'squad', 'sq_checkout');
    const firstKey = Object.keys(hc.ratings)[0];
    const modifiedRatings = { ...hc.ratings, [firstKey]: 'blue' as const };
    const stdDist = computeStandardRagDist('squad', modifiedRatings);
    expect(stdDist.blue).toBe(1);
    expect(stdDist.blue + stdDist.green + stdDist.amber + stdDist.red).toBe(stdDist.total);
    expect(stdDist.bluePct + stdDist.greenPct + stdDist.amberPct + stdDist.redPct).toBe(100);

    const stageMap = computeStageRagMap('squad', modifiedRatings);
    const totalBlueFromStages = Object.values(stageMap).reduce((acc, s) => acc + s.blue, 0);
    expect(totalBlueFromStages).toBe(1);

    const reached = computeReachedRagDist('squad', modifiedRatings, 'released');
    expect(reached.blue).toBe(1);
    expect(reached.bluePct + reached.greenPct + reached.amberPct + reached.redPct).toBe(100);
  });
});
