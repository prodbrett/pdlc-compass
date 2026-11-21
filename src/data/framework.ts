import type {
  AgileEventDefinition,
  BlueprintRole,
  LevelInfo,
  OrgLevel,
  RaciValue,
  SopDocument,
  StageDefinition,
  StageId,
  StageProcedure,
  StandardCheck,
  ViewId,
  WorkMixCategoryDef,
} from '@/types/pdlc';

export const INTERNAL_VIEW_OPTIONS: Array<{ id: ViewId; label: string; section: string }> = [
  { id: 'qbr', label: 'Quarterly Business Review (QBR)', section: 'Review & Insights' },
  { id: 'portfolio', label: 'Delivery Rollup', section: 'Review & Insights' },
  { id: 'trends', label: 'Ways of Working Improvement', section: 'Review & Insights' },
  { id: 'compare', label: 'Community of Practice', section: 'Review & Insights' },
  { id: 'grid', label: 'Ways of Working', section: 'Review & Insights' },
  { id: 'audit', label: 'Ways of Working History', section: 'Review & Insights' },
  { id: 'onboarding', label: 'Playbooks', section: 'Review & Insights' },
  { id: 'workitems', label: 'Delivery Reviews', section: 'Review & Insights' },
  { id: 'healthcheck', label: 'Ways of Working Healthcheck', section: 'Inspect & Adapt' },
  { id: 'run_review', label: 'Delivery Healthcheck', section: 'Inspect & Adapt' },
  { id: 'results_healthcheck', label: 'Goals Healthcheck', section: 'Inspect & Adapt' },
  { id: 'org', label: 'Organization Structure', section: 'Configure & Govern' },
  { id: 'som', label: 'Role Blueprint & Roster', section: 'Configure & Govern' },
  { id: 'kpis', label: 'Quarterly Goals & Alignment', section: 'Configure & Govern' },
  { id: 'config_wow', label: 'Ways of Working & Stage Goals', section: 'Configure & Govern' },
  { id: 'config_deliverables', label: 'Deliverables & Jira Import', section: 'Configure & Govern' },
];

export const DEFAULT_RETROSPECTIVE_EVENTS: Record<OrgLevel, AgileEventDefinition> = {
  portfolio: {
    name: 'Portfolio Inspect & Adapt Retrospective',
    cadence: 'Quarterly',
    purpose: 'Inspect Portfolio Ways of Working across all 7 PDLC stages, prune governance weight, and verify action impact.',
    docUrl: 'https://docs.pdlc-compass.org/events/portfolio-retrospective',
    link: { type: 'internal', viewId: 'healthcheck', label: 'Ways of Working Healthcheck' },
  },
  lab: {
    name: 'Journey Lab Inspect & Adapt Retrospective',
    cadence: 'Monthly',
    purpose: 'Review cross-domain flow across all 7 stages, remove handoff friction, and track verified improvement actions.',
    docUrl: 'https://docs.pdlc-compass.org/events/lab-retrospective',
    link: { type: 'internal', viewId: 'healthcheck', label: 'Ways of Working Healthcheck' },
  },
  domain: {
    name: 'Domain Ways of Working Retrospective',
    cadence: 'Monthly',
    purpose: 'Evaluate architectural contracts, stage quality checks, and simplification opportunities across all 7 stages.',
    docUrl: 'https://docs.pdlc-compass.org/events/domain-retrospective',
    link: { type: 'internal', viewId: 'healthcheck', label: 'Ways of Working Healthcheck' },
  },
  squad: {
    name: 'Squad Ways of Working Retrospective',
    cadence: 'Bi-Weekly',
    purpose: 'Reflect across all 7 PDLC stages, simplify procedures, and verify the impact of completed improvement actions.',
    docUrl: 'https://docs.pdlc-compass.org/events/squad-retrospective',
    link: { type: 'internal', viewId: 'healthcheck', label: 'Ways of Working Healthcheck' },
  },
};

export const DEFAULT_WORK_MIX_CATEGORIES: WorkMixCategoryDef[] = [
  { id: 'strategic', label: 'Strategic', icon: '🚀', badgeClass: 'badge-approved' },
  { id: 'simplification', label: 'Simplification', icon: '🪶', badgeClass: 'badge-custom' },
  { id: 'resilience', label: 'Resilience', icon: '🛡️', badgeClass: 'rag-green' },
  { id: 'ktlo', label: 'KTLO', icon: '🔧', badgeClass: 'badge-standard' },
];

