import { z } from 'zod';
import type { AppState } from '@/types/pdlc';
import { applyUserAutoFilter, getActiveUser } from '@/domain/userSession';

export const STATE_STORAGE_KEY = 'pdlc-compass:state-v1';
export const THEME_STORAGE_KEY = 'pdlc-compass:theme-pref';

const PersistedSchema = z.object({
  v: z.literal(1),
  currentUserId: z.string().optional(),
  portfolios: z.array(z.any()),
  journeyLabs: z.array(z.any()),
  domains: z.array(z.any()),
  squads: z.array(z.any()),
  blueprintRoles: z.record(z.any()).optional(),
  stageGoals: z.record(z.any()),
  defaultStageProcedures: z.record(z.any()),
  defaultRetrospectiveEvents: z.record(z.any()).optional(),
  defaultWowVersionNames: z.record(z.string()),
  quarterlyKpis: z.array(z.any()),
  healthchecks: z.array(z.any()),
  customChecks: z.array(z.any()),
  approachVersions: z.array(z.any()),
  workItems: z.array(z.any()),
  improvementActions: z.array(z.any()),
  resultsSnapshots: z.array(z.any()),
  workMixCategories: z.array(z.any()).optional(),
});

export function persistStateToStorage(state: AppState): void {
  try {
    const payload = {
      v: 1 as const,
      currentUserId: state.currentUserId || 'admin',
      portfolios: state.portfolios,
      journeyLabs: state.journeyLabs,
      domains: state.domains,
      squads: state.squads,
      blueprintRoles: state.blueprintRoles,
      stageGoals: state.stageGoals,
      defaultStageProcedures: state.defaultStageProcedures,
      defaultRetrospectiveEvents: state.defaultRetrospectiveEvents,
      defaultWowVersionNames: state.defaultWowVersionNames,
      quarterlyKpis: state.quarterlyKpis,
      healthchecks: state.healthchecks,
      customChecks: state.customChecks,
      approachVersions: state.approachVersions,
      workItems: state.workItems,
      improvementActions: state.improvementActions,
      resultsSnapshots: state.resultsSnapshots,
      workMixCategories: state.workMixCategories,
    };
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function hydrateStateFromStorage(baseState: AppState): AppState {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (!raw) return baseState;
    const parsed = PersistedSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return baseState;
    const d = parsed.data;
    const hydrated: AppState = {
      ...baseState,
      currentUserId: d.currentUserId || 'admin',
      portfolios: d.portfolios,
      journeyLabs: d.journeyLabs,
      domains: d.domains,
      squads: d.squads,
      blueprintRoles: d.blueprintRoles || baseState.blueprintRoles,
      stageGoals: d.stageGoals,
      defaultStageProcedures: d.defaultStageProcedures,
      defaultRetrospectiveEvents: d.defaultRetrospectiveEvents || baseState.defaultRetrospectiveEvents,
      defaultWowVersionNames: d.defaultWowVersionNames,
      quarterlyKpis: d.quarterlyKpis,
      healthchecks: d.healthchecks,
      customChecks: d.customChecks,
      approachVersions: d.approachVersions,
      workItems: d.workItems,
      improvementActions: d.improvementActions,
      resultsSnapshots: d.resultsSnapshots,
      workMixCategories:
        d.workMixCategories && d.workMixCategories.length > 0
          ? d.workMixCategories
          : baseState.workMixCategories,
    };
    const active = getActiveUser(hydrated);
    return active.kind === 'roster' ? applyUserAutoFilter(hydrated, active) : hydrated;
  } catch {
    return baseState;
  }
}

export function clearPersistedState(): void {
  try {
    localStorage.removeItem(STATE_STORAGE_KEY);
  } catch {
    // ignore
  }
}
