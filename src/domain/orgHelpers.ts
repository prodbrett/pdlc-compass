import type {
  AgileEventDefinition,
  AppState,
  BaseOrgUnit,
  BlueprintRole,
  Domain,
  HealthcheckRecord,
  JourneyLab,
  NonBlueprintRole,
  OrgLevel,
  Portfolio,
  SingleTeamSelection,
  Squad,
  StageId,
  StageProcedure,
} from '@/types/pdlc';
import {
  BLUEPRINT_ROLES,
  DEFAULT_RETROSPECTIVE_EVENTS,
  LEVEL_INFO,
  STANDARD_CHECKS,
  makeDefaultProcedure,
} from '@/data/framework';

export function getUnitsForLevel(state: AppState, level: OrgLevel): BaseOrgUnit[] {
  if (level === 'portfolio') return state.portfolios;
  if (level === 'lab') return state.journeyLabs;
  if (level === 'domain') return state.domains;
  return state.squads;
}

export function getLabsForPortfolio(state: AppState, portfolioId: string): JourneyLab[] {
  if (portfolioId === 'all') return state.journeyLabs;
  return state.journeyLabs.filter((l) => l.portfolioId === portfolioId);
}

export function getDomainsForScope(state: AppState, portfolioId: string, labId: string): Domain[] {
  if (labId !== 'all') return state.domains.filter((d) => d.labId === labId);
  const labIds = new Set(getLabsForPortfolio(state, portfolioId).map((l) => l.id));
  return state.domains.filter((d) => labIds.has(d.labId));
}

export function getSquadsForScope(
  state: AppState,
  portfolioId: string,
  labId: string,
  domainId: string
): Squad[] {
  if (domainId !== 'all') return state.squads.filter((sq) => sq.domainId === domainId);
  const domIds = new Set(getDomainsForScope(state, portfolioId, labId).map((d) => d.id));
  return state.squads.filter((sq) => domIds.has(sq.domainId));
}

export function getLineageFor(
  state: AppState,
  level: OrgLevel,
  unit: BaseOrgUnit
): { portfolio?: Portfolio; lab?: JourneyLab; domain?: Domain; squad?: Squad } {
  if (level === 'portfolio') return { portfolio: unit as Portfolio };
  if (level === 'lab') {
    const lab = unit as JourneyLab;
    const portfolio = state.portfolios.find((p) => p.id === lab.portfolioId);
    return { portfolio, lab };
  }
  if (level === 'domain') {
    const domain = unit as Domain;
    const lab = state.journeyLabs.find((l) => l.id === domain.labId);
    const portfolio = lab ? state.portfolios.find((p) => p.id === lab.portfolioId) : undefined;
    return { portfolio, lab, domain };
  }
  const squad = unit as Squad;
  const domain = state.domains.find((d) => d.id === squad.domainId);
  const lab = domain ? state.journeyLabs.find((l) => l.id === domain.labId) : undefined;
  const portfolio = lab ? state.portfolios.find((p) => p.id === lab.portfolioId) : undefined;
  return { portfolio, lab, domain, squad };
}

export function getParentPortfolioPmo(state: AppState, level: OrgLevel, unit: BaseOrgUnit): string {
  const { portfolio } = getLineageFor(state, level, unit);
  const pmo = portfolio?.blueprintAssignments?.pf_pmo;
  return pmo ? `${pmo} (${portfolio?.name} PMO)` : 'Portfolio Agile PMO Lead';
}

export function resolveFocusedContext(state: AppState): { level: OrgLevel; unit: BaseOrgUnit } {
  const s = state.scope;
  if (s.squadId !== 'all') {
    const sq = state.squads.find((x) => x.id === s.squadId);
    if (sq) return { level: 'squad', unit: sq };
  }
  if (s.domainId !== 'all') {
    const d = state.domains.find((x) => x.id === s.domainId);
    if (d) return { level: 'domain', unit: d };
  }
  if (s.labId !== 'all') {
    const l = state.journeyLabs.find((x) => x.id === s.labId);
    if (l) return { level: 'lab', unit: l };
  }
  if (s.portfolioId !== 'all') {
    const p = state.portfolios.find((x) => x.id === s.portfolioId);
    if (p) return { level: 'portfolio', unit: p };
  }
  return { level: 'portfolio', unit: state.portfolios[0] };
}

export function getScopeDisplayName(state: AppState): string {
  const s = state.scope;
  if (s.squadId !== 'all') return state.squads.find((x) => x.id === s.squadId)?.name || 'Squad';
  if (s.domainId !== 'all') return state.domains.find((x) => x.id === s.domainId)?.name || 'Domain';
  if (s.labId !== 'all') return state.journeyLabs.find((x) => x.id === s.labId)?.name || 'Journey Lab';
  if (s.portfolioId !== 'all') return state.portfolios.find((x) => x.id === s.portfolioId)?.name || 'Portfolio';
  return 'All Portfolios';
}

export function getDefaultWowUnit(state: AppState, level: OrgLevel): BaseOrgUnit {
  return {
    id: '__default__',
    name: `Default Ways of Working (${LEVEL_INFO[level].label})`,
    activeVersionName: state.defaultWowVersionNames[level] || 'Standard Default',
    blueprintAssignments: {},
    nonBlueprintRoles: [],
    stageProcedures: state.defaultStageProcedures[level] || {},
    retrospectiveEvent: state.defaultRetrospectiveEvents?.[level] || DEFAULT_RETROSPECTIVE_EVENTS[level],
    isDefault: true,
  };
}