export const STAGES: StageDefinition[] = [
  { id: 'intake', code: 'INTAKE', label: 'Intake' },
  { id: 'backlog', code: 'BACKLOG', label: 'Backlog' },
  { id: 'ideate', code: 'IDEATE', label: 'Ideate' },
  { id: 'ready', code: 'READY', label: 'Ready' },
  { id: 'in_progress', code: 'IN PROGRESS', label: 'In Progress' },
  { id: 'done', code: 'DONE', label: 'Done' },
  { id: 'released', code: 'RELEASED', label: 'Released' },
];

export function getCurrentQuarter(refDate: Date = new Date()): string {
  const qNum = Math.floor(refDate.getMonth() / 3) + 1;
  return `Q${qNum} ${refDate.getFullYear()}`;
}

export function buildPlanningQuarters(aheadCount = 5, refDate: Date = new Date()): string[] {
  const startQ = Math.floor(refDate.getMonth() / 3); // 0..3
  const startYear = refDate.getFullYear();
  const out: string[] = [];
  for (let i = 0; i <= aheadCount; i += 1) {
    const totalQ = startQ + i;
    const qNum = (totalQ % 4) + 1;
    const yr = startYear + Math.floor(totalQ / 4);
    out.push(`Q${qNum} ${yr}`);
  }
  return out;
}

export function buildResultsQuarters(pastCount = 3, refDate: Date = new Date()): string[] {
  const startQ = Math.floor(refDate.getMonth() / 3);
  const startYear = refDate.getFullYear();
  const out: string[] = [];
  for (let i = -pastCount; i <= 0; i += 1) {
    const totalQ = startQ + i;
    const yrOffset = Math.floor(totalQ / 4);
    const qNum = (((totalQ % 4) + 4) % 4) + 1;
    out.push(`Q${qNum} ${startYear + yrOffset}`);
  }
  return out;
}

export const CURRENT_QUARTER = getCurrentQuarter();

export const QUARTERS = buildPlanningQuarters(5);

export const RESULTS_QUARTERS = buildResultsQuarters(3);

export const LEVEL_INFO: Record<OrgLevel, LevelInfo> = {
  portfolio: {
    label: 'Portfolio',
    plural: 'Portfolios',
    jiraType: 'Portfolio Epic',
    focus: 'Enterprise investment guardrails, strategic themes & cross-lab funding.',
    okrRole: 'Owns Portfolio strategic Goals plus top-level TTM & TTE flow targets.',
    governance: 'Includes Portfolio Agile PMO Lead who reviews Non-Blueprint Role Deviations and escalates to COO.',
    cssClass: 'lvl-portfolio',
  },
  lab: {
    label: 'Journey Lab',
    plural: 'Journey Labs',
    jiraType: 'Business Epic',
    focus: 'End-to-end customer journey outcomes, cross-domain sequencing & Business Epic delivery.',
    okrRole: 'Owns Journey Lab outcome Goals aligned to Portfolio Goals, plus Lab TTM/TTE targets.',
    governance: 'Aggregates Journey Lab standard healthchecks into Portfolio QBR Ways of Working health.',
    cssClass: 'lvl-lab',
  },
  domain: {
    label: 'Domain',
    plural: 'Domains',
    jiraType: 'Capability',
    focus: 'Architectural cohesion, shared contracts, SLOs & multi-squad Capability delivery.',
    okrRole: 'Owns Domain capability/reliability Goals mapped up to Journey Lab Goals.',
    governance: 'Standard Operating Model domain blueprint with single-Accountable stage governance.',
    cssClass: 'lvl-domain',
  },
  squad: {
    label: 'Squad',
    plural: 'Squads',
    jiraType: 'Feature',
    focus: 'Continuous discovery, thin vertical slicing, trunk delivery & Feature outcome verification.',
    okrRole: 'Owns Squad product & engineering Goals mapped up to Domain Goals.',
    governance: 'Cross-functional persistent squad following Default or self-defined Named Ways of Working.',
    cssClass: 'lvl-squad',
  },
};

