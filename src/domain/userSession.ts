import type { AppState, OrgLevel } from '@/types/pdlc';
import { getBlueprintRoles, getLineageFor, getUnitsForLevel } from '@/domain/orgHelpers';

export interface AdminUser {
  kind: 'admin';
  id: 'admin';
  name: 'Administrator';
  roleName: 'System Administrator';
  unitName: 'All Teams · Unrestricted';
}

export interface RosterUser {
  kind: 'roster';
  id: string;
  name: string;
  level: OrgLevel;
  unitId: string;
  unitName: string;
  roleId: string;
  roleName: string;
  isDeviation: boolean;
}

export type ActiveUser = AdminUser | RosterUser;

export const ADMIN_USER: AdminUser = {
  kind: 'admin',
  id: 'admin',
  name: 'Administrator',
  roleName: 'System Administrator',
  unitName: 'All Teams · Unrestricted',
};

const NON_PERSON_ROSTER_RE = /^(vacant|n\/a|na|tbd|unassigned|none|-|—|\d+\s+engineers?)$/i;
const ORG_LEVELS: OrgLevel[] = ['portfolio', 'lab', 'domain', 'squad'];

/**
 * Dynamically derives all selectable named roster users across all 4 org levels
 * (both Blueprint Role assignments and Non-Blueprint Role Deviations).
 * Excludes placeholders ("Vacant", "N/A", "4 Engineers", etc.) and never includes Administrator.
 */
export function getRosterUsers(state: AppState): RosterUser[] {
  const out: RosterUser[] = [];
  ORG_LEVELS.forEach((level) => {
    const bpRoles = getBlueprintRoles(state, level);
    getUnitsForLevel(state, level).forEach((unit) => {
      bpRoles.forEach((r) => {
        const raw = String(unit.blueprintAssignments?.[r.id] || '').trim();
        if (!raw || NON_PERSON_ROSTER_RE.test(raw)) return;
        out.push({
          kind: 'roster',
          id: `roster::${level}::${unit.id}::${r.id}`,
          name: raw,
          level,
          unitId: unit.id,
          unitName: unit.name,
          roleId: r.id,
          roleName: r.name,
          isDeviation: false,
        });
      });
      (unit.nonBlueprintRoles || []).forEach((d) => {
        const raw = String(d.holder || '').trim();
        if (!raw || NON_PERSON_ROSTER_RE.test(raw)) return;
        out.push({
          kind: 'roster',
          id: `roster::${level}::${unit.id}::${d.id}`,
          name: raw,
          level,
          unitId: unit.id,
          unitName: unit.name,
          roleId: d.id,
          roleName: d.roleName,
          isDeviation: true,
        });
      });
    });
  });
  return out;
}

export function getActiveUser(state: AppState): ActiveUser {
  if (!state.currentUserId || state.currentUserId === 'admin') {
    return ADMIN_USER;
  }
  const found = getRosterUsers(state).find((u) => u.id === state.currentUserId);
  return found || ADMIN_USER;
}

export function getUserInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.)\s+/i, '')
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/**
 * Applies automatic team filtering across Team/WoW views, Delivery views, and Single-Team views
 * for a Roster User, or clears all auto-filtering when switching to Administrator.
 */
export function applyUserAutoFilter(state: AppState, user: ActiveUser): AppState {
  if (user.kind === 'admin') {
    return {
      ...state,
      currentUserId: 'admin',
      scope: { portfolioId: 'all', labId: 'all', domainId: 'all', squadId: 'all' },
      deliveryScope: {
        portfolioId: 'all',
        portfolioEpicId: 'all',
        businessEpicId: 'all',
        capabilityId: 'all',
        featureId: 'all',
        teamFilter: null,
      },
      wowReadTarget: { level: '', unitId: '' },
      wowHealthcheckTeam: { level: '', unitId: '' },
      configWowTeam: { level: '', unitId: '' },
      onboardingRoleId: null,
    };
  }

  const unit = getUnitsForLevel(state, user.level).find((u) => u.id === user.unitId);
  if (!unit) {
    return applyUserAutoFilter(state, ADMIN_USER);
  }
  const lin = getLineageFor(state, user.level, unit);
  return {
    ...state,
    currentUserId: user.id,
    scope: {
      portfolioId: lin.portfolio?.id || 'all',
      labId: lin.lab?.id || 'all',
      domainId: lin.domain?.id || 'all',
      squadId: lin.squad?.id || 'all',
    },
    deliveryScope: {
      portfolioId: lin.portfolio?.id || 'all',
      portfolioEpicId: 'all',
      businessEpicId: 'all',
      capabilityId: 'all',
      featureId: 'all',
      teamFilter: { level: user.level, unitId: user.unitId },
    },
    wowReadTarget: { level: user.level, unitId: user.unitId },
    wowHealthcheckTeam: { level: user.level, unitId: user.unitId },
    configWowTeam: { level: user.level, unitId: user.unitId },
    onboardingRoleId: user.isDeviation ? null : user.roleId,
  };
}
