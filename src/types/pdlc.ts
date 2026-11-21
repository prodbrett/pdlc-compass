export const PDLC_STAGE_IDS = [
  'intake',
  'backlog',
  'ideate',
  'ready',
  'in_progress',
  'done',
  'released',
] as const;

export type StageId = (typeof PDLC_STAGE_IDS)[number];
export type RagScore = 'blue' | 'green' | 'amber' | 'red';
export type GoalRagScore = 'blue' | 'green' | 'amber' | 'red';
export type OrgLevel = 'portfolio' | 'lab' | 'domain' | 'squad';
export type RaciValue = 'A' | 'R' | 'C' | 'I' | '';
export type DeviationStatus = 'pending_pmo' | 'escalated_coo' | 'approved_coo' | 'rejected';
export type OutcomeRating = 'exceeded' | 'met' | 'on_track' | 'partial' | 'missed';
export type WorkMixCategory = string;
export type ThemePreference = 'system' | 'light' | 'dark';

export interface WorkMixCategoryDef {
  id: string;
  label: string;
  icon: string;
  badgeClass?: string;
}

export type ViewId =
  | 'qbr'
  | 'portfolio'
  | 'trends'
  | 'compare'
  | 'grid'
  | 'audit'
  | 'onboarding'
  | 'workitems'
  | 'healthcheck'
  | 'run_review'
  | 'results_healthcheck'
  | 'org'
  | 'som'
  | 'kpis'
  | 'config_wow'
  | 'config_deliverables';

export interface StageDefinition {
  id: StageId;
  code: string;
  label: string;
}

export interface LevelInfo {
  label: string;
  plural: string;
  jiraType: 'Portfolio Epic' | 'Business Epic' | 'Capability' | 'Feature';
  focus: string;
  okrRole: string;
  governance: string;
  cssClass: string;
}

export interface BlueprintRole {
  id: string;
  name: string;
  short: string;
  isPmo?: boolean;
}

export interface SopDocument {
  id: string;
  title: string;
  docUrl: string;
  steps: string[];
  checklist: string[];
}

export interface StandardCheck {
  id: string;
  level: OrgLevel;
  stageId: StageId;
  name: string;
  green: string;
  red: string;
}

export interface AgileEventLink {
  type: 'internal' | 'external';
  viewId?: ViewId;
  url?: string;
  label?: string;
}

export interface AgileEventDefinition {
  name: string;
  cadence?: string;
  purpose?: string;
  docUrl?: string;
  link?: AgileEventLink | null;
}

export interface StageProcedure {
  name: string;
  sopId: string;
  docUrl?: string;
  agileEvent?: AgileEventDefinition;
  isCustom: boolean;
  raci: Record<string, RaciValue>;
  notes: Record<string, string>;
}

export interface NonBlueprintRole {
  id: string;
  roleName: string;
  holder: string;
  justification: string;
  status: DeviationStatus;
  pmoNote: string;
  cooDecisionDate: string | null;
}

export interface BaseOrgUnit {
  id: string;
  name: string;
  activeVersionName?: string;
  blueprintAssignments: Record<string, string>;
  nonBlueprintRoles: NonBlueprintRole[];
  stageProcedures?: Partial<Record<StageId, StageProcedure>>;
  retrospectiveEvent?: AgileEventDefinition;
  isDefault?: boolean;
}

export interface Portfolio extends BaseOrgUnit {
  sponsor?: string;
}

export interface JourneyLab extends BaseOrgUnit {
  portfolioId: string;
}

export interface Domain extends BaseOrgUnit {
  labId: string;
}

export interface Squad extends BaseOrgUnit {
  domainId: string;
  size: number;
}

export interface QuarterlyKpiItem {
  id: string;
  code: string;
  name: string;
  unit: string;
  direction: 'lower' | 'higher';
  goal: number;
  minExpected: number;
  builtIn?: boolean;
  parentKpiRef?: string | null;
  workMixId?: string | null;
  docUrl?: string | null;
  actual?: number | null;
  resultNote?: string;
}

export interface QuarterlyKpiRecord {
  id: string;
  ownerType: OrgLevel;
  ownerId: string;
  quarter: string;
  items: QuarterlyKpiItem[];
}

export interface HealthcheckRecord {
  id: string;
  level: OrgLevel;
  unitId: string;
  label: string;
  recordedAt: string;
  facilitator?: string;
  tteDays: number;
  ttmDays: number;
  ratings: Record<string, RagScore>;
  checkNotes?: Record<string, string>;
}

export interface CustomCheck {
  id: string;
  level: OrgLevel;
  unitId: string;
  stageId: StageId;
  name: string;
  green: string;
  red: string;
  latestRag: RagScore;
}

export interface ApproachVersion {
  id: string;
  level: OrgLevel;
  unitId: string;
  name: string;
  effectiveDate: string;
  author: string;
  area: string;
  summary: string;
}