export const BLUEPRINT_ROLES: Record<OrgLevel, BlueprintRole[]> = {
  portfolio: [
    { id: 'pf_exec', name: 'Portfolio Lead / VP', short: 'Portfolio Lead' },
    { id: 'pf_pmo', name: 'Portfolio Agile PMO Lead', short: 'Agile PMO', isPmo: true },
    { id: 'pf_fin', name: 'Lean Portfolio Finance Partner', short: 'Finance' },
    { id: 'pf_arch', name: 'Enterprise Architect', short: 'Ent. Arch' },
  ],
  lab: [
    { id: 'lab_lead', name: 'Journey Lab Lead', short: 'Lab Lead' },
    { id: 'lab_pm', name: 'Principal Product Manager', short: 'Principal PM' },
    { id: 'lab_rte', name: 'Release Train Engineer (RTE)', short: 'RTE' },
    { id: 'lab_des', name: 'Design Lead', short: 'Design Lead' },
    { id: 'lab_arch', name: 'Solution Architect', short: 'Sol. Arch' },
  ],
  domain: [
    { id: 'dom_lead', name: 'Domain Engineering Lead', short: 'Dom. Eng Lead' },
    { id: 'dom_gpm', name: 'Group Product Manager', short: 'Group PM' },
    { id: 'dom_arch', name: 'Domain Architect', short: 'Dom. Arch' },
    { id: 'dom_qa', name: 'Quality Engineering Lead', short: 'QE Lead' },
    { id: 'dom_rel', name: 'Release / SRE Lead', short: 'SRE Lead' },
  ],
  squad: [
    { id: 'sq_pm', name: 'Product Manager', short: 'PM' },
    { id: 'sq_tl', name: 'Tech Lead', short: 'Tech Lead' },
    { id: 'sq_design', name: 'Product Designer', short: 'Designer' },
    { id: 'sq_eng', name: 'Software Engineers', short: 'Engineers' },
    { id: 'sq_qa', name: 'Quality Engineer', short: 'QE' },
    { id: 'sq_coach', name: 'Agile Coach / Scrum Master', short: 'Agile Coach' },
  ],
};

export const SOPS: Record<string, SopDocument> = {
  sop_pf_guardrail: {
    id: 'sop_pf_guardrail',
    title: 'Portfolio Lean Investment & Guardrail SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/portfolio-guardrails',
    steps: [
      'Validate strategic theme alignment and Goal hypothesis',
      'Review capacity allocation against Portfolio funding guardrails',
      'Confirm legal, privacy, and enterprise architecture prerequisites',
      'Publish Lean Business Case decision and funding runway',
    ],
    checklist: [
      'Explicit Goal target linked to Portfolio Epic',
      'Cost-of-delay / WSJF prioritization recorded',
      'Named single Accountable executive owner assigned',
    ],
  },
  sop_lab_epic: {
    id: 'sop_lab_epic',
    title: 'Journey Lab Business Epic Discovery & Readiness SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/lab-business-epics',
    steps: [
      'Frame customer journey hypothesis and measurable target outcomes',
      'Run cross-domain dependency mapping and architecture review',
      'Slice Business Epic into incremental Capabilities with clear DoR',
      'Track post-release journey telemetry at 14-day review',
    ],
    checklist: [
      'Customer evidence validates problem statement',
      'Cross-domain dependencies explicitly committed',
      'Primary & Secondary Lab Goals linked before READY exit',
    ],
  },
  sop_dom_arch: {
    id: 'sop_dom_arch',
    title: 'Domain Capability Contract & SLO Readiness SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/domain-capability-contracts',
    steps: [
      'Lock API/event contracts and backward compatibility plan',
      'Verify SLO, observability, and security threat-model readiness',
      'Coordinate multi-squad integration cadence and feature flags',
      'Run automated contract & integration verification before release',
    ],
    checklist: [
      'Versioned API/event schemas reviewed by Domain Architect',
      'SLOs & alerting dashboards defined prior to build',
      'Rollback and canary verification tested',
    ],
  },
  sop_intake_pm: {
    id: 'sop_intake_pm',
    title: 'Squad Weekly Opportunity Triage SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/squad-opportunity-triage',
    steps: [
      'Review incoming customer, support, and stakeholder opportunities',
      'Score expected Goal impact vs. effort with Tech Lead and Designer',
      'Accept or decline within 5 business days with written rationale',
    ],
    checklist: [
      'Every accepted item links to an active Squad Goal',
      'No un-triaged items older than 7 days',
    ],
  },
  sop_ideate_cust: {
    id: 'sop_ideate_cust',
    title: 'Product Trio Discovery & Prototyping SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/trio-discovery',
    steps: [
      'PM, Designer, and Tech Lead co-create assumption map',
      'Validate interactive prototype with at least 5 target users',
      'Document technical feasibility and scope boundaries before READY',
    ],
    checklist: [
      'Product Trio co-authored discovery brief',
      'Prototype tested with real users and notes archived',
      'Time to Elaborate stays within squad TTE target',
    ],
  },
  sop_ready_amigos: {
    id: 'sop_ready_amigos',
    title: 'Three Amigos Vertical Slicing & DoR SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/three-amigos-slicing',
    steps: [
      'Run 20-minute Three Amigos (PM, Dev, QE) edge-case review',
      'Slice features into vertical increments deliverable in <= 3 days',
      'Lock executable acceptance criteria and telemetry events',
    ],
    checklist: [
      'Given/When/Then acceptance criteria written and agreed',
      'Edge cases, error states, and analytics instrumentation specified',
      'Zero unresolved external blockers entering IN PROGRESS',
    ],
  },
  sop_ip_wip: {
    id: 'sop_ip_wip',
    title: 'Strict WIP Limits & Trunk-Based Delivery SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/wip-trunk-delivery',
    steps: [
      'Enforce squad WIP limit (<= 1.5 active items per engineer)',
      'Merge small PRs (< 300 lines) behind feature flags daily',
      'Maintain < 4h peer code-review turnaround via rotating rota',
    ],
    checklist: [
      'WIP limit respected on active sprint/kanban board',
      'Automated CI tests pass on every trunk commit',
    ],
  },
  sop_done_dod: {
    id: 'sop_done_dod',
    title: 'Automated Definition of Done Verification SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/automated-dod',
    steps: [
      'Execute automated unit, integration, accessibility, and contract suites',
      'Verify observability logs, metrics, and alert thresholds in staging',
      'Complete security scan with zero critical/high findings',
    ],
    checklist: [
      'Automated regression pack green with zero flaky skips',
      'Release notes and runbook updated',
    ],
  },
  sop_rel_canary: {
    id: 'sop_rel_canary',
    title: 'Canary Rollout & 14-Day Outcome Review SOP',
    docUrl: 'https://docs.pdlc-compass.org/sops/canary-outcome-review',
    steps: [
      'Roll out progressively (5% -> 25% -> 100%) with automated error-budget gates',
      'Record Resolution Date and verify production telemetry health',
      'Run 14-day Outcome & Lessons Learnt review against Primary Goal',
    ],
    checklist: [
      'Zero P1/P2 rollout regressions during canary bake',
      'Measured customer outcome logged in Delivery Reviews',
    ],
  },
};

