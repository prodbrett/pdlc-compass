import React, { useState } from 'react';
import type { DeviationStatus, OrgLevel } from '@/types/pdlc';
import { BLUEPRINT_ROLES, LEVEL_INFO } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import {
  getBlueprintRoles,
  getParentPortfolioPmo,
  getScopeDisplayName,
  getScopedAllDeviations,
  resolveFocusedContext,
} from '@/domain/orgHelpers';
import { downloadCsvFile, exportBlueprintsCsv, exportRoleRosterCsv } from '@/domain/configCsvEngine';
import { DeviationStatusBadge, LevelTag } from '@/components/common/Badges';

const ORG_LEVELS: OrgLevel[] = ['portfolio', 'lab', 'domain', 'squad'];

export const RoleBlueprintView: React.FC = () => {
  const { state, updateState, setScope, openDrawer, showToast } = useApp();
  const { level, unit } = resolveFocusedContext(state);
  const bpRoles = getBlueprintRoles(state, level);
  const deviations = unit.nonBlueprintRoles || [];
  const pmoLabel = getParentPortfolioPmo(state, level, unit);
  const allScopedDevs = getScopedAllDeviations(state);
  const actionNeededDevs = allScopedDevs.filter(
    (r) => r.dev.status === 'pending_pmo' || r.dev.status === 'escalated_coo'
  );
  const queueRows = state.somQueueFilter === 'action_needed' ? actionNeededDevs : allScopedDevs;

  const [newRoleNames, setNewRoleNames] = useState<Record<OrgLevel, string>>({
    portfolio: '',
    lab: '',
    domain: '',
    squad: '',
  });
  const [newRoleShorts, setNewRoleShorts] = useState<Record<OrgLevel, string>>({
    portfolio: '',
    lab: '',
    domain: '',
    squad: '',
  });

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

  const updateBlueprintRoleField = (lv: OrgLevel, roleId: string, field: 'name' | 'short', val: string) => {
    updateState((prev) => ({
      ...prev,
      blueprintRoles: {
        ...prev.blueprintRoles,
        [lv]: getBlueprintRoles(prev, lv).map((r) => (r.id === roleId ? { ...r, [field]: val } : r)),
      },
    }));
  };

  const addBlueprintRole = (lv: OrgLevel) => {
    const name = newRoleNames[lv].trim();
    if (!name) {
      showToast('Enter a role name to add to the blueprint.');
      return;
    }
    const short = newRoleShorts[lv].trim() || name.slice(0, 14);
    updateState((prev) => ({
      ...prev,
      blueprintRoles: {
        ...prev.blueprintRoles,
        [lv]: [...getBlueprintRoles(prev, lv), { id: `${lv}_bp_${Date.now()}`, name, short }],
      },
    }));
    setNewRoleNames((p) => ({ ...p, [lv]: '' }));
    setNewRoleShorts((p) => ({ ...p, [lv]: '' }));
    showToast(`Added "${name}" to ${LEVEL_INFO[lv].label} Default Blueprint.`);
  };

  const removeBlueprintRole = (lv: OrgLevel, roleId: string) => {
    const list = getBlueprintRoles(state, lv);
    if (list.length <= 1) {
      showToast('Each level must retain at least one blueprint role.');
      return;
    }
    const target = list.find((r) => r.id === roleId);
    if (!target || target.isPmo) return;
    if (
      typeof window.confirm === 'function' &&
      !window.confirm(`Remove "${target.name}" from the ${LEVEL_INFO[lv].label} Default Role Blueprint?`)
    ) {
      return;
    }
    updateState((prev) => ({
      ...prev,
      blueprintRoles: {
        ...prev.blueprintRoles,
        [lv]: getBlueprintRoles(prev, lv).filter((r) => r.id !== roleId),
      },
    }));
    showToast(`Removed "${target.name}" from ${LEVEL_INFO[lv].label} Default Blueprint.`);
  };

  const resetLevelBlueprintRoles = (lv: OrgLevel) => {
    updateState((prev) => ({
      ...prev,
      blueprintRoles: {
        ...prev.blueprintRoles,
        [lv]: BLUEPRINT_ROLES[lv].map((r) => ({ ...r })),
      },
    }));
    showToast(`Restored factory default roles for ${LEVEL_INFO[lv].label}.`);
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
              : state.somViewMode === 'blueprint'
                ? 'Default Role Blueprints (All Levels)'
                : `Role Blueprint & Roster — ${unit.name}`}
          </h1>
          <p className="page-desc">
            Configure the <strong>Default Role Blueprint</strong> per org level, assign who fills each role on a team roster, and govern Non-Blueprint Role Deviations (Portfolio PMO → COO).
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg">
            <button type="button" className={state.somViewMode === 'roster' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, somViewMode: 'roster' }))}>
              🏛️ Team Roster
            </button>
            <button type="button" className={state.somViewMode === 'blueprint' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, somViewMode: 'blueprint' }))}>
              📐 Default Blueprints
            </button>
            <button type="button" className={state.somViewMode === 'queue' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, somViewMode: 'queue' }))}>
              ⚖️ Deviation Queue ({actionNeededDevs.length} pending)
            </button>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              if (state.somViewMode === 'blueprint') {
                downloadCsvFile(exportBlueprintsCsv(state), 'pdlc-default-role-blueprints.csv');
                showToast('Exported Default Role Blueprints CSV template.');
              } else {
                downloadCsvFile(exportRoleRosterCsv(state), 'pdlc-role-roster-and-deviations.csv');
                showToast('Exported Team Roster & Deviations CSV template.');
              }
            }}
          >
            📤 Export CSV
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() =>
              openDrawer({
                type: 'config_csv_import',
                section: state.somViewMode === 'blueprint' ? 'blueprints' : 'roster',
              })
            }
          >
            📥 Import CSV
          </button>
          {state.somViewMode === 'roster' && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openDrawer({ type: 'add_deviation', level, unitId: unit.id })}>
              + Request Non-Blueprint Role
            </button>
          )}
        </div>
      </div>

      {state.somViewMode === 'blueprint' ? (
        <div className="two-col">
          {ORG_LEVELS.map((lv) => {
            const roles = getBlueprintRoles(state, lv);
            return (
              <div key={lv} className="card" data-testid={`blueprint-card-${lv}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <LevelTag level={lv} />
                    <h2 className="card-title" style={{ margin: 0 }}>{LEVEL_INFO[lv].label} Default Blueprint</h2>
                    <span className="badge badge-standard">{roles.length} roles</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    title={`Restore factory defaults for ${LEVEL_INFO[lv].label}`}
                    onClick={() => resetLevelBlueprintRoles(lv)}
                  >
                    ↺ Reset Defaults
                  </button>
                </div>
                <p className="card-sub" style={{ marginBottom: 10 }}>
                  Applied automatically to every {LEVEL_INFO[lv].label}&apos;s Team Roster, RACI matrix, Playbooks, and QBR Blueprint Fill Rate.
                </p>
                <table className="data-table" style={{ marginBottom: 12 }}>
                  <thead>
                    <tr>
                      <th>Role Name</th>
                      <th style={{ width: 120 }}>Short Label</th>
                      <th style={{ width: 44 }} />
                    </tr>
                  </thead>
                  <tbody>
                    {roles.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <input
                            type="text"
                            aria-label={`${LEVEL_INFO[lv].label} role name ${r.id}`}
                            style={{ width: '100%', fontSize: 12.5, padding: '4px 7px' }}
                            value={r.name}
                            onChange={(e) => updateBlueprintRoleField(lv, r.id, 'name', e.target.value)}
                          />
                          {r.isPmo && (
                            <div style={{ fontSize: 10.5, color: 'var(--violet)', fontWeight: 700, marginTop: 2 }}>
                              🏛️ Portfolio PMO Governance Role
                            </div>
                          )}
                        </td>
                        <td>
                          <input
                            type="text"
                            aria-label={`${LEVEL_INFO[lv].label} short label ${r.id}`}
                            style={{ width: '100%', fontSize: 12, padding: '4px 7px' }}
                            value={r.short}
                            onChange={(e) => updateBlueprintRoleField(lv, r.id, 'short', e.target.value)}
                          />
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          {roles.length > 1 && !r.isPmo && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              style={{ color: 'var(--red-text)' }}
                              title="Remove role"
                              onClick={() => removeBlueprintRole(lv, r.id)}
                            >
                              ✕
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
                  <input
                    type="text"
                    placeholder={`New ${LEVEL_INFO[lv].label} role name...`}
                    value={newRoleNames[lv]}
                    onChange={(e) => setNewRoleNames((p) => ({ ...p, [lv]: e.target.value }))}
                    style={{ flex: 1, minWidth: 150, fontSize: 12.5 }}
                  />
                  <input
                    type="text"
                    placeholder="Short label"
                    value={newRoleShorts[lv]}
                    onChange={(e) => setNewRoleShorts((p) => ({ ...p, [lv]: e.target.value }))}
                    style={{ width: 110, fontSize: 12.5 }}
                  />
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => addBlueprintRole(lv)}>
                    + Add Role
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : state.somViewMode === 'queue' ? (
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <h2 className="card-title" style={{ margin: 0 }}>{LEVEL_INFO[level].label} Standard Role Blueprint</h2>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => updateState((p) => ({ ...p, somViewMode: 'blueprint' }))}
              >
                📐 Edit Default Blueprint →
              </button>
            </div>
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
