import React from 'react';
import type { DeviationStatus, OrgLevel } from '@/types/pdlc';
import { BLUEPRINT_ROLES, LEVEL_INFO } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import {
  getParentPortfolioPmo,
  getScopeDisplayName,
  getScopedAllDeviations,
  resolveFocusedContext,
} from '@/domain/orgHelpers';
import { DeviationStatusBadge, LevelTag } from '@/components/common/Badges';

export const RoleBlueprintView: React.FC = () => {
  const { state, updateState, setScope, openDrawer, showToast } = useApp();
  const { level, unit } = resolveFocusedContext(state);
  const bpRoles = BLUEPRINT_ROLES[level];
  const deviations = unit.nonBlueprintRoles || [];
  const pmoLabel = getParentPortfolioPmo(state, level, unit);
  const allScopedDevs = getScopedAllDeviations(state);
  const actionNeededDevs = allScopedDevs.filter(
    (r) => r.dev.status === 'pending_pmo' || r.dev.status === 'escalated_coo'
  );
  const queueRows = state.somQueueFilter === 'action_needed' ? actionNeededDevs : allScopedDevs;

  const updateAssignee = (roleId: string, val: string) => {
    updateState((prev) => {
      const patch = <T extends { id: string; blueprintAssignments: Record<string, string> }>(arr: T[]) =>
        arr.map((u) => (u.id === unit.id ? { ...u, blueprintAssignments: { ...u.blueprintAssignments, [roleId]: val } } : u));
      return {
        ...prev,
        portfolios: level === 'portfolio' ? patch(prev.portfolios) : prev.portfolios,
        journeyLabs: level === 'lab' ? patch(prev.journeyLabs) : prev.journeyLabs,
        domains: level === 'domain' ? patch(prev.domains) : prev.domains,
        squads: level === 'squad' ? patch(prev.squads) : prev.squads,
      };
    });
  };

  const advanceDeviationForUnit = (lv: OrgLevel, unitId: string, devId: string, nextStatus: DeviationStatus) => {
    updateState((prev) => {
      const patch = <T extends { id: string; nonBlueprintRoles: typeof deviations }>(arr: T[]) =>
        arr.map((u) =>
          u.id === unitId
            ? {
                ...u,
                nonBlueprintRoles: u.nonBlueprintRoles.map((d) =>
                  d.id === devId
                    ? {
                        ...d,
                        status: nextStatus,
                        pmoNote: nextStatus === 'escalated_coo' ? `Escalated to COO on 2026-11-19` : d.pmoNote,
                        cooDecisionDate: nextStatus === 'approved_coo' ? '2026-11-19' : d.cooDecisionDate,
                      }
                    : d
                ),
              }
            : u
        );
      return {
        ...prev,
        portfolios: lv === 'portfolio' ? patch(prev.portfolios) : prev.portfolios,
        journeyLabs: lv === 'lab' ? patch(prev.journeyLabs) : prev.journeyLabs,
        domains: lv === 'domain' ? patch(prev.domains) : prev.domains,
        squads: lv === 'squad' ? patch(prev.squads) : prev.squads,
      };
    });
    showToast('Updated deviation governance status.');
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {state.somViewMode === 'queue'
              ? `Role Deviation Governance Queue — ${getScopeDisplayName(state)}`
              : `Role Blueprint & Roster — ${unit.name}`}
          </h1>
          <p className="page-desc">
            Configure Standard Operating Model role assignments and govern Non-Blueprint Role Deviations (Portfolio PMO → COO).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg">
            <button type="button" className={state.somViewMode === 'roster' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, somViewMode: 'roster' }))}>
              🏛️ Team Roster
            </button>
            <button type="button" className={state.somViewMode === 'queue' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, somViewMode: 'queue' }))}>
              ⚖️ Deviation Queue ({actionNeededDevs.length} pending)
            </button>
          </div>
          {state.somViewMode === 'roster' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openDrawer({ type: 'add_deviation', level, unitId: unit.id })}>
              + Request Non-Blueprint Role
            </button>
          )}
        </div>
      </div>

      {state.somViewMode === 'queue' ? (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <h2 className="card-title" style={{ margin: 0 }}>Enterprise PMO → COO Role Deviation Queue</h2>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className={`btn ${state.somQueueFilter === 'action_needed' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, somQueueFilter: 'action_needed' }))}>
                ⏳ Action Needed ({actionNeededDevs.length})
              </button>
              <button type="button" className={`btn ${state.somQueueFilter === 'all' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, somQueueFilter: 'all' }))}>
                All Deviations ({allScopedDevs.length})
              </button>
            </div>
          </div>
          {queueRows.length ? (
            <table className="data-table">
              <thead><tr><th>Team</th><th>Non-Blueprint Role</th><th>Justification</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {queueRows.map(({ level: lv, unit: u, dev: d, pmoLabel: pLbl }) => (
                  <tr key={d.id}>
                    <td>
                      <LevelTag level={lv} /> <strong>{u.name}</strong>
                      <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>PMO: {pLbl}</div>
                    </td>
                    <td><strong>{d.roleName}</strong><div style={{ fontSize: 11.5 }}>{d.holder}</div></td>
                    <td style={{ fontSize: 12 }}>{d.justification}</td>
                    <td><DeviationStatusBadge status={d.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                        {d.status === 'pending_pmo' && (
                          <button type="button" className="btn btn-primary btn-xs" onClick={() => advanceDeviationForUnit(lv, u.id, d.id, 'escalated_coo')}>
                            PMO: Escalate →
                          </button>
                        )}
                        {d.status === 'escalated_coo' && (
                          <button type="button" className="btn btn-primary btn-xs" style={{ background: 'var(--green)' }} onClick={() => advanceDeviationForUnit(lv, u.id, d.id, 'approved_coo')}>
                            COO: Approve ✓
                          </button>
                        )}
                        {d.status !== 'rejected' && d.status !== 'approved_coo' && (
                          <button type="button" className="btn btn-danger btn-xs" onClick={() => advanceDeviationForUnit(lv, u.id, d.id, 'rejected')}>
                            Reject
                          </button>
                        )}
                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => { updateState((p) => ({ ...p, somViewMode: 'roster' })); setScope(lv, u.id, 'som'); }}>
                          Roster →
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--green-text)', fontWeight: 600 }}>
              ✓ No role blueprint deviations awaiting review.
            </div>
          )}
        </div>
      ) : (
        <div className="two-col">
          <div className="card">
            <h2 className="card-title">{LEVEL_INFO[level].label} Standard Role Blueprint</h2>
            <table className="data-table">
              <thead><tr><th>Blueprint Role</th><th>Assigned Person(s)</th><th>Status</th></tr></thead>
              <tbody>
                {bpRoles.map((r) => {
                  const val = unit.blueprintAssignments?.[r.id] || '';
                  const filled = !!val.trim() && val.trim().toLowerCase() !== 'vacant';
                  return (
                    <tr key={r.id}>
                      <td><strong>{r.name}</strong></td>
                      <td>
                        <input
                          type="text"
                          style={{ width: '100%' }}
                          value={val}
                          onChange={(e) => updateAssignee(r.id, e.target.value)}
                          placeholder="Enter name..."
                        />
                      </td>
                      <td>{filled ? <span className="badge rag-green">Filled</span> : <span className="badge rag-amber">Vacant</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="card">
            <h2 className="card-title">Non-Blueprint Roles (Deviation Governance)</h2>
            <p className="card-sub">Approval path: <strong>{pmoLabel}</strong> → COO</p>
            {deviations.length ? (
              <div className="stack">
                {deviations.map((d) => (
                  <div key={d.id} className="sop-box">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{d.roleName} ({d.holder})</strong>
                      <DeviationStatusBadge status={d.status} />
                    </div>
                    <div style={{ fontSize: 12, marginBottom: 6 }}>{d.justification}</div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {d.status === 'pending_pmo' && (
                        <button type="button" className="btn btn-primary btn-xs" onClick={() => advanceDeviationForUnit(level, unit.id, d.id, 'escalated_coo')}>
                          PMO: Escalate to COO →
                        </button>
                      )}
                      {d.status === 'escalated_coo' && (
                        <button type="button" className="btn btn-primary btn-xs" style={{ background: 'var(--green)' }} onClick={() => advanceDeviationForUnit(level, unit.id, d.id, 'approved_coo')}>
                          COO: Approve ✓
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ color: 'var(--text-soft)' }}>No deviations from Standard Blueprint.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