const CHECK_TEMPLATES: Record<StageId, Array<{ key: string; name: string; green: string; red: string }>> = {
  intake: [
    { key: 'align', name: 'Strategic & Goal Alignment', green: 'Every accepted request explicitly maps to an active Goal.', red: 'Ad-hoc work enters without Goal linkage.' },
    { key: 'sla', name: 'Intake Triage Cadence', green: 'Requests triaged with clear decision within 5 days.', red: 'Un-triaged requests pile up for weeks.' },
    { key: 'clarity', name: 'Problem Framing Quality', green: 'Customer/business problem framed clearly before solutioning.', red: 'Prescribed solutions enter without problem evidence.' },
  ],
  backlog: [
    { key: 'order', name: 'Outcome-Ordered Priority', green: 'Backlog ordered strictly by measurable value & cost of delay.', red: 'Competing top priorities cause constant thrash.' },
    { key: 'hygiene', name: 'Backlog Freshness & Size', green: 'Stale items pruned regularly; top queue well-groomed.', red: 'Bloated backlog with outdated or duplicate items.' },
    { key: 'deps', name: 'Dependency Visibility', green: 'Upstream/downstream dependencies surfaced early.', red: 'Surprise blockers discovered mid-delivery.' },
  ],
  ideate: [
    { key: 'trio', name: 'Cross-Functional Discovery', green: 'Product, Design & Tech co-lead discovery together.', red: 'Siloed handoffs with late engineering involvement.' },
    { key: 'evidence', name: 'Evidence-Based Validation', green: 'Customer/data validation confirms hypothesis before build.', red: 'Assumptions untested prior to commitment.' },
    { key: 'scope', name: 'Right-Sized Elaboration (TTE)', green: 'Elaboration stays focused within TTE target window.', red: 'Analysis paralysis inflates Time to Elaborate.' },
  ],
  ready: [
    { key: 'slice', name: 'Thin Vertical Slicing', green: 'Work sliced into small, independently verifiable increments.', red: 'Monolithic multi-sprint batches enter build.' },
    { key: 'ac', name: 'Testable Acceptance Criteria', green: 'Clear Given/When/Then criteria & edge cases locked.', red: 'Ambiguous requirements cause rework during build.' },
    { key: 'dor', name: 'Definition of Ready Discipline', green: 'External dependencies, UX & contracts resolved before start.', red: 'Unready items pulled into IN PROGRESS.' },
  ],
  in_progress: [
    { key: 'wip', name: 'WIP Limit & Flow Focus', green: 'Strict WIP limits keep flow smooth and unblock fast.', red: 'High WIP causes context-switching & long cycle time.' },
    { key: 'review', name: 'Fast Review & Integration', green: 'Small batches integrated daily with <4h review turnaround.', red: 'Large long-lived branches stall in review queues.' },
    { key: 'quality', name: 'Built-In Quality & Telemetry', green: 'Automated tests & instrumentation built alongside code.', red: 'Testing deferred to end-of-cycle hardening.' },
  ],
  done: [
    { key: 'dod', name: 'Automated DoD Verification', green: 'Automated regression, contract & security gates pass cleanly.', red: 'Manual sign-off bottlenecks or skipped checks.' },
    { key: 'ops', name: 'Operational & SLO Readiness', green: 'Dashboards, alerts & rollback plans verified prior to release.', red: 'Missing observability or untested rollback path.' },
    { key: 'docs', name: 'Release & Support Readiness', green: 'Stakeholders & support documentation updated ahead of launch.', red: 'Surprise launches without release communication.' },
  ],
  released: [
    { key: 'canary', name: 'Safe Progressive Rollout', green: 'Feature-flagged progressive rollout with zero P1 regressions.', red: 'Big-bang releases causing customer-facing incidents.' },
    { key: 'outcome', name: 'Measured Outcome Verification', green: 'Post-release outcome measured against Primary Goal within 14d.', red: 'Ship-and-forget with no outcome tracking.' },
    { key: 'learn', name: 'Lessons Fed Back to Ways of Working', green: 'Retrospective lessons trigger concrete procedure improvements.', red: 'Repeat bottlenecks recur across releases.' },
  ],
};