export function resolveSingleTeamSelection(
  state: AppState,
  selection: SingleTeamSelection,
  allowDefault: boolean
): { level: OrgLevel; unit: BaseOrgUnit; isDefault: boolean } | null {
  if (!selection.level || !selection.unitId) return null;
  if (selection.unitId === '__default__' && allowDefault) {
    return { level: selection.level, unit: getDefaultWowUnit(state, selection.level), isDefault: true };
  }
  const unit = getUnitsForLevel(state, selection.level).find((u) => u.id === selection.unitId);
  return unit ? { level: selection.level, unit, isDefault: false } : null;
}

export function getBlueprintRoles(state: AppState, level: OrgLevel): BlueprintRole[] {
  return state.blueprintRoles?.[level] || BLUEPRINT_ROLES[level];
}

export function getEffectiveRolesForUnit(state: AppState, level: OrgLevel, unit: BaseOrgUnit): BlueprintRole[] {
  const base = [...getBlueprintRoles(state, level)];
  if (!unit.isDefault) {
    (unit.nonBlueprintRoles || [])
      .filter((d) => d.status === 'approved_coo')
      .forEach((d) => {
        base.push({ id: d.id, name: `${d.roleName} (Approved)`, short: d.roleName });
      });
  }
  return base;
}

export function getStageProcedure(
  state: AppState,
  level: OrgLevel,
  unit: BaseOrgUnit,
  stageId: StageId
): StageProcedure {
  const fallback = makeDefaultProcedure(level, stageId);
  if (!unit.isDefault && unit.stageProcedures?.[stageId]) {
    const proc = unit.stageProcedures[stageId]!;
    return proc.agileEvent ? proc : { ...proc, agileEvent: fallback.agileEvent };
  }
  if (state.defaultStageProcedures[level]?.[stageId]) {
    const proc = state.defaultStageProcedures[level][stageId]!;
    return proc.agileEvent ? proc : { ...proc, agileEvent: fallback.agileEvent };
  }
  return fallback;
}

export function getRetrospectiveEvent(
  state: AppState,
  level: OrgLevel,
  unit: BaseOrgUnit
): AgileEventDefinition {
  if (!unit.isDefault && unit.retrospectiveEvent) {
    return unit.retrospectiveEvent;
  }
  if (state.defaultRetrospectiveEvents?.[level]) {
    return state.defaultRetrospectiveEvents[level];
  }
  return DEFAULT_RETROSPECTIVE_EVENTS[level];
}

export function getUnitHealthchecks(
  state: AppState,
  level: OrgLevel,
  unitId: string
): HealthcheckRecord[] {
  return state.healthchecks
    .filter((h) => h.level === level && h.unitId === unitId)
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
}

export function getLatestHealthcheck(
  state: AppState,
  level: OrgLevel,
  unitId: string
): HealthcheckRecord {
  const hcs = getUnitHealthchecks(state, level, unitId);
  if (hcs.length) return hcs[hcs.length - 1];
  const ratings: Record<string, 'amber'> = {};
  STANDARD_CHECKS.filter((c) => c.level === level).forEach((c) => {
    ratings[c.id] = 'amber';
  });
  return {
    id: `hc_fallback_${level}_${unitId}`,
    level,
    unitId,
    label: 'Baseline',
    recordedAt: '2026-11-01',
    facilitator: 'Agile Coach',
    tteDays: 5.0,
    ttmDays: 20.0,
    ratings,
  };
}

export function getScopedAllDeviations(
  state: AppState
): Array<{ level: OrgLevel; unit: BaseOrgUnit; dev: NonBlueprintRole; pmoLabel: string }> {
  const s = state.scope;
  const scopedPfs = s.portfolioId === 'all' ? state.portfolios : state.portfolios.filter((p) => p.id === s.portfolioId);
  const scopedLabs = s.labId !== 'all' ? state.journeyLabs.filter((l) => l.id === s.labId) : getLabsForPortfolio(state, s.portfolioId);
  const scopedDoms = s.domainId !== 'all' ? state.domains.filter((d) => d.id === s.domainId) : getDomainsForScope(state, s.portfolioId, s.labId);
  const scopedSqs = s.squadId !== 'all' ? state.squads.filter((sq) => sq.id === s.squadId) : getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);

  const targets: Array<{ level: OrgLevel; unit: BaseOrgUnit }> = [
    ...scopedPfs.map((u) => ({ level: 'portfolio' as const, unit: u })),
    ...scopedLabs.map((u) => ({ level: 'lab' as const, unit: u })),
    ...scopedDoms.map((u) => ({ level: 'domain' as const, unit: u })),
    ...scopedSqs.map((u) => ({ level: 'squad' as const, unit: u })),
  ];
  const rows: Array<{ level: OrgLevel; unit: BaseOrgUnit; dev: NonBlueprintRole; pmoLabel: string }> = [];
  targets.forEach(({ level, unit }) => {
    (unit.nonBlueprintRoles || []).forEach((dev) => {
      rows.push({ level, unit, dev, pmoLabel: getParentPortfolioPmo(state, level, unit) });
    });
  });
  const rank: Record<string, number> = { pending_pmo: 0, escalated_coo: 1, approved_coo: 2, rejected: 3 };
  return rows.sort((a, b) => (rank[a.dev.status] ?? 9) - (rank[b.dev.status] ?? 9));
}
