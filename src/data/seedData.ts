import type { AppState, OrgLevel, QuarterlyKpiRecord, RagScore, StageId } from '@/types/pdlc';
import {
  BLUEPRINT_ROLES,
  buildPlanningQuarters,
  buildResultsQuarters,
  DEFAULT_RETROSPECTIVE_EVENTS,
  DEFAULT_STAGE_GOALS,
  DEFAULT_WORK_MIX_CATEGORIES,
  STANDARD_CHECKS,
  makeDefaultProcedure,
} from '@/data/framework';

function fillRatings(level: OrgLevel, pattern: RagScore[]): Record<string, RagScore> {
  const checks = STANDARD_CHECKS.filter((c) => c.level === level);
  const out: Record<string, RagScore> = {};
  checks.forEach((c, idx) => {
    out[c.id] = pattern[idx % pattern.length];
  });
  return out;
}

function fillStageRatings(level: OrgLevel, stageMap: Record<StageId, RagScore>): Record<string, RagScore> {
  const checks = STANDARD_CHECKS.filter((c) => c.level === level);
  const out: Record<string, RagScore> = {};
  checks.forEach((c) => {
    out[c.id] = stageMap[c.stageId] || 'green';
  });
  return out;
}

export function createInitialState(refDate: Date = new Date()): AppState {
  const planningQuarters = buildPlanningQuarters(5, refDate);
  const resultsQuarters = buildResultsQuarters(3, refDate);
  const curQ = planningQuarters[0];
  const curQSlug = curQ.replace(/\s+/g, '');
  const quarterlyKpis: QuarterlyKpiRecord[] = [];

  const addHistory = (
    ownerType: OrgLevel,
    ownerId: string,
    defs: Array<{
      code: string;
      name: string;
      unit: string;
      direction: 'lower' | 'higher';
      goal: number;
      minExpected: number;
      builtIn?: boolean;
      parentCode?: string;
      parentOwnerType?: OrgLevel;
      parentOwnerId?: string;
      workMixId?: string | null;
      docUrl?: string;
      hist: [number, number, number, number | null];
    }>
  ) => {
    resultsQuarters.forEach((q, qIdx) => {
      const recId = `kset_${ownerType}_${ownerId}_${q.replace(/\s+/g, '')}`;
      quarterlyKpis.push({
        id: recId,
        ownerType,
        ownerId,
        quarter: q,
        items: defs.map((d) => ({
          id: `k_${ownerType}_${ownerId}_${q.replace(/\s+/g, '')}_${d.code}`,
          code: d.code,
          name: d.name,
          unit: d.unit,
          direction: d.direction,
          goal: d.goal,
          minExpected: d.minExpected,
          builtIn: !!d.builtIn,
          parentKpiRef:
            d.parentCode && d.parentOwnerType && d.parentOwnerId
              ? `k_${d.parentOwnerType}_${d.parentOwnerId}_${q.replace(/\s+/g, '')}_${d.parentCode}`
              : null,
          workMixId: d.workMixId ?? null,
          docUrl: d.docUrl || `https://docs.pdlc-compass.org/okrs/${d.code.toLowerCase()}`,
          actual: qIdx === 3 && (d.code === 'TTM' || d.code === 'TTE' || d.code === 'Q-GREEN') ? null : d.hist[qIdx],
          resultNote: '',
        })),
      });
    });
  };

  // Portfolios (2 portfolios * 3 OKRs = 6 OKRs) — Work Mix assigned at Portfolio Goal level and cascades downward
  addHistory('portfolio', 'pf_consumer', [
    { code: 'TTM', name: 'Time to Market (IDEATE+READY+IN PROGRESS)', unit: 'days', direction: 'lower', goal: 22, minExpected: 28, builtIn: true, workMixId: 'simplification', hist: [31, 28, 25, null] },
    { code: 'TTE', name: 'Time to Elaborate (IDEATE)', unit: 'days', direction: 'lower', goal: 5.5, minExpected: 7.5, builtIn: true, workMixId: 'simplification', hist: [8.2, 7.1, 6.2, null] },
    { code: 'REV-CONV', name: 'Digital Checkout Conversion Lift', unit: '%', direction: 'higher', goal: 4.5, minExpected: 3.0, workMixId: 'strategic', hist: [2.4, 3.1, 3.8, 4.6] },
  ]);
  addHistory('portfolio', 'pf_platform', [
    { code: 'TTM', name: 'Time to Market (IDEATE+READY+IN PROGRESS)', unit: 'days', direction: 'lower', goal: 24, minExpected: 30, builtIn: true, workMixId: 'simplification', hist: [34, 31, 27, null] },
    { code: 'TTE', name: 'Time to Elaborate (IDEATE)', unit: 'days', direction: 'lower', goal: 6.0, minExpected: 8.0, builtIn: true, workMixId: 'simplification', hist: [8.8, 7.9, 6.8, null] },
    { code: 'API-SLO', name: 'Core Platform Availability SLO', unit: '%', direction: 'higher', goal: 99.95, minExpected: 99.9, workMixId: 'resilience', hist: [99.86, 99.9, 99.92, 99.96] },
  ]);

  // Journey Labs (3 labs -> 10 OKRs => Portfolio + Lab = 16 OKRs!)
  addHistory('lab', 'lab_purchase', [
    { code: 'TTM', name: 'Time to Market', unit: 'days', direction: 'lower', goal: 18, minExpected: 24, builtIn: true, parentCode: 'TTM', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [27, 23, 20, null] },
    { code: 'TTE', name: 'Time to Elaborate', unit: 'days', direction: 'lower', goal: 4.5, minExpected: 6.5, builtIn: true, parentCode: 'TTE', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [7.2, 6.1, 5.1, null] },
    { code: 'CHK-DROP', name: 'Checkout Abandonment Rate', unit: '%', direction: 'lower', goal: 14.0, minExpected: 18.0, parentCode: 'REV-CONV', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [21.0, 18.5, 16.0, 13.8] },
    { code: 'Q-GREEN', name: 'Ways of Working Green %', unit: '%', direction: 'higher', goal: 75, minExpected: 60, parentCode: 'TTM', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [48, 57, 67, null] },
  ]);
  addHistory('lab', 'lab_acquire', [
    { code: 'TTM', name: 'Time to Market', unit: 'days', direction: 'lower', goal: 20, minExpected: 26, builtIn: true, parentCode: 'TTM', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [29, 27, 25, null] },
    { code: 'TTE', name: 'Time to Elaborate', unit: 'days', direction: 'lower', goal: 5.0, minExpected: 7.0, builtIn: true, parentCode: 'TTE', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [7.8, 7.2, 6.4, null] },
    { code: 'ACT-7D', name: '7-Day Self-Serve Activation', unit: '%', direction: 'higher', goal: 42, minExpected: 35, parentCode: 'REV-CONV', parentOwnerType: 'portfolio', parentOwnerId: 'pf_consumer', hist: [31, 34, 37, 39] },
  ]);
  addHistory('lab', 'lab_core', [
    { code: 'TTM', name: 'Time to Market', unit: 'days', direction: 'lower', goal: 20, minExpected: 26, builtIn: true, parentCode: 'TTM', parentOwnerType: 'portfolio', parentOwnerId: 'pf_platform', hist: [30, 27, 24, null] },
    { code: 'TTE', name: 'Time to Elaborate', unit: 'days', direction: 'lower', goal: 5.0, minExpected: 7.0, builtIn: true, parentCode: 'TTE', parentOwnerType: 'portfolio', parentOwnerId: 'pf_platform', hist: [7.6, 6.9, 6.0, null] },
    { code: 'P95-LAT', name: 'Edge Gateway P95 Latency', unit: 'ms', direction: 'lower', goal: 120, minExpected: 160, parentCode: 'API-SLO', parentOwnerType: 'portfolio', parentOwnerId: 'pf_platform', hist: [195, 170, 145, 118] },
  ]);

  // Domains (4 domains * 2 OKRs = 8 OKRs)
  addHistory('domain', 'dom_payments', [
    { code: 'PAY-AUTH', name: 'Payment Auth Success Rate', unit: '%', direction: 'higher', goal: 98.5, minExpected: 97.5, parentCode: 'CHK-DROP', parentOwnerType: 'lab', parentOwnerId: 'lab_purchase', hist: [97.1, 97.6, 98.1, 98.7] },
    { code: 'PAY-ERR', name: 'Payment Error Budget Burn', unit: '%', direction: 'lower', goal: 0.4, minExpected: 0.8, parentCode: 'CHK-DROP', parentOwnerType: 'lab', parentOwnerId: 'lab_purchase', hist: [0.95, 0.72, 0.55, 0.35] },
  ]);
  addHistory('domain', 'dom_loyalty', [
    { code: 'LOY-RED', name: 'Loyalty Redemption Rate', unit: '%', direction: 'higher', goal: 34, minExpected: 28, parentCode: 'CHK-DROP', parentOwnerType: 'lab', parentOwnerId: 'lab_purchase', hist: [24, 27, 30, 33] },
    { code: 'LOY-NPS', name: 'Member Loyalty NPS', unit: 'pts', direction: 'higher', goal: 58, minExpected: 48, parentCode: 'CHK-DROP', parentOwnerType: 'lab', parentOwnerId: 'lab_purchase', hist: [44, 47, 51, 55] },
  ]);
  addHistory('domain', 'dom_onboarding', [
    { code: 'ONB-COMP', name: 'Sign-Up Flow Completion', unit: '%', direction: 'higher', goal: 68, minExpected: 60, parentCode: 'ACT-7D', parentOwnerType: 'lab', parentOwnerId: 'lab_acquire', hist: [55, 58, 61, 63] },
    { code: 'ONB-TTV', name: 'Time to First Value', unit: 'days', direction: 'lower', goal: 2.0, minExpected: 3.5, parentCode: 'ACT-7D', parentOwnerType: 'lab', parentOwnerId: 'lab_acquire', hist: [4.2, 3.8, 3.1, 2.7] },
  ]);
  addHistory('domain', 'dom_identity', [
    { code: 'ID-AUTH', name: 'Federated Token Auth Latency', unit: 'ms', direction: 'lower', goal: 45, minExpected: 70, parentCode: 'P95-LAT', parentOwnerType: 'lab', parentOwnerId: 'lab_core', hist: [82, 72, 58, 44] },
    { code: 'ID-INC', name: 'P1/P2 Auth Incidents', unit: 'cnt', direction: 'lower', goal: 0, minExpected: 1, parentCode: 'P95-LAT', parentOwnerType: 'lab', parentOwnerId: 'lab_core', hist: [3, 2, 1, 0] },
  ]);

  // Squads (5 squads -> 9 OKRs => total across all 4 levels = 6 + 10 + 8 + 9 = 33 OKRs!)
  addHistory('squad', 'sq_checkout', [
    { code: 'CHK-SPD', name: 'Checkout Page Load P75', unit: 's', direction: 'lower', goal: 1.4, minExpected: 2.0, parentCode: 'PAY-AUTH', parentOwnerType: 'domain', parentOwnerId: 'dom_payments', workMixId: 'ktlo', hist: [2.4, 2.0, 1.6, 1.3] },
    { code: 'Q-GREEN', name: 'Squad Standard Green %', unit: '%', direction: 'higher', goal: 75, minExpected: 60, parentCode: 'PAY-AUTH', parentOwnerType: 'domain', parentOwnerId: 'dom_payments', hist: [38, 52, 71, null] },
  ]);
  addHistory('squad', 'sq_wallet', [
    { code: 'WAL-ADOPT', name: 'Express Wallet Share', unit: '%', direction: 'higher', goal: 32, minExpected: 24, parentCode: 'PAY-AUTH', parentOwnerType: 'domain', parentOwnerId: 'dom_payments', hist: [18, 21, 23, 25] },
    { code: 'WAL-FAIL', name: 'Token Retry Failure Rate', unit: '%', direction: 'lower', goal: 0.5, minExpected: 1.0, parentCode: 'PAY-ERR', parentOwnerType: 'domain', parentOwnerId: 'dom_payments', hist: [1.6, 1.4, 1.2, 1.1] },
  ]);
  addHistory('squad', 'sq_rewards', [
    { code: 'REW-ENG', name: 'Weekly Rewards Engagement', unit: '%', direction: 'higher', goal: 45, minExpected: 35, parentCode: 'LOY-RED', parentOwnerType: 'domain', parentOwnerId: 'dom_loyalty', hist: [32, 36, 40, 44] },
    { code: 'REW-BUG', name: 'Escaped Rewards Defects', unit: 'cnt', direction: 'lower', goal: 1, minExpected: 3, parentCode: 'LOY-NPS', parentOwnerType: 'domain', parentOwnerId: 'dom_loyalty', hist: [5, 4, 2, 1] },
  ]);
  addHistory('squad', 'sq_growth', [
    { code: 'GRW-INV', name: 'Team Invite Acceptance', unit: '%', direction: 'higher', goal: 52, minExpected: 42, parentCode: 'ONB-COMP', parentOwnerType: 'domain', parentOwnerId: 'dom_onboarding', hist: [36, 40, 43, 46] },
  ]);
  addHistory('squad', 'sq_platform', [
    { code: 'PLT-DF', name: 'Daily Production Deploys', unit: 'cnt', direction: 'higher', goal: 12, minExpected: 8, parentCode: 'ID-AUTH', parentOwnerType: 'domain', parentOwnerId: 'dom_identity', hist: [6, 8, 10, 13] },
    { code: 'PLT-CFR', name: 'Change Failure Rate', unit: '%', direction: 'lower', goal: 3.0, minExpected: 6.0, parentCode: 'ID-INC', parentOwnerType: 'domain', parentOwnerId: 'dom_identity', hist: [8.0, 6.2, 4.1, 2.5] },
  ]);

  const customWalletReady = {
    ...makeDefaultProcedure('squad', 'ready'),
    name: 'Async Ticket Grooming (Custom)',
    isCustom: true,
  };
  const customCheckoutIdeate = {
    ...makeDefaultProcedure('squad', 'ideate'),
    name: 'Continuous Trio Prototype Sprint',
    isCustom: true,
  };

  return {
    view: 'qbr',
    currentUserId: 'admin',
    activeQuarter: curQ,
    resultsQuarter: resultsQuarters[resultsQuarters.length - 1],
    qbrQuarter: curQ,
    qbrOkrScope: 'exec',
    resultsLevelFilter: 'all',
    resultsCollapsedCards: {},
    resultsSnapshots: [],
    kpiLevelFilter: 'all',
    kpiViewMode: 'table',
    kpiOnlyOrphans: false,
    trendsRagLevel: 'auto',
    trendsStageFilter: 'all',
    chartToggles: { ttm: true, tte: true, versions: true, resolvedItems: true },
    deliveryReviewFilter: 'all',
    somViewMode: 'roster',
    somQueueFilter: 'action_needed',
    blueprintRoles: {
      portfolio: BLUEPRINT_ROLES.portfolio.map((r) => ({ ...r })),
      lab: BLUEPRINT_ROLES.lab.map((r) => ({ ...r })),
      domain: BLUEPRINT_ROLES.domain.map((r) => ({ ...r })),
      squad: BLUEPRINT_ROLES.squad.map((r) => ({ ...r })),
    },
    onboardingRoleId: null,
    onboardingOnlyActiveStages: false,
    pendingLessonBanner: null,
    sidebarCollapsed: false,
    wowHealthcheckTeam: { level: '', unitId: '' },
    configWowTeam: { level: '', unitId: '' },
    wowReadTarget: { level: '', unitId: '' },
    scope: { portfolioId: 'all', labId: 'all', domainId: 'all', squadId: 'all' },
    deliveryScope: { portfolioId: 'all', portfolioEpicId: 'all', businessEpicId: 'all', capabilityId: 'all', featureId: 'all', teamFilter: null },
    expandedNodes: {},
    expandedReviewNodes: {},
    selectedWorkItemId: 'wi_be_pur44',
    activeDeliveryCheckItemId: null,
    stageGoals: JSON.parse(JSON.stringify(DEFAULT_STAGE_GOALS)),
    defaultStageProcedures: { portfolio: {}, lab: {}, domain: {}, squad: {} },
    defaultRetrospectiveEvents: JSON.parse(JSON.stringify(DEFAULT_RETROSPECTIVE_EVENTS)),
    defaultWowVersionNames: {
      portfolio: 'Standard Portfolio Default',
      lab: 'Standard Journey Lab Default',
      domain: 'Standard Domain Default',
      squad: 'Standard Squad Default',
    },
    portfolios: [
      {
        id: 'pf_consumer',
        name: 'Consumer Commerce Portfolio',
        sponsor: 'Elena Rostova (EVP)',
        activeVersionName: 'Lean Guardrail Refresh',
        blueprintAssignments: {
          pf_exec: 'Elena Rostova',
          pf_pmo: 'Claire Bennett',
          pf_fin: 'David Park',
          pf_arch: 'Rajesh Nair',
        },
        nonBlueprintRoles: [
          {
            id: 'nbr_pf1',
            roleName: 'Commerce Regulatory Counsel',
            holder: 'Hannah Cho',
            justification: 'Dedicated PCI & privacy guidance across Checkout and Wallet labs.',
            status: 'approved_coo',
            pmoNote: 'Claire Bennett escalated to COO on 2026-09-12',
            cooDecisionDate: '2026-09-18',
          },
        ],
      },
      {
        id: 'pf_platform',
        name: 'Core Platform & Cloud Portfolio',
        sponsor: 'Marcus Vance (CTO)',
        activeVersionName: 'Zero-Trust Platform Baseline',
        blueprintAssignments: {
          pf_exec: 'Marcus Vance',
          pf_pmo: 'Owen Morales',
          pf_fin: 'Sarah Jenkins',
          pf_arch: 'Vacant',
        },
        nonBlueprintRoles: [],
      },
    ],
    journeyLabs: [
      {
        id: 'lab_purchase',
        portfolioId: 'pf_consumer',
        name: 'Purchase & Checkout Lab',
        activeVersionName: 'Journey Trio & Thin Capability Slicing',
        blueprintAssignments: {
          lab_lead: 'Sophia Alverez',
          lab_pm: 'Daniel Brooks',
          lab_rte: 'Kieran Patel',
          lab_des: 'Maya Lin',
          lab_arch: 'Tomoko Sato',
        },
        nonBlueprintRoles: [
          {
            id: 'nbr_lab1',
            roleName: 'Conversion Analytics Specialist',
            holder: 'Liam O’Connor',
            justification: 'Embedded experimentation lead for checkout funnel A/B testing.',
            status: 'pending_pmo',
            pmoNote: 'Submitted to Claire Bennett (Consumer PMO) on 2026-11-10',
            cooDecisionDate: null,
          },
        ],
      },
      {
        id: 'lab_acquire',
        portfolioId: 'pf_consumer',
        name: 'Customer Acquisition Lab',
        activeVersionName: 'Acquisition Discovery Baseline',
        blueprintAssignments: {
          lab_lead: 'Nadia Okafor',
          lab_pm: 'Chris Taylor',
          lab_rte: 'Vacant',
          lab_des: 'Zoe Carter',
          lab_arch: 'Victor Hugo',
        },
        nonBlueprintRoles: [],
      },
      {
        id: 'lab_core',
        portfolioId: 'pf_platform',
        name: 'Identity & Edge Fabric Lab',
        activeVersionName: 'Platform Contract-First Wave',
        blueprintAssignments: {
          lab_lead: 'Arjun Mehta',
          lab_pm: 'Grace Kim',
          lab_rte: 'Ben Carter',
          lab_des: 'N/A',
          lab_arch: 'Dr. Nina Volkov',
        },
        nonBlueprintRoles: [
          {
            id: 'nbr_lab2',
            roleName: 'Principal Security Chaos Engineer',
            holder: 'Samir Gupta',
            justification: 'Continuous zero-trust fault injection across federated auth gateways.',
            status: 'escalated_coo',
            pmoNote: 'Owen Morales escalated to COO on 2026-11-12',
            cooDecisionDate: null,
          },
        ],
      },
    ],
    domains: [
      {
        id: 'dom_payments',
        labId: 'lab_purchase',
        name: 'Payments & Checkout Domain',
        activeVersionName: 'Contract-Lock Payments Wave',
        blueprintAssignments: {
          dom_lead: 'Carlos Mendez',
          dom_gpm: 'Rachel Green',
          dom_arch: 'Tariq Hassan',
          dom_qa: 'Mei Ling',
          dom_rel: 'Jake Peralta',
        },
        nonBlueprintRoles: [],
      },
      {
        id: 'dom_loyalty',
        labId: 'lab_purchase',
        name: 'Loyalty & Rewards Domain',
        activeVersionName: 'Loyalty Event-Driven Baseline',
        blueprintAssignments: {
          dom_lead: 'Olivia Sterling',
          dom_gpm: 'Noah Adams',
          dom_arch: 'Priya Singh',
          dom_qa: 'Lucas Meyer',
          dom_rel: 'Eva Rostova',
        },
        nonBlueprintRoles: [],
      },
      {
        id: 'dom_onboarding',
        labId: 'lab_acquire',
        name: 'Self-Serve Onboarding Domain',
        activeVersionName: 'Self-Serve Baseline',
        blueprintAssignments: {
          dom_lead: 'Ethan Hunt',
          dom_gpm: 'Chloe Park',
          dom_arch: 'Samira Ali',
          dom_qa: 'Vacant',
          dom_rel: 'Devon Lee',
        },
        nonBlueprintRoles: [],
      },
      {
        id: 'dom_identity',
        labId: 'lab_core',
        name: 'Federated Identity Domain',
        activeVersionName: 'Zero-Downtime Auth Standard',
        blueprintAssignments: {
          dom_lead: 'Ananya Rao',
          dom_gpm: 'Leo Grant',
          dom_arch: 'Martin Lindqvist',
          dom_qa: 'Klara Novak',
          dom_rel: 'Omar Farooq',
        },
        nonBlueprintRoles: [],
      },
    ],
    squads: [
      {
        id: 'sq_checkout',
        domainId: 'dom_payments',
        name: 'Checkout Squad',
        size: 8,
        activeVersionName: 'Three Amigos & Trunk Reset',
        blueprintAssignments: {
          sq_pm: 'Priya Patel',
          sq_tl: 'Alex Rivera',
          sq_design: 'Jordan Blake',
          sq_eng: '4 Engineers',
          sq_qa: 'Lina Zhou',
          sq_coach: 'Sam Taylor',
        },
        nonBlueprintRoles: [],
        stageProcedures: { ideate: customCheckoutIdeate },
      },
      {
        id: 'sq_wallet',
        domainId: 'dom_payments',
        name: 'Mobile Wallet Squad',
        size: 7,
        activeVersionName: 'Wallet Tokenization Baseline',
        blueprintAssignments: {
          sq_pm: 'Kevin Wu',
          sq_tl: 'Sonia Alvarez',
          sq_design: 'Tessa Reed',
          sq_eng: '3 Engineers',
          sq_qa: 'Andre Silva',
          sq_coach: 'Sam Taylor',
        },
        nonBlueprintRoles: [],
        stageProcedures: { ready: customWalletReady },
      },
      {
        id: 'sq_rewards',
        domainId: 'dom_loyalty',
        name: 'Rewards Engine Squad',
        size: 7,
        activeVersionName: 'Automated DoD Rollout',
        blueprintAssignments: {
          sq_pm: 'Mia Foster',
          sq_tl: 'Dylan Cho',
          sq_design: 'Avery Ross',
          sq_eng: '3 Engineers',
          sq_qa: 'Nora White',
          sq_coach: 'Jamie Cruz',
        },
        nonBlueprintRoles: [],
      },
      {
        id: 'sq_growth',
        domainId: 'dom_onboarding',
        name: 'Growth & Activation Squad',
        size: 6,
        activeVersionName: 'Experiment Loop v2',
        blueprintAssignments: {
          sq_pm: 'Benji Morales',
          sq_tl: 'Hana Kim',
          sq_design: 'Gabe Ortiz',
          sq_eng: '3 Engineers',
          sq_qa: 'Vacant',
          sq_coach: 'Jamie Cruz',
        },
        nonBlueprintRoles: [],
      },
      {
        id: 'sq_platform',
        domainId: 'dom_identity',
        name: 'Auth & Edge Squad',
        size: 8,
        activeVersionName: 'Canary Zero-Trust Cadence',
        blueprintAssignments: {
          sq_pm: 'Rohan Das',
          sq_tl: 'Freya Holm',
          sq_design: 'N/A',
          sq_eng: '5 Engineers',
          sq_qa: 'Toby Vance',
          sq_coach: 'Morgan Ellis',
        },
        nonBlueprintRoles: [],
      },
    ],
    healthchecks: [
      // Checkout Squad longitudinal progression
      { id: 'hc_c1', level: 'squad', unitId: 'sq_checkout', label: 'May Baseline', recordedAt: '2026-05-18', facilitator: 'Sam Taylor', tteDays: 9.5, ttmDays: 33.0, ratings: fillRatings('squad', ['red', 'amber', 'red', 'amber', 'green', 'red']) },
      { id: 'hc_c2', level: 'squad', unitId: 'sq_checkout', label: 'Jun Check-in', recordedAt: '2026-06-24', facilitator: 'Sam Taylor', tteDays: 8.4, ttmDays: 29.5, ratings: fillRatings('squad', ['amber', 'amber', 'red', 'green', 'amber', 'red']) },
      { id: 'hc_c3', level: 'squad', unitId: 'sq_checkout', label: 'Aug Post-Discovery', recordedAt: '2026-08-05', facilitator: 'Sam Taylor', tteDays: 5.8, ttmDays: 24.0, ratings: fillRatings('squad', ['green', 'amber', 'amber', 'green', 'green', 'amber']) },
      { id: 'hc_c4', level: 'squad', unitId: 'sq_checkout', label: 'Oct Post-Slicing', recordedAt: '2026-10-14', facilitator: 'Sam Taylor', tteDays: 4.7, ttmDays: 19.5, ratings: fillRatings('squad', ['green', 'green', 'amber', 'green', 'green', 'green']) },
      { id: 'hc_c5', level: 'squad', unitId: 'sq_checkout', label: 'Nov Check-in', recordedAt: '2026-11-18', facilitator: 'Sam Taylor', tteDays: 4.2, ttmDays: 17.5, ratings: fillRatings('squad', ['green', 'green', 'green', 'green', 'amber', 'green']) },
      // Other Squads
      { id: 'hc_w1', level: 'squad', unitId: 'sq_wallet', label: 'Nov Check-in', recordedAt: '2026-11-14', facilitator: 'Sam Taylor', tteDays: 7.2, ttmDays: 26.5, ratings: fillRatings('squad', ['amber', 'red', 'amber', 'red', 'amber']) },
      { id: 'hc_r1', level: 'squad', unitId: 'sq_rewards', label: 'Nov Check-in', recordedAt: '2026-11-17', facilitator: 'Jamie Cruz', tteDays: 4.8, ttmDays: 20.5, ratings: fillRatings('squad', ['green', 'green', 'amber', 'green']) },
      { id: 'hc_g1', level: 'squad', unitId: 'sq_growth', label: 'Nov Check-in', recordedAt: '2026-11-16', facilitator: 'Jamie Cruz', tteDays: 3.4, ttmDays: 22.0, ratings: fillRatings('squad', ['green', 'green', 'red', 'amber', 'green']) },
      { id: 'hc_p1', level: 'squad', unitId: 'sq_platform', label: 'Nov Check-in', recordedAt: '2026-11-15', facilitator: 'Morgan Ellis', tteDays: 6.2, ttmDays: 18.0, ratings: fillRatings('squad', ['amber', 'red', 'green', 'green', 'green']) },
      // Portfolios
      { id: 'hc_pf1', level: 'portfolio', unitId: 'pf_consumer', label: 'Jun Portfolio', recordedAt: '2026-06-15', facilitator: 'Claire Bennett', tteDays: 7.5, ttmDays: 28.0, ratings: fillRatings('portfolio', ['amber', 'red', 'amber', 'green', 'amber']) },
      { id: 'hc_pf2', level: 'portfolio', unitId: 'pf_consumer', label: 'Nov Portfolio', recordedAt: '2026-11-15', facilitator: 'Claire Bennett', tteDays: 5.2, ttmDays: 21.0, ratings: fillRatings('portfolio', ['green', 'green', 'amber', 'green', 'green']) },
      { id: 'hc_pf3', level: 'portfolio', unitId: 'pf_platform', label: 'Jun Portfolio', recordedAt: '2026-06-18', facilitator: 'Owen Morales', tteDays: 8.2, ttmDays: 31.0, ratings: fillRatings('portfolio', ['amber', 'red', 'red', 'amber', 'green']) },
      { id: 'hc_pf4', level: 'portfolio', unitId: 'pf_platform', label: 'Nov Portfolio', recordedAt: '2026-11-16', facilitator: 'Owen Morales', tteDays: 5.8, ttmDays: 23.5, ratings: fillRatings('portfolio', ['green', 'amber', 'amber', 'green', 'green']) },
      // Journey Labs
      { id: 'hc_lp1', level: 'lab', unitId: 'lab_purchase', label: 'Jun Lab', recordedAt: '2026-06-20', facilitator: 'Kieran Patel', tteDays: 6.8, ttmDays: 24.5, ratings: fillRatings('lab', ['amber', 'amber', 'red', 'green', 'amber']) },
      { id: 'hc_lp2', level: 'lab', unitId: 'lab_purchase', label: 'Sep Lab', recordedAt: '2026-09-18', facilitator: 'Kieran Patel', tteDays: 5.2, ttmDays: 20.5, ratings: fillRatings('lab', ['green', 'amber', 'green', 'green', 'amber']) },
      { id: 'hc_lp3', level: 'lab', unitId: 'lab_purchase', label: 'Nov Lab', recordedAt: '2026-11-17', facilitator: 'Kieran Patel', tteDays: 4.3, ttmDays: 17.5, ratings: fillRatings('lab', ['green', 'green', 'green', 'amber', 'green']) },
      { id: 'hc_la1', level: 'lab', unitId: 'lab_acquire', label: 'Jun Lab', recordedAt: '2026-06-21', facilitator: 'Nadia Okafor', tteDays: 7.4, ttmDays: 27.5, ratings: fillRatings('lab', ['red', 'amber', 'red', 'amber', 'amber']) },
      { id: 'hc_la2', level: 'lab', unitId: 'lab_acquire', label: 'Nov Lab', recordedAt: '2026-11-16', facilitator: 'Nadia Okafor', tteDays: 5.8, ttmDays: 23.0, ratings: fillRatings('lab', ['amber', 'green', 'amber', 'red', 'green']) },
      { id: 'hc_lc1', level: 'lab', unitId: 'lab_core', label: 'Jun Lab', recordedAt: '2026-06-22', facilitator: 'Ben Carter', tteDays: 7.0, ttmDays: 26.5, ratings: fillRatings('lab', ['amber', 'red', 'amber', 'green', 'amber']) },
      { id: 'hc_lc2', level: 'lab', unitId: 'lab_core', label: 'Nov Lab', recordedAt: '2026-11-15', facilitator: 'Ben Carter', tteDays: 4.9, ttmDays: 19.5, ratings: fillRatings('lab', ['green', 'green', 'amber', 'green', 'green']) },
      // Domains
      { id: 'hc_dp1', level: 'domain', unitId: 'dom_payments', label: 'Sep Domain', recordedAt: '2026-09-10', facilitator: 'Carlos Mendez', tteDays: 5.5, ttmDays: 22.0, ratings: fillRatings('domain', ['green', 'amber', 'amber', 'green']) },
      { id: 'hc_dp2', level: 'domain', unitId: 'dom_payments', label: 'Nov Domain', recordedAt: '2026-11-15', facilitator: 'Carlos Mendez', tteDays: 4.6, ttmDays: 18.5, ratings: fillRatings('domain', ['green', 'green', 'amber', 'green']) },
      { id: 'hc_dl1', level: 'domain', unitId: 'dom_loyalty', label: 'Nov Domain', recordedAt: '2026-11-14', facilitator: 'Olivia Sterling', tteDays: 5.1, ttmDays: 21.0, ratings: fillRatings('domain', ['green', 'amber', 'green', 'amber']) },
      { id: 'hc_do1', level: 'domain', unitId: 'dom_onboarding', label: 'Nov Domain', recordedAt: '2026-11-13', facilitator: 'Ethan Hunt', tteDays: 6.0, ttmDays: 24.5, ratings: fillRatings('domain', ['amber', 'red', 'amber', 'green']) },
      { id: 'hc_di1', level: 'domain', unitId: 'dom_identity', label: 'Nov Domain', recordedAt: '2026-11-15', facilitator: 'Ananya Rao', tteDays: 4.8, ttmDays: 19.0, ratings: fillRatings('domain', ['green', 'green', 'green', 'amber']) },
    ],
    customChecks: [
      {
        id: 'cust_chk_1',
        level: 'squad',
        unitId: 'sq_checkout',
        stageId: 'in_progress',
        name: 'Pairing on Payment Gateway Changes',
        green: 'All gateway adapter edits paired or mobbed.',
        red: 'Solo gateway edits without design walkthrough.',
        latestRag: 'green',
      },
    ],
    approachVersions: [
      { id: 'ver_sq1', level: 'squad', unitId: 'sq_checkout', name: 'Discovery Trio Rollout', effectiveDate: '2026-07-10', author: 'Priya Patel', area: 'IDEATE', summary: 'Shifted from PM-only specs to Product Trio prototyping with 5 customer tests.' },
      { id: 'ver_sq2', level: 'squad', unitId: 'sq_checkout', name: 'Three Amigos & Trunk Reset', effectiveDate: '2026-09-22', author: 'Alex Rivera', area: 'READY & IN PROGRESS', summary: 'Adopted 20-minute Three Amigos slicing and strict WIP <= 1.5 per engineer.' },
      { id: 'ver_lp1', level: 'lab', unitId: 'lab_purchase', name: 'Journey Trio & Thin Capability Slicing', effectiveDate: '2026-08-28', author: 'Sophia Alverez', area: 'READY', summary: 'Introduced cross-domain capability contract lock before READY exit.' },
      { id: 'ver_pf1', level: 'portfolio', unitId: 'pf_consumer', name: 'Lean Guardrail Refresh', effectiveDate: '2026-08-15', author: 'Claire Bennett', area: 'INTAKE & IDEATE', summary: 'Streamlined Lean Business Case reviews to 5-day SLA.' },
      { id: 'ver_def_sq', level: 'squad', unitId: '__default__', name: 'Enterprise Squad Default Baseline', effectiveDate: '2026-05-01', author: 'Portfolio Agile PMO', area: 'ALL STAGES', summary: 'Published baseline 7-stage Squad Default Ways of Working.' },
    ],
    workItems: [
      {
        id: 'wi_pe_pf12',
        level: 'portfolio',
        unitId: 'pf_consumer',
        parentWorkItemId: null,
        key: 'PF-12',
        title: 'Omnichannel Loyalty & Wallet Modernization',
        workMix: 'simplification',
        versionName: 'Lean Guardrail Refresh',
        currentStage: 'released',
        status: 'Completed',
        outcomeRating: 'exceeded',
        targetStart: '2026-07-01',
        targetEnd: '2026-11-15',
        dueDate: '2026-11-15',
        resolutionDate: '2026-11-10',
        primaryKpiId: `k_portfolio_pf_consumer_${curQSlug}_REV-CONV`,
        secondaryKpiIds: [`k_portfolio_pf_consumer_${curQSlug}_TTM`],
        durations: { intake: 3, backlog: 4, ideate: 5.0, ready: 4.0, in_progress: 11.0, done: 2.0, released: 1.5 },
        checkRatings: fillStageRatings('portfolio', { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'amber', done: 'green', released: 'green' }),
        stageRag: { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'amber', done: 'green', released: 'green' },
        outcome: 'Conversion lifted +4.6% across mobile & web checkout.',
        lessons: 'Early privacy & legal alignment cut IDEATE rework in half.',
        recommendedApproachChange: 'Embed Legal & Privacy sign-off into Lean Business Case kickoff.',
        checksHistory: [
          { date: '2026-11-11', label: 'Post-Launch Review', facilitator: 'Claire Bennett', green: 18, amber: 3, red: 0, total: 21, greenPct: 86, amberPct: 14, redPct: 0, outcomeRating: 'exceeded', outcome: 'Exceeded conversion target (+4.6%).', lessons: 'Strong IDEATE quality enabled smooth release.' },
        ],
      },
      {
        id: 'wi_pe_pf19',
        level: 'portfolio',
        unitId: 'pf_platform',
        parentWorkItemId: null,
        key: 'PF-19',
        title: 'Zero-Trust API Gateway Consolidation',
        workMix: 'resilience',
        versionName: 'Zero-Trust Platform Baseline',
        currentStage: 'in_progress',
        status: 'In Flight',
        outcomeRating: 'on_track',
        targetStart: '2026-09-01',
        targetEnd: '2026-12-20',
        dueDate: '2026-12-20',
        resolutionDate: '',
        primaryKpiId: `k_portfolio_pf_platform_${curQSlug}_API-SLO`,
        secondaryKpiIds: [],
        durations: { intake: 2, backlog: 5, ideate: 5.5, ready: 4.0, in_progress: 9.0, done: 0, released: 0 },
        checkRatings: fillStageRatings('portfolio', { intake: 'green', backlog: 'amber', ideate: 'green', ready: 'green', in_progress: 'amber', done: 'amber', released: 'amber' }),
        stageRag: { intake: 'green', backlog: 'amber', ideate: 'green', ready: 'green', in_progress: 'amber', done: null, released: null },
        outcome: '60% of edge routes migrated with 99.96% SLO maintained.',
        lessons: 'Automated contract tests avoided gateway regressions.',
        recommendedApproachChange: '',
        checksHistory: [],
      },
      {
        id: 'wi_be_pur44',
        level: 'lab',
        unitId: 'lab_purchase',
        parentWorkItemId: 'wi_pe_pf12',
        key: 'PUR-44',
        title: 'Frictionless Guest-to-Member Checkout Journey',
        versionName: 'Journey Trio & Thin Capability Slicing',
        currentStage: 'released',
        status: 'Completed',
        outcomeRating: 'exceeded',
        targetStart: '2026-08-15',
        targetEnd: '2026-10-30',
        dueDate: '2026-10-30',
        resolutionDate: '2026-10-25',
        primaryKpiId: `k_lab_lab_purchase_${curQSlug}_CHK-DROP`,
        secondaryKpiIds: [`k_lab_lab_purchase_${curQSlug}_TTM`],
        durations: { intake: 2, backlog: 3, ideate: 4.0, ready: 3.5, in_progress: 9.5, done: 1.5, released: 1.0 },
        checkRatings: fillStageRatings('lab', { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'green', done: 'green', released: 'green' }),
        stageRag: { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'green', done: 'green', released: 'green' },
        outcome: 'Reduced checkout abandonment from 16.0% to 13.8% (-2.2 pts).',
        lessons: 'Trio prototyping with 6 shoppers eliminated two redundant address steps before engineering began.',
        recommendedApproachChange: 'Standardize 5-user prototype validation gate for all Checkout Business Epics.',
        checksHistory: [
          { date: '2026-10-28', label: '14-Day Outcome Review', facilitator: 'Kieran Patel', green: 21, amber: 0, red: 0, total: 21, greenPct: 100, amberPct: 0, redPct: 0, outcomeRating: 'exceeded', outcome: 'Checkout drop fell to 13.8%.', lessons: 'Thin vertical slices cut TTM to 17.0d.' },
        ],
      },
      {
        id: 'wi_be_pur51',
        level: 'lab',
        unitId: 'lab_purchase',
        parentWorkItemId: 'wi_pe_pf12',
        key: 'PUR-51',
        title: 'Checkout Subscriptions & Saved Billing Profiles',
        versionName: 'Journey Trio & Thin Capability Slicing',
        currentStage: 'in_progress',
        status: 'In Flight',
        outcomeRating: 'partial',
        targetStart: '2026-10-01',
        targetEnd: '2026-12-10',
        dueDate: '2026-12-10',
        resolutionDate: '',
        primaryKpiId: `k_lab_lab_purchase_${curQSlug}_CHK-DROP`,
        secondaryKpiIds: [],
        durations: { intake: 2, backlog: 4, ideate: 5.5, ready: 4.5, in_progress: 10.0, done: 0, released: 0 },
        checkRatings: fillStageRatings('lab', { intake: 'green', backlog: 'green', ideate: 'amber', ready: 'amber', in_progress: 'red', done: 'amber', released: 'amber' }),
        stageRag: { intake: 'green', backlog: 'green', ideate: 'amber', ready: 'amber', in_progress: 'red', done: null, released: null },
        outcome: '',
        lessons: 'Pending recurring billing webhook contract from partner gateway.',
        recommendedApproachChange: 'Require mock partner webhook contract before READY exit.',
        checksHistory: [],
      },
      {
        id: 'wi_be_core11',
        level: 'lab',
        unitId: 'lab_core',
        parentWorkItemId: 'wi_pe_pf19',
        key: 'CORE-11',
        title: 'Unified Identity & Edge Routing Fabric',
        versionName: 'Platform Contract-First Wave',
        currentStage: 'released',
        status: 'Completed',
        outcomeRating: 'met',
        targetStart: '2026-08-20',
        targetEnd: '2026-11-05',
        dueDate: '2026-11-05',
        resolutionDate: '2026-11-03',
        primaryKpiId: `k_lab_lab_core_${curQSlug}_P95-LAT`,
        secondaryKpiIds: [],
        durations: { intake: 2, backlog: 3, ideate: 4.5, ready: 3.5, in_progress: 10.5, done: 2.0, released: 1.0 },
        checkRatings: fillStageRatings('lab', { intake: 'green', backlog: 'green', ideate: 'green', ready: 'amber', in_progress: 'green', done: 'green', released: 'green' }),
        stageRag: { intake: 'green', backlog: 'green', ideate: 'green', ready: 'amber', in_progress: 'green', done: 'green', released: 'green' },
        outcome: 'P95 edge latency improved to 118ms (beating 120ms goal).',
        lessons: 'Canary rollout caught a cache TTL mismatch at 5% traffic.',
        recommendedApproachChange: '',
        checksHistory: [],
      },
      {
        id: 'wi_cap_pay204',
        level: 'domain',
        unitId: 'dom_payments',
        parentWorkItemId: 'wi_be_pur44',
        key: 'PAY-204',
        title: 'Apple Pay & Tokenized Saved Wallet Capability',
        versionName: 'Contract-Lock Payments Wave',
        currentStage: 'released',
        status: 'Completed',
        outcomeRating: 'exceeded',
        targetStart: '2026-09-01',
        targetEnd: '2026-10-20',
        dueDate: '2026-10-20',
        resolutionDate: '2026-10-18',
        primaryKpiId: `k_domain_dom_payments_${curQSlug}_PAY-AUTH`,
        secondaryKpiIds: [`k_domain_dom_payments_${curQSlug}_PAY-ERR`],
        durations: { intake: 1.5, backlog: 2, ideate: 3.5, ready: 3.0, in_progress: 8.5, done: 1.5, released: 1.0 },
        checkRatings: fillStageRatings('domain', { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'green', done: 'green', released: 'green' }),
        stageRag: { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'green', done: 'green', released: 'green' },
        outcome: 'Payment auth success reached 98.7% with 0.35% error budget burn.',
        lessons: 'Upfront tokenized schema contract avoided cross-squad merge delays.',
        recommendedApproachChange: '',
        checksHistory: [],
      },
      {
        id: 'wi_feat_chk512',
        level: 'squad',
        unitId: 'sq_checkout',
        parentWorkItemId: 'wi_cap_pay204',
        key: 'CHK-512',
        title: 'One-Tap Biometric Express Checkout Button',
        versionName: 'Three Amigos & Trunk Reset',
        currentStage: 'released',
        status: 'Completed',
        outcomeRating: 'exceeded',
        targetStart: '2026-09-15',
        targetEnd: '2026-10-15',
        dueDate: '2026-10-15',
        resolutionDate: '2026-10-12',
        primaryKpiId: `k_squad_sq_checkout_${curQSlug}_CHK-SPD`,
        secondaryKpiIds: [],
        durations: { intake: 1, backlog: 1.5, ideate: 3.0, ready: 2.0, in_progress: 6.5, done: 1.0, released: 1.0 },
        checkRatings: fillStageRatings('squad', { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'green', done: 'green', released: 'green' }),
        stageRag: { intake: 'green', backlog: 'green', ideate: 'green', ready: 'green', in_progress: 'green', done: 'green', released: 'green' },
        outcome: 'P75 load time improved to 1.3s; 34% of returning shoppers adopted one-tap.',
        lessons: 'Three Amigos edge-case list caught iOS Safari autofill bug prior to build.',
        recommendedApproachChange: 'Add Safari/WebView biometric checklist to Three Amigos template.',
        checksHistory: [],
      },
    ],
    improvementActions: [
      { id: 'act_1', level: 'squad', unitId: 'sq_checkout', stageId: 'in_progress', text: 'Keep PR review turnaround under 4h with rotating reviewer rota', owner: 'Alex Rivera', targetDate: '2026-12-05', status: 'open' },
      { id: 'act_2', level: 'lab', unitId: 'lab_acquire', stageId: 'ready', text: 'Adopt Three Amigos edge-case checklist before READY exit', owner: 'Nadia Okafor', targetDate: '2026-12-10', status: 'open' },
      { id: 'act_3', level: 'portfolio', unitId: 'pf_consumer', stageId: 'ideate', text: 'Include Legal & Privacy sign-off in Lean Business Case kickoff', owner: 'Claire Bennett (PMO)', targetDate: '2026-12-12', status: 'open' },
    ],
    workMixCategories: DEFAULT_WORK_MIX_CATEGORIES.map((c) => ({ ...c })),
    quarterlyKpis,
  };
}