export const STANDARD_CHECKS: StandardCheck[] = (['portfolio', 'lab', 'domain', 'squad'] as OrgLevel[]).flatMap(
  (level) =>
    STAGES.flatMap((st) =>
      CHECK_TEMPLATES[st.id].map((tpl) => ({
        id: `chk_${level}_${st.id}_${tpl.key}`,
        level,
        stageId: st.id,
        name: tpl.name,
        green: tpl.green,
        red: tpl.red,
      }))
    )
);

export const DEFAULT_STAGE_GOALS: Record<OrgLevel, Record<StageId, string>> = {
  portfolio: {
    intake: 'Filter enterprise demand against strategic themes and investment guardrails.',
    backlog: 'Sequence Portfolio Epics by cost-of-delay and funding capacity.',
    ideate: 'Validate Lean Business Cases with measurable Portfolio Goal hypotheses.',
    ready: 'Confirm funding, compliance, and Journey Lab sponsorship prior to execution.',
    in_progress: 'Monitor cross-lab flow, remove systemic escalations, and guard WIP.',
    done: 'Verify enterprise readiness, regulatory sign-offs, and launch alignment.',
    released: 'Validate Portfolio Goal impact and feed learnings into quarterly funding.',
  },
  lab: {
    intake: 'Triage customer journey opportunities tied directly to Lab Goals.',
    backlog: 'Maintain an outcome-ordered queue of Business Epics across Domains.',
    ideate: 'Co-design journey solutions validated with real customer evidence within TTE.',
    ready: 'Break Business Epics into ready Capabilities with aligned cross-domain contracts.',
    in_progress: 'Drive predictable cross-domain flow and clear blockers rapidly.',
    done: 'Confirm end-to-end journey quality, analytics, and operational readiness.',
    released: 'Measure customer journey lift against Business Epic Primary Goals.',
  },
  domain: {
    intake: 'Assess technical & capability demand against Domain architecture & SLOs.',
    backlog: 'Prioritize Capabilities and enablers balancing feature delivery with resilience.',
    ideate: 'De-risk API contracts, data models, and cross-squad dependencies early.',
    ready: 'Lock contracts, SLO targets, and sliced Features for consuming Squads.',
    in_progress: 'Keep multi-squad integration continuous with minimal handoff delay.',
    done: 'Pass automated integration, performance, and security gates.',
    released: 'Confirm capability adoption, SLO compliance, and low operational toil.',
  },
  squad: {
    intake: 'Triage incoming opportunities weekly against active Squad Goals.',
    backlog: 'Keep top backlog small, outcome-ordered, and free of stale work.',
    ideate: 'Run Product Trio discovery & user prototyping to validate before building.',
    ready: 'Slice thin vertical increments with Three Amigos acceptance criteria.',
    in_progress: 'Deliver small batches continuously under strict WIP limits.',
    done: 'Verify automated Definition of Done with zero manual regression bottlenecks.',
    released: 'Ship safely via canary flags and verify measured customer outcomes within 14d.',
  },
};

