import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  AppState,
  BaseOrgUnit,
  OrgLevel,
  SingleTeamSelection,
  StageId,
  ThemePreference,
  ViewId,
} from '@/types/pdlc';
import type { ConfigCsvSection } from '@/domain/configCsvEngine';
import { STAGES } from '@/data/framework';
import { createInitialState } from '@/data/seedData';
import {
  clearPersistedState,
  hydrateStateFromStorage,
  persistStateToStorage,
  THEME_STORAGE_KEY,
} from '@/domain/storage';
import { getLineageFor, getUnitsForLevel } from '@/domain/orgHelpers';
import { getDeliveryLineage } from '@/domain/workItemEngine';
import {
  ADMIN_USER,
  applyUserAutoFilter,
  getActiveUser,
  getRosterUsers,
  type ActiveUser,
} from '@/domain/userSession';

export type DrawerPayload =
  | null
  | { type: 'sop'; sopId: string; stageCode: string; docUrl?: string }
  | { type: 'version'; versionId: string }
  | { type: 'team_actions'; level: OrgLevel; unitId: string }
  | { type: 'edit_procedure'; level: OrgLevel; unitId: string; isDefault: boolean; stageId: StageId }
  | { type: 'edit_retrospective'; level: OrgLevel; unitId: string; isDefault: boolean }
  | { type: 'add_deviation'; level: OrgLevel; unitId: string }
  | { type: 'add_okr'; ownerType: OrgLevel; ownerId: string; quarter: string }
  | { type: 'edit_okr_doc'; recId: string; idx: number }
  | { type: 'add_custom_check'; level: OrgLevel; unitId: string; stageId: StageId }
  | { type: 'org_edit'; level: OrgLevel; unitId: string | null }
  | { type: 'work_item_edit'; itemId: string | null }
  | { type: 'jira_csv_import' }
  | {
      type: 'config_csv_import';
      section: ConfigCsvSection;
      context?: {
        quarter?: string;
        selectedWowTarget?: { level: OrgLevel; unit: BaseOrgUnit; isDefault: boolean } | null;
      };
    }
  | { type: 'qbr_preview'; html: string };