export interface WorkItemCheckHistoryEntry {
  date: string;
  label: string;
  facilitator: string;
  blue?: number;
  green: number;
  amber: number;
  red: number;
  total: number;
  bluePct?: number;
  greenPct: number;
  amberPct: number;
  redPct: number;
  outcomeRating: OutcomeRating;
  outcome: string;
  lessons: string;
}

export interface WorkItem {
  id: string;
  level: OrgLevel;
  unitId: string;
  parentWorkItemId: string | null;
  key: string;
  title: string;
  workMix?: WorkMixCategory | null;
  versionName: string;
  currentStage: StageId;
  status: 'Completed' | 'In Flight';
  outcomeRating: OutcomeRating;
  targetStart: string;
  targetEnd: string;
  dueDate: string;
  resolutionDate: string;
  primaryKpiId: string | null;
  secondaryKpiIds: string[];
  durations: Record<StageId, number>;
  checkRatings: Record<string, RagScore>;
  stageRag: Record<StageId, RagScore | null>;
  outcome: string;
  lessons: string;
  recommendedApproachChange: string;
  checksHistory: WorkItemCheckHistoryEntry[];
}

export interface ImprovementAction {
  id: string;
  level: OrgLevel;
  unitId: string;
  stageId: StageId;
  text: string;
  owner: string;
  targetDate: string;
  status: 'open' | 'done';
  sourceWorkItemKey?: string;
  verifiedImpact?: string;
}

export interface ResultsSnapshot {
  id: string;
  quarter: string;
  savedAt: string;
  blue?: number;
  green: number;
  amber: number;
  red: number;
  measured: number;
  total: number;
}

export interface TeamScope {
  portfolioId: string;
  labId: string;
  domainId: string;
  squadId: string;
}

export interface DeliveryScope {
  portfolioId: string;
  portfolioEpicId: string;
  businessEpicId: string;
  capabilityId: string;
  featureId: string;
  teamFilter?: { level: OrgLevel; unitId: string } | null;
}

export interface SingleTeamSelection {
  level: OrgLevel | '';
  unitId: string;
}

export interface RagDistribution {
  blue: number;
  green: number;
  amber: number;
  red: number;
  total: number;
  bluePct: number;
  greenPct: number;
  amberPct: number;
  redPct: number;
}

export interface AppState {
  view: ViewId;
  currentUserId: string;
  activeQuarter: string;
  resultsQuarter: string;
  qbrQuarter: string;
  resultsLevelFilter: 'all' | OrgLevel;
  resultsCollapsedCards: Record<string, boolean>;
  resultsSnapshots: ResultsSnapshot[];
  kpiLevelFilter: 'all' | OrgLevel;
  kpiViewMode: 'table' | 'tree';
  kpiOnlyOrphans: boolean;
  trendsRagLevel: 'auto' | OrgLevel;
  trendsStageFilter: 'all' | StageId;
  chartToggles: {
    ttm: boolean;
    tte: boolean;
    versions: boolean;
    resolvedItems: boolean;
  };
  deliveryReviewFilter: 'all' | 'in_flight' | 'at_risk' | 'missing_outcome';
  somViewMode: 'roster' | 'blueprint' | 'queue';
  somQueueFilter: 'action_needed' | 'all';
  blueprintRoles: Record<OrgLevel, BlueprintRole[]>;
  onboardingRoleId: string | null;
  onboardingOnlyActiveStages: boolean;
  pendingLessonBanner: { key: string; title: string; recommendation: string } | null;
  sidebarCollapsed: boolean;
  wowHealthcheckTeam: SingleTeamSelection;
  configWowTeam: SingleTeamSelection;
  wowReadTarget: SingleTeamSelection;
  scope: TeamScope;
  deliveryScope: DeliveryScope;
  expandedNodes: Record<string, boolean>;
  expandedReviewNodes: Record<string, boolean>;
  selectedWorkItemId: string | null;
  activeDeliveryCheckItemId: string | null;
  stageGoals: Record<OrgLevel, Record<StageId, string>>;
  defaultStageProcedures: Record<OrgLevel, Partial<Record<StageId, StageProcedure>>>;
  defaultRetrospectiveEvents: Record<OrgLevel, AgileEventDefinition>;
  defaultWowVersionNames: Record<OrgLevel, string>;
  portfolios: Portfolio[];
  journeyLabs: JourneyLab[];
  domains: Domain[];
  squads: Squad[];
  quarterlyKpis: QuarterlyKpiRecord[];
  healthchecks: HealthcheckRecord[];
  customChecks: CustomCheck[];
  approachVersions: ApproachVersion[];
  workItems: WorkItem[];
  improvementActions: ImprovementAction[];
  workMixCategories: WorkMixCategoryDef[];
}