const DEFAULT_PROC_CONFIG: Record<
  OrgLevel,
  Record<StageId, { name: string; sopId: string; acc: string; r: string[]; c: string[]; i: string[] }>
> = {
  portfolio: {
    intake: { name: 'Strategic Theme & Demand Gate', sopId: 'sop_pf_guardrail', acc: 'pf_exec', r: ['pf_pmo'], c: ['pf_fin', 'pf_arch'], i: [] },
    backlog: { name: 'WSJF Portfolio Epic Sequencing', sopId: 'sop_pf_guardrail', acc: 'pf_exec', r: ['pf_pmo', 'pf_fin'], c: ['pf_arch'], i: [] },
    ideate: { name: 'Lean Business Case Elaboration', sopId: 'sop_pf_guardrail', acc: 'pf_exec', r: ['pf_fin', 'pf_arch'], c: ['pf_pmo'], i: [] },
    ready: { name: 'Investment Guardrail & Funding Lock', sopId: 'sop_pf_guardrail', acc: 'pf_fin', r: ['pf_exec', 'pf_pmo'], c: ['pf_arch'], i: [] },
    in_progress: { name: 'Portfolio Flow & Escalation Sync', sopId: 'sop_pf_guardrail', acc: 'pf_pmo', r: ['pf_exec'], c: ['pf_arch', 'pf_fin'], i: [] },
    done: { name: 'Enterprise Readiness & Compliance Gate', sopId: 'sop_pf_guardrail', acc: 'pf_pmo', r: ['pf_arch'], c: ['pf_exec', 'pf_fin'], i: [] },
    released: { name: 'Quarterly Portfolio Outcome Review', sopId: 'sop_pf_guardrail', acc: 'pf_exec', r: ['pf_pmo', 'pf_fin'], c: ['pf_arch'], i: [] },
  },
  lab: {
    intake: { name: 'Journey Opportunity Triage', sopId: 'sop_lab_epic', acc: 'lab_pm', r: ['lab_lead'], c: ['lab_des', 'lab_arch', 'lab_rte'], i: [] },
    backlog: { name: 'Business Epic Outcome Ranking', sopId: 'sop_lab_epic', acc: 'lab_pm', r: ['lab_rte'], c: ['lab_lead', 'lab_des', 'lab_arch'], i: [] },
    ideate: { name: 'Journey Discovery & Prototyping', sopId: 'sop_lab_epic', acc: 'lab_pm', r: ['lab_des', 'lab_arch'], c: ['lab_lead', 'lab_rte'], i: [] },
    ready: { name: 'Cross-Domain Readiness & Slicing', sopId: 'sop_lab_epic', acc: 'lab_rte', r: ['lab_pm', 'lab_arch'], c: ['lab_lead', 'lab_des'], i: [] },
    in_progress: { name: 'Lab Sync & Dependency Flow', sopId: 'sop_lab_epic', acc: 'lab_rte', r: ['lab_lead', 'lab_arch'], c: ['lab_pm', 'lab_des'], i: [] },
    done: { name: 'End-to-End Journey Verification', sopId: 'sop_lab_epic', acc: 'lab_lead', r: ['lab_pm', 'lab_des'], c: ['lab_rte', 'lab_arch'], i: [] },
    released: { name: 'Journey Outcome & Telemetry Review', sopId: 'sop_lab_epic', acc: 'lab_lead', r: ['lab_pm'], c: ['lab_des', 'lab_rte', 'lab_arch'], i: [] },
  },
  domain: {
    intake: { name: 'Capability Demand & Enabler Triage', sopId: 'sop_dom_arch', acc: 'dom_lead', r: ['dom_gpm', 'dom_arch'], c: ['dom_qa'], i: ['dom_rel'] },
    backlog: { name: 'Domain Capability Sequencing', sopId: 'sop_dom_arch', acc: 'dom_gpm', r: ['dom_lead', 'dom_arch'], c: ['dom_rel'], i: ['dom_qa'] },
    ideate: { name: 'Contract & Architecture De-Risking', sopId: 'sop_dom_arch', acc: 'dom_arch', r: ['dom_gpm'], c: ['dom_lead', 'dom_qa'], i: ['dom_rel'] },
    ready: { name: 'Feature Slicing & Contract Lock', sopId: 'sop_dom_arch', acc: 'dom_arch', r: ['dom_gpm', 'dom_qa'], c: ['dom_lead', 'dom_rel'], i: [] },
    in_progress: { name: 'Cross-Squad Integration & Flow', sopId: 'sop_dom_arch', acc: 'dom_lead', r: ['dom_arch', 'dom_rel'], c: ['dom_qa'], i: ['dom_gpm'] },
    done: { name: 'Domain SLO & Integration Gate', sopId: 'sop_dom_arch', acc: 'dom_qa', r: ['dom_arch', 'dom_rel'], c: ['dom_lead'], i: ['dom_gpm'] },
    released: { name: 'Capability Adoption & SLO Review', sopId: 'sop_dom_arch', acc: 'dom_lead', r: ['dom_gpm', 'dom_rel'], c: ['dom_arch'], i: ['dom_qa'] },
  },
  squad: {
    intake: { name: 'Weekly Opportunity Triage', sopId: 'sop_intake_pm', acc: 'sq_pm', r: ['sq_coach'], c: ['sq_design', 'sq_tl', 'sq_qa'], i: ['sq_eng'] },
    backlog: { name: 'Outcome-Ordered Squad Queue', sopId: 'sop_intake_pm', acc: 'sq_pm', r: ['sq_tl'], c: ['sq_design', 'sq_coach'], i: ['sq_eng', 'sq_qa'] },
    ideate: { name: 'Trio Discovery & Prototyping', sopId: 'sop_ideate_cust', acc: 'sq_pm', r: ['sq_design', 'sq_tl'], c: ['sq_eng', 'sq_qa', 'sq_coach'], i: [] },
    ready: { name: 'Three Amigos Vertical Slicing', sopId: 'sop_ready_amigos', acc: 'sq_tl', r: ['sq_pm', 'sq_eng', 'sq_qa'], c: ['sq_design', 'sq_coach'], i: [] },
    in_progress: { name: 'Strict WIP & Small-Batch Trunk', sopId: 'sop_ip_wip', acc: 'sq_tl', r: ['sq_eng', 'sq_qa'], c: ['sq_pm', 'sq_design', 'sq_coach'], i: [] },
    done: { name: 'Automated DoD Verification', sopId: 'sop_done_dod', acc: 'sq_qa', r: ['sq_tl', 'sq_eng'], c: ['sq_pm', 'sq_design'], i: ['sq_coach'] },
    released: { name: 'Canary Rollout & 14-Day Review', sopId: 'sop_rel_canary', acc: 'sq_pm', r: ['sq_tl', 'sq_eng', 'sq_coach'], c: ['sq_design', 'sq_qa'], i: [] },
  },
};

