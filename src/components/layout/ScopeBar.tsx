import React from 'react';
import type { OrgLevel } from '@/types/pdlc';
import { LEVEL_INFO } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import {
  getDomainsForScope,
  getEffectiveRolesForUnit,
  getLabsForPortfolio,
  getSquadsForScope,
  getUnitsForLevel,
  resolveSingleTeamSelection,
} from '@/domain/orgHelpers';
import { resolveTrendsData } from '@/domain/trendEngine';
import { LevelTag } from '@/components/common/Badges';

const EXPLICIT_SINGLE_TEAM_VIEWS = new Set(['healthcheck', 'config_wow', 'grid', 'audit', 'onboarding']);
const DELIVERY_VIEWS = new Set(['workitems', 'run_review', 'config_deliverables']);

export const ScopeBar: React.FC = () => {
  const { state, updateState, setScope, setDeliveryScope, selectSingleTeam, activeUser, resetToMyTeam } = useApp();

  const myTeamButton =
    activeUser.kind === 'roster' ? (
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        onClick={resetToMyTeam}
        title={`Auto-filter to ${activeUser.name}'s team (${activeUser.unitName})`}
      >
        👤 My Team ({activeUser.unitName})
      </button>
    ) : null;

  if (DELIVERY_VIEWS.has(state.view) && state.activeDeliveryCheckItemId) {
    return null;
  }

  // 1. Explicit Single-Team Selector Bar
  if (EXPLICIT_SINGLE_TEAM_VIEWS.has(state.view)) {
    const mode = state.view as 'healthcheck' | 'config_wow' | 'grid' | 'audit' | 'onboarding';
    const allowDefault = mode !== 'healthcheck';
    const rawSel =
      mode === 'healthcheck'
        ? state.wowHealthcheckTeam
        : mode === 'config_wow'
          ? state.configWowTeam
          : state.wowReadTarget;
    const resolved = resolveSingleTeamSelection(state, rawSel, allowDefault);
    const unitsForLevel = rawSel.level ? getUnitsForLevel(state, rawSel.level) : [];
    const rolesForPlaybook = resolved ? getEffectiveRolesForUnit(state, resolved.level, resolved.unit) : [];

    return (
      <div className="scope-bar" id="pageScopeBar">
        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>
          {mode === 'onboarding' ? 'Playbook:' : 'Selected Target:'}
        </span>
        <div className="scope-node">
          <select
            aria-label="Target level"
            value={rawSel.level}
            onChange={(e) => selectSingleTeam(mode, e.target.value as OrgLevel | '', '')}
          >
            <option value="">— Select Level —</option>
            {(['portfolio', 'lab', 'domain', 'squad'] as OrgLevel[]).map((lv) => (
              <option key={lv} value={lv}>
                {LEVEL_INFO[lv].label}
              </option>
            ))}
          </select>
        </div>
        {rawSel.level && (
          <>
            <span>›</span>
            <div className="scope-node">
              <select
                aria-label="Target team"
                value={rawSel.unitId}
                onChange={(e) => selectSingleTeam(mode, rawSel.level, e.target.value)}
              >
                <option value="">— Select {LEVEL_INFO[rawSel.level].label} —</option>
                {allowDefault && <option value="__default__">★ Default Ways of Working</option>}
                {unitsForLevel.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {mode === 'onboarding' && resolved && (
          <>
            <span>›</span>
            <div className="scope-node">
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-soft)' }}>Role:</span>
              <select
                aria-label="Playbook role"
                value={state.onboardingRoleId || rolesForPlaybook[0]?.id || ''}
                onChange={(e) => updateState((prev) => ({ ...prev, onboardingRoleId: e.target.value }))}
              >
                {rolesForPlaybook.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {myTeamButton}
      </div>
    );
  }

  // 2. Delivery Hierarchy Scope Bar
  if (DELIVERY_VIEWS.has(state.view)) {
    const ds = state.deliveryScope;
    const pEpics = state.workItems.filter((w) => w.level === 'portfolio');
    const bEpics = state.workItems.filter((w) => w.level === 'lab');
    const caps = state.workItems.filter((w) => w.level === 'domain');
    const feats = state.workItems.filter((w) => w.level === 'squad');
    return (
      <div className="scope-bar" id="pageScopeBar">
        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>
          Delivery Scope:
        </span>
        <div className="scope-node">
          <LevelTag level="portfolio" />
          <select aria-label="Delivery Portfolio scope" value={ds.portfolioId} onChange={(e) => setDeliveryScope('portfolio', e.target.value)}>
            <option value="all">All Portfolios</option>
            {state.portfolios.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <span>›</span>
        <div className="scope-node">
          <select aria-label="Portfolio Epic scope" value={ds.portfolioEpicId} onChange={(e) => setDeliveryScope('portfolioEpic', e.target.value)}>
            <option value="all">All Portfolio Epics</option>
            {pEpics.map((w) => (
              <option key={w.id} value={w.id}>{w.key}: {w.title}</option>
            ))}
          </select>
        </div>
        <span>›</span>
        <div className="scope-node">
          <select aria-label="Business Epic scope" value={ds.businessEpicId} onChange={(e) => setDeliveryScope('businessEpic', e.target.value)}>
            <option value="all">All Business Epics</option>
            {bEpics.map((w) => (
              <option key={w.id} value={w.id}>{w.key}: {w.title}</option>
            ))}
          </select>
        </div>
        <span>›</span>
        <div className="scope-node">
          <select aria-label="Capability scope" value={ds.capabilityId} onChange={(e) => setDeliveryScope('capability', e.target.value)}>
            <option value="all">All Capabilities</option>
            {caps.map((w) => (
              <option key={w.id} value={w.id}>{w.key}: {w.title}</option>
            ))}
          </select>
        </div>
        <span>›</span>
        <div className="scope-node">
          <select aria-label="Feature scope" value={ds.featureId} onChange={(e) => setDeliveryScope('feature', e.target.value)}>
            <option value="all">All Features</option>
            {feats.map((w) => (
              <option key={w.id} value={w.id}>{w.key}: {w.title}</option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-secondary btn-xs" onClick={() => setDeliveryScope('all')}>
          Display All
        </button>
        {myTeamButton}
      </div>
    );
  }

  // 3. Team & WoW Hierarchy Scope Bar (with Trends RAG Level selector when on trends)
  const s = state.scope;
  const labs = getLabsForPortfolio(state, s.portfolioId);
  const doms = getDomainsForScope(state, s.portfolioId, s.labId);
  const sqs = getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);
  const td = state.view === 'trends' ? resolveTrendsData(state) : null;

  return (
    <div className="scope-bar" id="pageScopeBar">
      <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>
        Selected Scope:
      </span>
      <div className="scope-node">
        <LevelTag level="portfolio" />
        <select aria-label="Portfolio scope" value={s.portfolioId} onChange={(e) => setScope('portfolio', e.target.value)}>
          <option value="all">All Portfolios</option>
          {state.portfolios.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <span>›</span>
      <div className="scope-node">
        <LevelTag level="lab" />
        <select aria-label="Journey Lab scope" value={s.labId} onChange={(e) => setScope('lab', e.target.value)}>
          <option value="all">All Journey Labs</option>
          {labs.map((l) => (
            <option key={l.id} value={l.id}>{l.name}</option>
          ))}
        </select>
      </div>
      <span>›</span>
      <div className="scope-node">
        <LevelTag level="domain" />
        <select aria-label="Domain scope" value={s.domainId} onChange={(e) => setScope('domain', e.target.value)}>
          <option value="all">All Domains</option>
          {doms.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>
      <span>›</span>
      <div className="scope-node">
        <LevelTag level="squad" />
        <select aria-label="Squad scope" value={s.squadId} onChange={(e) => setScope('squad', e.target.value)}>
          <option value="all">All Squads</option>
          {sqs.map((sq) => (
            <option key={sq.id} value={sq.id}>{sq.name}</option>
          ))}
        </select>
      </div>
      <button type="button" className="btn btn-secondary btn-xs" onClick={() => setScope('all')}>
        Display All
      </button>
      {myTeamButton}

      {td && td.allowedRagLevels.length > 1 && (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>
            Show RAGs For:
          </span>
          <div className="seg">
            {td.allowedRagLevels.map((lv) => (
              <button
                key={lv}
                type="button"
                className={td.ragLevel === lv ? 'active' : ''}
                onClick={() => updateState((prev) => ({ ...prev, trendsRagLevel: lv }))}
              >
                {LEVEL_INFO[lv].label} Level
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
