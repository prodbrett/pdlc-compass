import React from 'react';
import { RESULTS_QUARTERS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { evaluateGoalStatus, formatKpiVal } from '@/domain/qualityModel';
import { getDomainsForScope, getLabsForPortfolio, getSquadsForScope } from '@/domain/orgHelpers';
import {
  ensureKpiRecord,
  getLiveAutoMetricValue,
  getQuarterAttainmentStats,
  getResultKpiActual,
  hasActiveWorkForGoal,
  isManualOverrideOnAutoKpi,
} from '@/domain/kpiEngine';
import { LevelTag, OkrAttainmentCounts, OkrDocLink, RagBadge } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const ResultsHealthcheckView: React.FC = () => {
  const { state, updateState, showToast } = useApp();
  const s = state.scope;
  const q = state.resultsQuarter;
  const qIdx = RESULTS_QUARTERS.indexOf(q);
  const prevQ = qIdx > 0 ? RESULTS_QUARTERS[qIdx - 1] : null;

  const scopedPfs = s.portfolioId === 'all' ? state.portfolios : state.portfolios.filter((p) => p.id === s.portfolioId);
  const scopedLabs = s.labId !== 'all' ? state.journeyLabs.filter((l) => l.id === s.labId) : getLabsForPortfolio(state, s.portfolioId);
  const scopedDoms = s.domainId !== 'all' ? state.domains.filter((d) => d.id === s.domainId) : getDomainsForScope(state, s.portfolioId, s.labId);
  const scopedSqs = s.squadId !== 'all' ? state.squads.filter((sq) => sq.id === s.squadId) : getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);

  const allTargets = [
    ...scopedPfs.map((o) => ({ ownerType: 'portfolio' as const, owner: o })),
    ...scopedLabs.map((o) => ({ ownerType: 'lab' as const, owner: o })),
    ...scopedDoms.map((o) => ({ ownerType: 'domain' as const, owner: o })),
    ...scopedSqs.map((o) => ({ ownerType: 'squad' as const, owner: o })),
  ];
  const visibleTargets =
    state.resultsLevelFilter === 'all'
      ? allTargets
      : allTargets.filter((t) => t.ownerType === state.resultsLevelFilter);

  const stats = getQuarterAttainmentStats(state, visibleTargets, q);
  const prevStats = prevQ ? getQuarterAttainmentStats(state, visibleTargets, prevQ) : null;
  const deltaGoals = prevStats ? stats.blue - prevStats.blue : null;

  let autoLiveCount = 0;
  let overrideCount = 0;
  visibleTargets.forEach(({ ownerType, owner }) => {
    const rec = ensureKpiRecord(state, ownerType, owner.id, q);
    rec.items.forEach((k) => {
      if (getLiveAutoMetricValue(state, ownerType, owner.id, q, k) !== null) {
        if (isManualOverrideOnAutoKpi(state, ownerType, owner.id, q, k)) overrideCount += 1;
        else autoLiveCount += 1;
      }
    });
  });

  const latestSnap = state.resultsSnapshots.find((sn) => sn.quarter === q) || null;

  const updateActual = (ownerType: 'portfolio' | 'lab' | 'domain' | 'squad', ownerId: string, code: string, raw: string) => {
    const num = raw === '' ? null : parseFloat(raw);
    updateState((prev) => {
      const rec = ensureKpiRecord(prev, ownerType, ownerId, q);
      const exists = prev.quarterlyKpis.some((r) => r.id === rec.id);
      const updatedRec = {
        ...rec,
        items: rec.items.map((it) => (it.code === code ? { ...it, actual: num } : it)),
      };
      return {
        ...prev,
        quarterlyKpis: exists
          ? prev.quarterlyKpis.map((r) => (r.id === rec.id ? updatedRec : r))
          : [...prev.quarterlyKpis, updatedRec],
      };
    });
  };

  const resetToLive = (ownerType: 'portfolio' | 'lab' | 'domain' | 'squad', ownerId: string, code: string) => {
    updateActual(ownerType, ownerId, code, '');
    showToast(`Restored ${code} to live auto-derived metric.`);
  };

  const saveSnapshot = () => {
    const now = new Date();
    const savedAt = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
    updateState((prev) => ({
      ...prev,
      resultsSnapshots: [
        {
          id: `snap_${Date.now()}`,
          quarter: q,
          savedAt,
          blue: stats.blue,
          green: stats.green,
          amber: stats.amber,
          red: stats.red,
          measured: stats.measured,
          total: stats.total,
        },
        ...prev.resultsSnapshots,
      ],
    }));
    showToast(`Saved ${q} Goals Snapshot.`);
  };

  const setAllCollapsed = (collapsed: boolean) => {
    const next: Record<string, boolean> = { ...state.resultsCollapsedCards };
    visibleTargets.forEach((t) => {
      next[`${t.ownerType}:${t.owner.id}`] = collapsed;
    });
    updateState((prev) => ({ ...prev, resultsCollapsedCards: next }));
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="goals" /></div>
          <h1 className="page-title">Goals Healthcheck — {q}</h1>
          <p className="page-desc">
            Capture Goal actuals across the current quarter and previous 3 quarters. System-derived flow metrics display <strong>⚡ Live Telemetry</strong> unless overridden.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            aria-label="Goals Quarter"
            value={q}
            onChange={(e) => updateState((p) => ({ ...p, resultsQuarter: e.target.value }))}
          >
            {RESULTS_QUARTERS.map((rq, idx) => (
              <option key={rq} value={rq}>
                {rq}{idx === RESULTS_QUARTERS.length - 1 ? ' (Current)' : ` (${idx - (RESULTS_QUARTERS.length - 1)}Q)`}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary btn-sm" onClick={saveSnapshot}>
            💾 Save Snapshot
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card metric-goals">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="goals" />
            <div className="kpi-label">Goal Attainment ({q})</div>
          </div>
          <OkrAttainmentCounts blue={stats.blue} green={stats.green} amber={stats.amber} red={stats.red} />
          <div className="kpi-meta">{stats.measured} measured Goals</div>
        </div>
        <div className="kpi-card metric-goals">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="goals" />
            <div className="kpi-label">Goals Captured</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{stats.measured} / {stats.total}</span>
              <RagBadge
                rag={stats.measured === stats.total ? 'green' : 'amber'}
                label={stats.measured === stats.total ? 'Captured' : 'In Progress'}
              />
            </span>
          </div>
        </div>
        <div className="kpi-card metric-goals">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="goals" />
            <div className="kpi-label">Quarter-over-Quarter</div>
          </div>
          <div className="kpi-value">
            {deltaGoals !== null ? (
              <span className="kpi-pair">
                <span>
                  {deltaGoals >= 0 ? '+' : ''}
                  {deltaGoals}
                </span>
                <RagBadge
                  rag={deltaGoals >= 0 ? 'blue' : 'red'}
                  label={`Goal${Math.abs(deltaGoals) === 1 ? '' : 's'} Met/Exceeded`}
                />
              </span>
            ) : (
              <span className="kpi-pair">
                <span>—</span>
                <span className="badge badge-standard">Baseline Quarter</span>
              </span>
            )}
          </div>
        </div>
        <div className="kpi-card metric-goals">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="goals" />
            <div className="kpi-label">Telemetry &amp; Snapshot Status</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{autoLiveCount}</span>
              <span className="badge badge-standard">⚡ Live Auto</span>
            </span>
            <span className="kpi-pair">
              <span>{overrideCount}</span>
              {overrideCount > 0 ? (
                <span className="badge rag-amber">
                  Manual Override{overrideCount === 1 ? '' : 's'}
                </span>
              ) : (
                <span className="badge rag-green">Overrides</span>
              )}
            </span>
          </div>
          <div className="kpi-meta">{latestSnap ? `Snapshot saved ${latestSnap.savedAt}` : 'No snapshot saved yet'}</div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className={`btn ${state.resultsLevelFilter === 'all' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, resultsLevelFilter: 'all' }))}>All Levels ({allTargets.length})</button>
          <button type="button" className={`btn ${state.resultsLevelFilter === 'portfolio' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, resultsLevelFilter: 'portfolio' }))}>Portfolio ({scopedPfs.length})</button>
          <button type="button" className={`btn ${state.resultsLevelFilter === 'lab' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, resultsLevelFilter: 'lab' }))}>Journey Lab ({scopedLabs.length})</button>
          <button type="button" className={`btn ${state.resultsLevelFilter === 'domain' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, resultsLevelFilter: 'domain' }))}>Domain ({scopedDoms.length})</button>
          <button type="button" className={`btn ${state.resultsLevelFilter === 'squad' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, resultsLevelFilter: 'squad' }))}>Squad ({scopedSqs.length})</button>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn btn-secondary btn-xs" onClick={() => setAllCollapsed(true)}>Collapse All</button>
          <button type="button" className="btn btn-secondary btn-xs" onClick={() => setAllCollapsed(false)}>Expand All</button>
        </div>
      </div>

      <div className="stack">
        {visibleTargets.map(({ ownerType, owner }) => {
          const rec = ensureKpiRecord(state, ownerType, owner.id, q);
          const cardKey = `${ownerType}:${owner.id}`;
          const collapsed = !!state.resultsCollapsedCards[cardKey];
          const tStats = getQuarterAttainmentStats(state, [{ ownerType, owner }], q);

          return (
            <div key={cardKey} className="card">
              <button
                type="button"
                className="collapsible-card-btn"
                aria-expanded={!collapsed}
                style={{ marginBottom: collapsed ? 0 : 10 }}
                onClick={() => updateState((p) => ({ ...p, resultsCollapsedCards: { ...p.resultsCollapsedCards, [cardKey]: !collapsed } }))}
              >
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span aria-hidden="true">{collapsed ? '▶' : '▼'}</span>
                  <LevelTag level={ownerType} />
                  <strong>{owner.name}</strong>
                </span>
                <span style={{ display: 'flex', gap: 5 }}>
                  <span className="badge rag-blue">{tStats.blue}B</span>
                  <span className="badge rag-green">{tStats.green}G</span>
                  <span className="badge rag-amber">{tStats.amber}A</span>
                  <span className="badge rag-red">{tStats.red}R</span>
                </span>
              </button>

              {!collapsed && (
                <table className="data-table" data-testid="results-team-table">
                  <thead>
                    <tr>
                      <th>Goal</th>
                      <th>Targets</th>
                      <th>KPI Value ({q})</th>
                      <th>Attainment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rec.items.map((k) => {
                      const liveAuto = getLiveAutoMetricValue(state, ownerType, owner.id, q, k);
                      const isOverride = isManualOverrideOnAutoKpi(state, ownerType, owner.id, q, k);
                      const act = getResultKpiActual(state, ownerType, owner.id, q, k);
                      const activeWork = hasActiveWorkForGoal(state, ownerType, owner.id, k.code);
                      const st = act !== null ? evaluateGoalStatus(act, k, activeWork) : null;
                      return (
                        <tr key={k.id}>
                          <td>
                            <strong>{k.name}</strong>
                            <div style={{ fontSize: 11, color: 'var(--text-soft)', display: 'flex', gap: 6, marginTop: 2 }}>
                              <span>{k.code}</span>
                              <OkrDocLink docUrl={k.docUrl} />
                            </div>
                          </td>
                          <td style={{ fontSize: 11.5 }}>
                            <span style={{ color: 'var(--primary-text-soft)', fontWeight: 700 }}>Goal</span> {k.direction === 'lower' ? '≤' : '≥'}{formatKpiVal(k.goal, k.unit)} ·{' '}
                            <span style={{ color: 'var(--green-text)', fontWeight: 700 }}>Min</span> {formatKpiVal(k.minExpected, k.unit)}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <input
                                type="number"
                                step="0.1"
                                aria-label={`Actual value for ${k.code}`}
                                data-testid={liveAuto !== null ? 'results-auto-input' : undefined}
                                style={{ width: 78 }}
                                value={act ?? ''}
                                onChange={(e) => updateActual(ownerType, owner.id, k.code, e.target.value)}
                              />
                              <span style={{ fontSize: 11 }}>{k.unit}</span>
                            </div>
                            {liveAuto !== null && (
                              <div style={{ marginTop: 4, display: 'flex', gap: 5, alignItems: 'center' }}>
                                {isOverride ? (
                                  <>
                                    <span className="badge rag-amber">✎ Override (Live: {formatKpiVal(liveAuto, k.unit)})</span>
                                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => resetToLive(ownerType, owner.id, k.code)}>
                                      ↺ Reset to Live
                                    </button>
                                  </>
                                ) : (
                                  <span className="badge badge-standard">⚡ Live Telemetry</span>
                                )}
                              </div>
                            )}
                          </td>
                          <td>{st ? <RagBadge rag={st.rag} label={st.label} /> : <span className="badge badge-standard">Unmeasured</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