const DEFAULT_STAGE_EVENTS: Record<OrgLevel, Record<StageId, AgileEventDefinition>> = {
  portfolio: {
    intake: { name: 'Portfolio Demand & Investment Triage', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'kpis', label: 'Quarterly Goals & Alignment' } },
    backlog: { name: 'Lean Portfolio WSJF Sequencing', cadence: 'Monthly', link: { type: 'internal', viewId: 'portfolio', label: 'Delivery Rollup' } },
    ideate: { name: 'Lean Business Case Review', cadence: 'Per Epic', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    ready: { name: 'Quarterly Big Room Funding Sync', cadence: 'Quarterly', link: { type: 'internal', viewId: 'qbr', label: 'Quarterly Business Review' } },
    in_progress: { name: 'Portfolio Flow & Escalation Sync', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'portfolio', label: 'Delivery Rollup' } },
    done: { name: 'Enterprise Readiness & Compliance Gate', cadence: 'Per Release', link: { type: 'internal', viewId: 'run_review', label: 'Delivery Healthcheck' } },
    released: { name: 'Quarterly Business Review (QBR)', cadence: 'Quarterly', link: { type: 'internal', viewId: 'qbr', label: 'Quarterly Business Review' } },
  },
  lab: {
    intake: { name: 'Journey Opportunity Triage', cadence: 'Weekly', link: { type: 'internal', viewId: 'kpis', label: 'Quarterly Goals & Alignment' } },
    backlog: { name: 'Business Epic Sequencing Sync', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'portfolio', label: 'Delivery Rollup' } },
    ideate: { name: 'Journey Discovery Showcase', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    ready: { name: 'Cross-Domain Readiness & Slicing Sync', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'run_review', label: 'Delivery Healthcheck' } },
    in_progress: { name: 'Lab Sync / Scrum of Scrums', cadence: 'Twice Weekly', link: { type: 'internal', viewId: 'portfolio', label: 'Delivery Rollup' } },
    done: { name: 'End-to-End Journey Demo', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    released: { name: '14-Day Journey Outcome Review', cadence: 'Per Release', link: { type: 'internal', viewId: 'results_healthcheck', label: 'Goals Healthcheck' } },
  },
  domain: {
    intake: { name: 'Domain Capability Triage', cadence: 'Weekly', link: { type: 'internal', viewId: 'kpis', label: 'Quarterly Goals & Alignment' } },
    backlog: { name: 'Domain Backlog Refinement', cadence: 'Weekly', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    ideate: { name: 'Architecture & Contract Design Review', cadence: 'Weekly', link: { type: 'internal', viewId: 'compare', label: 'Community of Practice' } },
    ready: { name: 'Cross-Squad Contract Lock', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'run_review', label: 'Delivery Healthcheck' } },
    in_progress: { name: 'Domain Integration Sync', cadence: 'Twice Weekly', link: { type: 'internal', viewId: 'portfolio', label: 'Delivery Rollup' } },
    done: { name: 'Domain SLO & Release Readiness Review', cadence: 'Per Release', link: { type: 'internal', viewId: 'run_review', label: 'Delivery Healthcheck' } },
    released: { name: 'Capability Adoption & SLO Review', cadence: 'Monthly', link: { type: 'internal', viewId: 'results_healthcheck', label: 'Goals Healthcheck' } },
  },
  squad: {
    intake: { name: 'Weekly Opportunity Triage', cadence: 'Weekly', link: { type: 'internal', viewId: 'kpis', label: 'Quarterly Goals & Alignment' } },
    backlog: { name: 'Backlog Refinement', cadence: 'Weekly', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    ideate: { name: 'Product Trio Discovery Sync', cadence: 'Weekly', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    ready: { name: 'Three Amigos Refinement', cadence: 'Twice Weekly', link: { type: 'internal', viewId: 'run_review', label: 'Delivery Healthcheck' } },
    in_progress: { name: 'Daily Stand-Up & Flow Walk', cadence: 'Daily', link: { type: 'internal', viewId: 'portfolio', label: 'Delivery Rollup' } },
    done: { name: 'Sprint Review / Demo', cadence: 'Bi-Weekly', link: { type: 'internal', viewId: 'workitems', label: 'Delivery Reviews' } },
    released: { name: '14-Day Post-Release Outcome Review', cadence: 'Per Release', link: { type: 'internal', viewId: 'results_healthcheck', label: 'Goals Healthcheck' } },
  },
};

export function makeDefaultProcedure(level: OrgLevel, stageId: StageId): StageProcedure {
  const roles = BLUEPRINT_ROLES[level];
  const cfg = DEFAULT_PROC_CONFIG[level][stageId];
  const defaultEvent = DEFAULT_STAGE_EVENTS[level][stageId];
  const raci: Record<string, RaciValue> = {};
  const notes: Record<string, string> = {};
  roles.forEach((r) => {
    if (r.id === cfg.acc) {
      raci[r.id] = 'A';
      notes[r.id] = 'Single accountable owner';
    } else if (cfg.r.includes(r.id)) {
      raci[r.id] = 'R';
      notes[r.id] = 'Executes key steps';
    } else if (cfg.c.includes(r.id)) {
      raci[r.id] = 'C';
      notes[r.id] = 'Provides input/review';
    } else if (cfg.i.includes(r.id)) {
      raci[r.id] = 'I';
      notes[r.id] = 'Kept informed';
    } else {
      raci[r.id] = '';
      notes[r.id] = '';
    }
  });
  return {
    name: cfg.name,
    sopId: cfg.sopId,
    docUrl: SOPS[cfg.sopId].docUrl,
    agileEvent: {
      ...defaultEvent,
      docUrl: defaultEvent.docUrl || `https://docs.pdlc-compass.org/events/${level}-${stageId}`,
      link: defaultEvent.link ? { ...defaultEvent.link } : null,
    },
    isCustom: false,
    raci,
    notes,
  };
}