interface AppContextValue {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  updateState: (updater: (prev: AppState) => AppState) => void;
  navigateTo: (view: ViewId) => void;
  setScope: (level: 'all' | OrgLevel, id?: string, targetView?: ViewId) => void;
  setDeliveryScope: (tier: 'all' | 'portfolio' | 'portfolioEpic' | 'businessEpic' | 'capability' | 'feature', id?: string) => void;
  selectSingleTeam: (mode: 'healthcheck' | 'config_wow' | 'grid' | 'audit' | 'onboarding', level: OrgLevel | '', unitId: string) => void;
  openTeamHealthcheck: (level: OrgLevel, unitId: string) => void;
  openDeliveryReviewForItem: (itemId: string) => void;
  promoteLessonToAction: (itemId: string) => void;
  openLessonInConfigWow: (itemId: string) => void;
  logCopInsightAction: (
    kind: 'adopt' | 'pair',
    learnerLevel: OrgLevel,
    learnerId: string,
    stageId: StageId,
    mentorName: string,
    procName: string
  ) => void;
  toggleImprovementAction: (actionId: string, done: boolean) => void;
  updateImprovementActionImpact: (actionId: string, verifiedImpact: string) => void;
  deleteOrgUnit: (level: OrgLevel, unitId: string) => void;
  deleteWorkItem: (itemId: string) => void;
  resetDemoData: () => void;
  drawer: DrawerPayload;
  openDrawer: (payload: DrawerPayload) => void;
  closeDrawer: () => void;
  quickJumpOpen: boolean;
  setQuickJumpOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeUser: ActiveUser;
  selectActiveUser: (userId: string) => void;
  resetToMyTeam: () => void;
  userSwitcherOpen: boolean;
  setUserSwitcherOpen: React.Dispatch<React.SetStateAction<boolean>>;
  toast: string | null;
  showToast: (msg: string) => void;
  dismissToast: () => void;
  themePref: ThemePreference;
  setThemePref: (pref: ThemePreference) => void;
  isDarkTheme: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

function resolveThemeDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  return typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)').matches
    : false;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => hydrateStateFromStorage(createInitialState()));
  const [drawer, setDrawer] = useState<DrawerPayload>(null);
  const [quickJumpOpen, setQuickJumpOpen] = useState(false);
  const [userSwitcherOpen, setUserSwitcherOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const activeUser = getActiveUser(state);
  const [themePref, setThemePrefState] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    return 'system';
  });

  const isDarkTheme = resolveThemeDark(themePref);

  useEffect(() => {
    if (themePref === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    else if (themePref === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else if (isDarkTheme) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.setAttribute('data-theme', 'light');
  }, [themePref, isDarkTheme]);

  useEffect(() => {
    persistStateToStorage(state);
  }, [state]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const setThemePref = useCallback((pref: ThemePreference) => {
    setThemePrefState(pref);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      // ignore
    }
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => updater(prev));
  }, []);

  const selectActiveUser = useCallback(
    (userId: string) => {
      let toastMsg = '';
      setState((prev) => {
        const nextUser: ActiveUser =
          !userId || userId === 'admin'
            ? ADMIN_USER
            : getRosterUsers(prev).find((u) => u.id === userId) || ADMIN_USER;
        toastMsg =
          nextUser.kind === 'admin'
            ? 'Switched to Administrator (All Teams · Unrestricted).'
            : `Logged in as ${nextUser.name} — auto-filtered to ${nextUser.unitName}.`;
        return applyUserAutoFilter(prev, nextUser);
      });
      setUserSwitcherOpen(false);
      if (toastMsg) showToast(toastMsg);
    },
    [showToast]
  );

  const resetToMyTeam = useCallback(() => {
    let teamName = '';
    setState((prev) => {
      const cur = getActiveUser(prev);
      if (cur.kind !== 'roster') return prev;
      teamName = cur.unitName;
      return applyUserAutoFilter(prev, cur);
    });
    if (teamName) showToast(`Reset scope to ${teamName}.`);
  }, [showToast]);

  const navigateTo = useCallback((view: ViewId) => {
    if (!view) return;
    setState((prev) => {
      const curUser = getActiveUser(prev);
      if (curUser.kind === 'roster') {
        const autoFiltered = applyUserAutoFilter(prev, curUser);
        return {
          ...autoFiltered,
          view,
          activeDeliveryCheckItemId: null,
        };
      }
      const next: AppState = {
        ...prev,
        view,
        activeDeliveryCheckItemId: null,
      };
      if (view === 'healthcheck') {
        next.wowHealthcheckTeam = { level: '', unitId: '' };
      } else if (view === 'config_wow') {
        next.configWowTeam = { level: '', unitId: '' };
      }
      return next;
    });
  }, []);

  const selectSingleTeam = useCallback(
    (mode: 'healthcheck' | 'config_wow' | 'grid' | 'audit' | 'onboarding', level: OrgLevel | '', unitId: string) => {
      const sel: SingleTeamSelection = { level, unitId };
      setState((prev) => {
        if (mode === 'healthcheck') return { ...prev, wowHealthcheckTeam: sel };
        if (mode === 'config_wow') return { ...prev, configWowTeam: sel };
        return { ...prev, wowReadTarget: sel, onboardingRoleId: null };
      });
    },
    []
  );

  const openTeamHealthcheck = useCallback((level: OrgLevel, unitId: string) => {
    setState((prev) => ({
      ...prev,
      view: 'healthcheck',
      activeDeliveryCheckItemId: null,
      wowHealthcheckTeam: { level, unitId },
    }));
  }, []);

  const setScope = useCallback((level: 'all' | OrgLevel, id?: string, targetView?: ViewId) => {
    setState((prev) => {
      let nextScope = { ...prev.scope };
      if (level === 'all' || id === 'all') {
        if (level === 'all' || level === 'portfolio') {
          nextScope = { portfolioId: 'all', labId: 'all', domainId: 'all', squadId: 'all' };
        } else if (level === 'lab') {
          nextScope = { ...nextScope, labId: 'all', domainId: 'all', squadId: 'all' };
        } else if (level === 'domain') {
          nextScope = { ...nextScope, domainId: 'all', squadId: 'all' };
        } else {
          nextScope = { ...nextScope, squadId: 'all' };
        }
      } else if (id) {
        const u = getUnitsForLevel(prev, level).find((x) => x.id === id);
        if (u) {
          const lin = getLineageFor(prev, level, u);
          nextScope = {
            portfolioId: lin.portfolio?.id || 'all',
            labId: lin.lab?.id || 'all',
            domainId: lin.domain?.id || 'all',
            squadId: lin.squad?.id || 'all',
          };
        }
      }
      return {
        ...prev,
        scope: nextScope,
        view: targetView || prev.view,
      };
    });
  }, []);

  const setDeliveryScope = useCallback(
    (tier: 'all' | 'portfolio' | 'portfolioEpic' | 'businessEpic' | 'capability' | 'feature', id = 'all') => {
      setState((prev) => {
        if (tier === 'all') {
          return {
            ...prev,
            deliveryScope: { portfolioId: 'all', portfolioEpicId: 'all', businessEpicId: 'all', capabilityId: 'all', featureId: 'all', teamFilter: null },
          };
        }
        if (tier === 'portfolio') {
          return {
            ...prev,
            deliveryScope: { portfolioId: id, portfolioEpicId: 'all', businessEpicId: 'all', capabilityId: 'all', featureId: 'all', teamFilter: null },
          };
        }
        if (id === 'all') {
          const ds = { ...prev.deliveryScope, teamFilter: null };
          if (tier === 'portfolioEpic') {
            ds.portfolioEpicId = 'all'; ds.businessEpicId = 'all'; ds.capabilityId = 'all'; ds.featureId = 'all';
          } else if (tier === 'businessEpic') {
            ds.businessEpicId = 'all'; ds.capabilityId = 'all'; ds.featureId = 'all';
          } else if (tier === 'capability') {
            ds.capabilityId = 'all'; ds.featureId = 'all';
          } else {
            ds.featureId = 'all';
          }
          return { ...prev, deliveryScope: ds };
        }
        const item = prev.workItems.find((w) => w.id === id);
        if (!item) return prev;
        const lin = getDeliveryLineage(prev, item);
        return {
          ...prev,
          deliveryScope: { ...lin, teamFilter: null },
          selectedWorkItemId: id,
        };
      });
    },
    []
  );

  const openDeliveryReviewForItem = useCallback((itemId: string) => {
    setState((prev) => {
      const item = prev.workItems.find((w) => w.id === itemId);
      if (!item) return prev;
      const lin = getDeliveryLineage(prev, item);
      const nextExpanded = { ...prev.expandedReviewNodes };
      if (lin.portfolioId) nextExpanded[`pfnode_${lin.portfolioId}`] = true;
      if (lin.portfolioEpicId !== 'all') nextExpanded[lin.portfolioEpicId] = true;
      if (lin.businessEpicId !== 'all') nextExpanded[lin.businessEpicId] = true;
      if (lin.capabilityId !== 'all') nextExpanded[lin.capabilityId] = true;
      return {
        ...prev,
        view: 'workitems',
        activeDeliveryCheckItemId: null,
        selectedWorkItemId: itemId,
        expandedReviewNodes: nextExpanded,
        deliveryScope: {
          portfolioId: lin.portfolioId || 'all',
          portfolioEpicId: 'all',
          businessEpicId: 'all',
          capabilityId: 'all',
          featureId: 'all',
        },
      };
    });
  }, []);

  const promoteLessonToAction = useCallback(
    (itemId: string) => {
      setState((prev) => {
        const item = prev.workItems.find((w) => w.id === itemId);
        if (!item || !item.recommendedApproachChange) return prev;
        const dup = prev.improvementActions.find(
          (a) => a.sourceWorkItemKey === item.key && a.text === item.recommendedApproachChange
        );
        if (dup) {
          showToast(`Already logged as an Improvement Action for ${item.key}.`);
          return prev;
        }
        const unit = getUnitsForLevel(prev, item.level).find((u) => u.id === item.unitId);
        showToast(`Promoted ${item.key} lesson to an active Improvement Action on ${unit?.name || 'owning team'}!`);
        return {
          ...prev,
          improvementActions: [
            {
              id: `act_${Date.now()}`,
              level: item.level,
              unitId: item.unitId,
              stageId: item.currentStage === 'released' ? 'ready' : item.currentStage,
              text: item.recommendedApproachChange,
              owner: unit?.name ? `${unit.name} Lead` : 'Team Lead',
              targetDate: '2026-12-18',
              status: 'open',
              sourceWorkItemKey: item.key,
            },
            ...prev.improvementActions,
          ],
        };
      });
    },
    [showToast]
  );

  const openLessonInConfigWow = useCallback((itemId: string) => {
    setState((prev) => {
      const item = prev.workItems.find((w) => w.id === itemId);
      if (!item) return prev;
      return {
        ...prev,
        view: 'config_wow',
        configWowTeam: { level: item.level, unitId: item.unitId },
        pendingLessonBanner: {
          key: item.key,
          title: item.title,
          recommendation: item.recommendedApproachChange || item.lessons || '',
        },
      };
    });
  }, []);

  const logCopInsightAction = useCallback(
    (
      kind: 'adopt' | 'pair',
      learnerLevel: OrgLevel,
      learnerId: string,
      stageId: StageId,
      mentorName: string,
      procName: string
    ) => {
      setState((prev) => {
        const stCode = STAGES.find((s) => s.id === stageId)?.code || stageId.toUpperCase();
        const learner = getUnitsForLevel(prev, learnerLevel).find((u) => u.id === learnerId);
        const text =
          kind === 'adopt'
            ? `Evaluate & adopt ${mentorName}'s "${procName}" procedure for ${stCode}`
            : `Pair with ${mentorName} to strengthen "${procName}" practices in ${stCode}`;
        const dup = prev.improvementActions.find(
          (a) => a.level === learnerLevel && a.unitId === learnerId && a.stageId === stageId && a.text === text
        );
        if (dup) {
          showToast(`Already logged as an Improvement Action for ${learner?.name || learnerId}.`);
          return prev;
        }
        showToast(`Logged ${kind === 'adopt' ? 'adoption' : 'peer-coaching'} action for ${learner?.name || learnerId} (${stCode})!`);
        return {
          ...prev,
          improvementActions: [
            {
              id: `act_${Date.now()}`,
              level: learnerLevel,
              unitId: learnerId,
              stageId,
              text,
              owner: learner?.name ? `${learner.name} Lead` : 'Team Lead',
              targetDate: '2026-12-18',
              status: 'open',
            },
            ...prev.improvementActions,
          ],
        };
      });
    },
    [showToast]
  );

  const toggleImprovementAction = useCallback((actionId: string, done: boolean) => {
    setState((prev) => ({
      ...prev,
      improvementActions: prev.improvementActions.map((a) =>
        a.id === actionId
          ? {
              ...a,
              status: done ? 'done' : 'open',
              verifiedImpact:
                done && !a.verifiedImpact ? 'Verified during periodic healthcheck.' : a.verifiedImpact,
            }
          : a
      ),
    }));
  }, []);

  const updateImprovementActionImpact = useCallback((actionId: string, verifiedImpact: string) => {
    setState((prev) => ({
      ...prev,
      improvementActions: prev.improvementActions.map((a) =>
        a.id === actionId ? { ...a, verifiedImpact } : a
      ),
    }));
  }, []);

  const deleteOrgUnit = useCallback(
    (level: OrgLevel, unitId: string) => {
      let deletedName = '';
      let blocked = false;
      setState((prev) => {
        if (level === 'portfolio' && prev.portfolios.length <= 1) {
          blocked = true;
          return prev;
        }
        const target = getUnitsForLevel(prev, level).find((u) => u.id === unitId);
        if (!target) return prev;
        deletedName = target.name;

        const delPfIds = new Set<string>(level === 'portfolio' ? [unitId] : []);
        const delLabIds = new Set<string>(
          level === 'lab'
            ? [unitId]
            : prev.journeyLabs.filter((l) => delPfIds.has(l.portfolioId)).map((l) => l.id)
        );
        const delDomIds = new Set<string>(
          level === 'domain'
            ? [unitId]
            : prev.domains.filter((d) => delLabIds.has(d.labId)).map((d) => d.id)
        );
        const delSqIds = new Set<string>(
          level === 'squad'
            ? [unitId]
            : prev.squads.filter((sq) => delDomIds.has(sq.domainId)).map((sq) => sq.id)
        );

        const isDeletedUnit = (lv: OrgLevel, id: string) =>
          (lv === 'portfolio' && delPfIds.has(id)) ||
          (lv === 'lab' && delLabIds.has(id)) ||
          (lv === 'domain' && delDomIds.has(id)) ||
          (lv === 'squad' && delSqIds.has(id));

        const nextWorkItems = prev.workItems.filter((w) => !isDeletedUnit(w.level, w.unitId));
        const survivingWiIds = new Set(nextWorkItems.map((w) => w.id));
        const cleanedWorkItems = nextWorkItems.map((w) =>
          w.parentWorkItemId && !survivingWiIds.has(w.parentWorkItemId)
            ? { ...w, parentWorkItemId: null }
            : w
        );

        const nextScope = {
          portfolioId: delPfIds.has(prev.scope.portfolioId) ? 'all' : prev.scope.portfolioId,
          labId: delLabIds.has(prev.scope.labId) ? 'all' : prev.scope.labId,
          domainId: delDomIds.has(prev.scope.domainId) ? 'all' : prev.scope.domainId,
          squadId: delSqIds.has(prev.scope.squadId) ? 'all' : prev.scope.squadId,
        };
        const resetIfDeleted = (sel: SingleTeamSelection): SingleTeamSelection =>
          sel.level && isDeletedUnit(sel.level, sel.unitId) ? { level: '', unitId: '' } : sel;

        return {
          ...prev,
          portfolios: prev.portfolios.filter((p) => !delPfIds.has(p.id)),
          journeyLabs: prev.journeyLabs.filter((l) => !delLabIds.has(l.id)),
          domains: prev.domains.filter((d) => !delDomIds.has(d.id)),
          squads: prev.squads.filter((sq) => !delSqIds.has(sq.id)),
          healthchecks: prev.healthchecks.filter((h) => !isDeletedUnit(h.level, h.unitId)),
          customChecks: prev.customChecks.filter((c) => !isDeletedUnit(c.level, c.unitId)),
          quarterlyKpis: prev.quarterlyKpis.filter((k) => !isDeletedUnit(k.ownerType, k.ownerId)),
          approachVersions: prev.approachVersions.filter((v) => !isDeletedUnit(v.level, v.unitId)),
          improvementActions: prev.improvementActions.filter((a) => !isDeletedUnit(a.level, a.unitId)),
          workItems: cleanedWorkItems,
          scope: nextScope,
          wowHealthcheckTeam: resetIfDeleted(prev.wowHealthcheckTeam),
          configWowTeam: resetIfDeleted(prev.configWowTeam),
          wowReadTarget: resetIfDeleted(prev.wowReadTarget),
        };
      });
      if (blocked) {
        showToast('Cannot delete the last remaining Portfolio.');
      } else if (deletedName) {
        showToast(`Deleted "${deletedName}" and cleaned up child references.`);
      }
    },
    [showToast]
  );

  const deleteWorkItem = useCallback(
    (itemId: string) => {
      let keyLabel = '';
      setState((prev) => {
        const target = prev.workItems.find((w) => w.id === itemId);
        if (!target) return prev;
        keyLabel = target.key;
        const remaining = prev.workItems
          .filter((w) => w.id !== itemId)
          .map((w) => (w.parentWorkItemId === itemId ? { ...w, parentWorkItemId: target.parentWorkItemId } : w));
        return {
          ...prev,
          workItems: remaining,
          selectedWorkItemId: prev.selectedWorkItemId === itemId ? remaining[0]?.id || null : prev.selectedWorkItemId,
          activeDeliveryCheckItemId: prev.activeDeliveryCheckItemId === itemId ? null : prev.activeDeliveryCheckItemId,
        };
      });
      if (keyLabel) showToast(`Deleted deliverable ${keyLabel}.`);
    },
    [showToast]
  );

  const resetDemoData = useCallback(() => {
    if (typeof window.confirm === 'function' && !window.confirm('Reset all edits and restore default PDLC Compass demo data?')) {
      return;
    }
    clearPersistedState();
    setState(createInitialState());
    setDrawer(null);
    showToast('Restored default PDLC Compass demo data.');
  }, [showToast]);

  // Global keyboard shortcuts (Ctrl/Cmd+K & Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickJumpOpen((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        if (userSwitcherOpen) {
          setUserSwitcherOpen(false);
        } else if (quickJumpOpen) {
          setQuickJumpOpen(false);
        } else if (drawer) {
          setDrawer(null);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [quickJumpOpen, userSwitcherOpen, drawer]);

  return (
    <AppContext.Provider
      value={{
        state,
        setState,
        updateState,
        navigateTo,
        setScope,
        setDeliveryScope,
        selectSingleTeam,
        openTeamHealthcheck,
        openDeliveryReviewForItem,
        promoteLessonToAction,
        openLessonInConfigWow,
        logCopInsightAction,
        toggleImprovementAction,
        updateImprovementActionImpact,
        deleteOrgUnit,
        deleteWorkItem,
        resetDemoData,
        drawer,
        openDrawer: setDrawer,
        closeDrawer: () => setDrawer(null),
        quickJumpOpen,
        setQuickJumpOpen,
        activeUser,
        selectActiveUser,
        resetToMyTeam,
        userSwitcherOpen,
        setUserSwitcherOpen,
        toast,
        showToast,
        dismissToast,
        themePref,
        setThemePref,
        isDarkTheme,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
