import React, { useState } from 'react';
import type { BaseOrgUnit, GoalRagScore, OrgLevel, QuarterlyKpiItem, QuarterlyKpiRecord } from '@/types/pdlc';
import { DEFAULT_WORK_MIX_CATEGORIES, QUARTERS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { evaluateGoalStatus, formatKpiVal } from '@/domain/qualityModel';
import { getDomainsForScope, getLabsForPortfolio, getSquadsForScope } from '@/domain/orgHelpers';
import {
  ensureKpiRecord,
  getAlignedChildrenForKpi,
  getParentKpiOptions,
  getResultKpiActual,
  hasActiveWorkForGoal,
  isAutoDerivedKpiCode,
  isManualOverrideOnAutoKpi,
} from '@/domain/kpiEngine';
import { getWorkMixCategories, resolveKpiWorkMix } from '@/domain/workItemEngine';
import { downloadCsvFile, exportQuarterlyGoalsCsv } from '@/domain/configCsvEngine';
import { LevelTag, OkrDocLink, RagBadge } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const QuarterlyOkrsView: React.FC = () => {
  const { state, updateState, navigateTo, openDrawer, showToast } = useApp();
  const [newCatIcon, setNewCatIcon] = useState('🏷️');
  const [newCatLabel, setNewCatLabel] = useState('');
  const workMixCats = getWorkMixCategories(state);
  const s = state.scope;
  const scopedPfs = s.portfolioId === 'all' ? state.portfolios : state.portfolios.filter((p) => p.id === s.portfolioId);
  const scopedLabs = s.labId !== 'all' ? state.journeyLabs.filter((l) => l.id === s.labId) : getLabsForPortfolio(state, s.portfolioId);
  const scopedDoms = s.domainId !== 'all' ? state.domains.filter((d) => d.id === s.domainId) : getDomainsForScope(state, s.portfolioId, s.labId);
  const scopedSqs = s.squadId !== 'all' ? state.squads.filter((sq) => sq.id === s.squadId) : getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);

  const allTargets: Array<{ ownerType: OrgLevel; owner: BaseOrgUnit }> = [
    ...scopedPfs.map((o) => ({ ownerType: 'portfolio' as const, owner: o })),
    ...scopedLabs.map((o) => ({ ownerType: 'lab' as const, owner: o })),
    ...scopedDoms.map((o) => ({ ownerType: 'domain' as const, owner: o })),
    ...scopedSqs.map((o) => ({ ownerType: 'squad' as const, owner: o })),
  ];
  const visibleTargets =
    state.kpiLevelFilter === 'all' ? allTargets : allTargets.filter((t) => t.ownerType === state.kpiLevelFilter);
  const isFutureQuarter = QUARTERS.indexOf(state.activeQuarter) > 0;

  const scopedKpiIds = new Set<string>();
  allTargets.forEach(({ ownerType, owner }) => {
    ensureKpiRecord(state, ownerType, owner.id, state.activeQuarter).items.forEach((k) => scopedKpiIds.add(k.id));
  });

  let orphanCount = 0;
  allTargets.forEach(({ ownerType, owner }) => {
    if (ownerType === 'portfolio') return;
    ensureKpiRecord(state, ownerType, owner.id, state.activeQuarter).items.forEach((k) => {
      if (!k.parentKpiRef || !scopedKpiIds.has(k.parentKpiRef)) orphanCount += 1;
    });
  });

  const updateKpiField = (
    ownerType: OrgLevel,
    ownerId: string,
    code: string,
    field: 'goal' | 'minExpected' | 'parentKpiRef' | 'workMixId',
    value: string | number | null
  ) => {
    updateState((prev) => {
      const rec = ensureKpiRecord(prev, ownerType, ownerId, prev.activeQuarter);
      const exists = prev.quarterlyKpis.some((r) => r.id === rec.id);
      const updated: QuarterlyKpiRecord = {
        ...rec,
        items: rec.items.map((it) => (it.code === code ? { ...it, [field]: value } : it)),
      };
      return {
        ...prev,
        quarterlyKpis: exists
          ? prev.quarterlyKpis.map((r) => (r.id === rec.id ? updated : r))
          : [...prev.quarterlyKpis, updated],
      };
    });
    showToast('Updated Quarterly Goal.');
  };

  const addWorkMixCategory = () => {
    const cleanLabel = newCatLabel.trim();
    if (!cleanLabel) return;
    const baseId = cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `cat_${Date.now()}`;
    const id = workMixCats.some((c) => c.id === baseId) ? `${baseId}_${Date.now()}` : baseId;
    const icon = newCatIcon.trim() || '🏷️';
    updateState((prev) => ({
      ...prev,
      workMixCategories: [
        ...getWorkMixCategories(prev),
        { id, label: cleanLabel, icon, badgeClass: 'badge-custom' },
      ],
    }));
    setNewCatLabel('');
    setNewCatIcon('🏷️');
    showToast(`Added Work Mix category "${icon} ${cleanLabel}".`);
  };

  const renameWorkMixCategory = (id: string, nextLabel: string) => {
    updateState((prev) => ({
      ...prev,
      workMixCategories: getWorkMixCategories(prev).map((c) =>
        c.id === id ? { ...c, label: nextLabel } : c
      ),
    }));
  };

  const removeWorkMixCategory = (id: string) => {
    if (workMixCats.length <= 1) return;
    updateState((prev) => ({
      ...prev,
      workMixCategories: getWorkMixCategories(prev).filter((c) => c.id !== id),
    }));
    showToast('Removed Work Mix category.');
  };

  const resetWorkMixCategories = () => {
    updateState((prev) => ({
      ...prev,
      workMixCategories: DEFAULT_WORK_MIX_CATEGORIES.map((c) => ({ ...c })),
    }));
    showToast('Restored default Work Mix categories.');
  };

  const deleteOkrItem = (ownerType: OrgLevel, ownerId: string, kpiItem: QuarterlyKpiItem) => {
    if (kpiItem.builtIn) return;
    if (typeof window.confirm === 'function' && !window.confirm(`Remove Goal "${kpiItem.code} — ${kpiItem.name}" for ${state.activeQuarter}?`)) {
      return;
    }
    updateState((prev) => {
      const rec = ensureKpiRecord(prev, ownerType, ownerId, prev.activeQuarter);
      const exists = prev.quarterlyKpis.some((r) => r.id === rec.id);
      const nextList = exists ? prev.quarterlyKpis : [...prev.quarterlyKpis, rec];
      return {
        ...prev,
        quarterlyKpis: nextList.map((r) => {
          const filtered = r.id === rec.id ? r.items.filter((it) => it.id !== kpiItem.id) : r.items;
          return {
            ...r,
            items: filtered.map((it) => (it.parentKpiRef === kpiItem.id ? { ...it, parentKpiRef: null } : it)),
          };
        }),
      };
    });
    showToast(`Removed Goal ${kpiItem.code}.`);
  };

  // Alignment Tree structure
  const renderTree = () => {
    interface Node {
      ownerType: OrgLevel;
      owner: BaseOrgUnit;
      rec: QuarterlyKpiRecord;
      k: QuarterlyKpiItem;
      act: number | null;
      st: { rag: GoalRagScore; label: string } | null;
    }
    const nodesById = new Map<string, Node>();
    const childMap = new Map<string, Node[]>();
    const roots: Node[] = [];
    const orphans: Node[] = [];

    allTargets.forEach(({ ownerType, owner }) => {
      const rec = ensureKpiRecord(state, ownerType, owner.id, state.activeQuarter);
      rec.items.forEach((k) => {
        const act = isFutureQuarter ? null : getResultKpiActual(state, ownerType, owner.id, state.activeQuarter, k);
        const activeWork = !isFutureQuarter && hasActiveWorkForGoal(state, ownerType, owner.id, k.code);
        const st = !isFutureQuarter && act !== null ? evaluateGoalStatus(act, k, activeWork) : null;
        nodesById.set(k.id, { ownerType, owner, rec, k, act, st });
      });
    });

    nodesById.forEach((node) => {
      if (node.ownerType === 'portfolio') roots.push(node);
      else if (node.k.parentKpiRef && nodesById.has(node.k.parentKpiRef)) {
        if (!childMap.has(node.k.parentKpiRef)) childMap.set(node.k.parentKpiRef, []);
        childMap.get(node.k.parentKpiRef)!.push(node);
      } else {
        orphans.push(node);
      }
    });

    const renderBranch = (node: Node, depth: number): React.ReactNode => {
      const kids = childMap.get(node.k.id) || [];
      const wmRes = resolveKpiWorkMix(state, node.k.id);
      return (
        <React.Fragment key={node.k.id}>
          <div style={{ marginLeft: depth * 24, padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 3, marginBottom: 6, background: depth === 0 ? 'var(--row-pf-bg)' : 'var(--surface)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <LevelTag level={node.ownerType} />
                <strong>{node.owner.name}</strong>
                <span className="badge badge-standard">{node.k.code}</span>
                <span>{node.k.name}</span>
                {wmRes.category && (
                  <span
                    className={`badge ${wmRes.category.badgeClass || 'badge-standard'}`}
                    title={wmRes.inherited ? `Inherited from Goal ${wmRes.sourceKpiCode}` : 'Assigned directly'}
                  >
                    {wmRes.category.icon} {wmRes.category.label}
                  </span>
                )}
                <OkrDocLink docUrl={node.k.docUrl} />
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {isFutureQuarter ? (
                  <span className="badge badge-standard">Planned</span>
                ) : node.st ? (
                  <RagBadge rag={node.st.rag} label={`${formatKpiVal(node.act, node.k.unit)} · ${node.st.label}`} />
                ) : (
                  <span className="badge badge-standard">Unmeasured</span>
                )}
              </div>
            </div>
          </div>
          {kids.map((c) => renderBranch(c, depth + 1))}
        </React.Fragment>
      );
    };

    return (
      <div className="stack">
        {orphans.length > 0 ? (
          <div className="card" style={{ borderLeft: '4px solid var(--amber)', background: 'var(--amber-bg)' }}>
            <h2 className="card-title">⚠️ Unmapped / Orphan Goals ({orphans.length})</h2>
            <div className="stack" style={{ gap: 6 }}>
              {orphans.map((o) => {
                const parentOpts = getParentKpiOptions(state, o.ownerType, o.owner.id, state.activeQuarter);
                return (
                  <div key={o.k.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 3 }}>
                    <span><LevelTag level={o.ownerType} /> <strong>{o.owner.name}</strong> · {o.k.code} {o.k.name}</span>
                    <select
                      value=""
                      onChange={(e) => updateKpiField(o.ownerType, o.owner.id, o.k.code, 'parentKpiRef', e.target.value || null)}
                    >
                      <option value="">— Map to Parent Goal —</option>
                      {parentOpts.map((p) => (
                        <option key={p.id} value={p.id}>↑ {p.ownerName}: {p.code}</option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="card" style={{ borderLeft: '4px solid var(--green)' }}>
            <strong style={{ color: 'var(--green-text)' }}>✓ 100% Vertical Alignment</strong>
          </div>
        )}
        {!state.kpiOnlyOrphans && (
          <div className="card">
            <h2 className="card-title">🌳 Goal Alignment Cascade — {state.activeQuarter}</h2>
            {roots.map((r) => renderBranch(r, 0))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="goals" /></div>
          <h1 className="page-title">
            Quarterly Goals &amp; Alignment — {state.activeQuarter}{' '}
            {isFutureQuarter && <span className="badge badge-custom">Future Planning</span>}
          </h1>
          <p className="page-desc">
            Configure quarterly Goal targets across the current quarter and up to 5 quarters in advance with vertical parent Goal alignment.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label htmlFor="planningQuarterSelect" style={{ fontSize: 11.5, fontWeight: 700 }}>Planning Quarter:</label>
          <select
            id="planningQuarterSelect"
            aria-label="Planning Quarter"
            value={state.activeQuarter}
            onChange={(e) => updateState((p) => ({ ...p, activeQuarter: e.target.value }))}
          >
            {QUARTERS.map((q, idx) => (
              <option key={q} value={q}>
                {q}{idx === 0 ? ' (Current)' : ` (+${idx}Q)`}
              </option>
            ))}
          </select>
          {!isFutureQuarter && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigateTo('results_healthcheck')}>
              📊 Capture Actuals →
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const csv = exportQuarterlyGoalsCsv(state, state.activeQuarter);
              const fname = `pdlc-quarterly-goals-${state.activeQuarter.replace(/\s+/g, '-')}.csv`;
              downloadCsvFile(csv, fname);
              showToast(`Exported Quarterly Goals CSV template: ${fname}`);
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
                section: 'goals',
                context: { quarter: state.activeQuarter },
              })
            }
          >
            📥 Import CSV
          </button>
        </div>
      </div>

      {/* Configurable Work Mix Categories Card */}
      <div className="card" data-testid="work-mix-config-card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          <div>
            <strong style={{ fontSize: 13 }}>⚖️ Configurable Work Mix Categories</strong>
            <div style={{ fontSize: 11.5, color: 'var(--text-soft)' }}>
              Assign categories once at the <strong>Portfolio Goal</strong> or <strong>Portfolio Epic</strong> level — child Goals and Deliverables inherit automatically (Primary Goal takes precedence over Portfolio Epic).
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-xs" onClick={resetWorkMixCategories}>
            ↺ Reset Defaults
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
          {workMixCats.map((cat) => (
            <div
              key={cat.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: '3px 6px',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                background: 'var(--bg-canvas)',
              }}
            >
              <span>{cat.icon}</span>
              <input
                type="text"
                aria-label={`Category label ${cat.id}`}
                value={cat.label}
                onChange={(e) => renameWorkMixCategory(cat.id, e.target.value)}
                style={{ width: 115, padding: '2px 5px', fontSize: 12 }}
              />
              {workMixCats.length > 1 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  title={`Remove ${cat.label}`}
                  onClick={() => removeWorkMixCategory(cat.id)}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            aria-label="New category icon"
            value={newCatIcon}
            onChange={(e) => setNewCatIcon(e.target.value)}
            style={{ width: 46, textAlign: 'center', fontSize: 12 }}
            placeholder="🏷️"
          />
          <input
            type="text"
            aria-label="New Work Mix Category Name"
            value={newCatLabel}
            onChange={(e) => setNewCatLabel(e.target.value)}
            style={{ width: 210, fontSize: 12 }}
            placeholder="e.g., Regulatory / Compliance"
          />
          <button type="button" className="btn btn-secondary btn-xs" onClick={addWorkMixCategory}>
            + Add Category
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="seg">
            <button type="button" className={state.kpiViewMode === 'table' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, kpiViewMode: 'table' }))}>
              📋 Team Tables
            </button>
            <button type="button" className={state.kpiViewMode === 'tree' ? 'active' : ''} onClick={() => updateState((p) => ({ ...p, kpiViewMode: 'tree' }))}>
              🌳 Alignment Tree
            </button>
          </div>
          <button type="button" className={`btn ${state.kpiOnlyOrphans ? 'btn-primary' : 'btn-secondary'} btn-sm`} onClick={() => updateState((p) => ({ ...p, kpiOnlyOrphans: !p.kpiOnlyOrphans }))}>
            ⚠️ Orphan Goals ({orphanCount})
          </button>
        </div>
      </div>

      {state.kpiViewMode === 'tree' ? (
        renderTree()
      ) : (
        <div className="stack">
          {visibleTargets.map(({ ownerType, owner }) => {
            const rec = ensureKpiRecord(state, ownerType, owner.id, state.activeQuarter);
            const parentOpts = getParentKpiOptions(state, ownerType, owner.id, state.activeQuarter);
            const items = state.kpiOnlyOrphans
              ? rec.items.filter((k) => ownerType !== 'portfolio' && (!k.parentKpiRef || !scopedKpiIds.has(k.parentKpiRef)))
              : rec.items;
            if (state.kpiOnlyOrphans && !items.length) return null;

            return (
              <div key={`${ownerType}_${owner.id}`} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <LevelTag level={ownerType} />
                    <strong>{owner.name}</strong>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => openDrawer({ type: 'add_okr', ownerType, ownerId: owner.id, quarter: state.activeQuarter })}
                  >
                    + Add Goal
                  </button>
                </div>

                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Goal</th>
                      <th>{ownerType !== 'portfolio' ? 'Maps to Parent Goal' : 'Child Alignment'}</th>
                      <th>Work Mix</th>
                      <th>Goal</th>
                      <th>Min Expected</th>
                      <th>{isFutureQuarter ? 'Quarter Status' : 'Current Actual'}</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((k, idx) => {
                      const isAuto = isAutoDerivedKpiCode(k.code);
                      const act = isFutureQuarter ? null : getResultKpiActual(state, ownerType, owner.id, state.activeQuarter, k);
                      const isOverride = !isFutureQuarter && isManualOverrideOnAutoKpi(state, ownerType, owner.id, state.activeQuarter, k);
                      const activeWork = !isFutureQuarter && hasActiveWorkForGoal(state, ownerType, owner.id, k.code);
                      const st = !isFutureQuarter && act !== null ? evaluateGoalStatus(act, k, activeWork) : null;
                      const children = getAlignedChildrenForKpi(state, k.id, state.activeQuarter);
                      const isOrphan = ownerType !== 'portfolio' && (!k.parentKpiRef || !scopedKpiIds.has(k.parentKpiRef));
                      const inheritedWm = k.parentKpiRef ? resolveKpiWorkMix(state, k.parentKpiRef) : null;
                      return (
                        <tr key={k.id}>
                          <td>
                            <strong>{k.name}</strong>{' '}
                            {isOrphan && <span className="badge rag-amber">Unmapped</span>}
                            <div style={{ fontSize: 11, color: 'var(--text-soft)', display: 'flex', gap: 6, marginTop: 2 }}>
                              <span>{k.code}</span>
                              <OkrDocLink docUrl={k.docUrl} />
                            </div>
                          </td>
                          <td>
                            {ownerType !== 'portfolio' ? (
                              <select
                                value={k.parentKpiRef || ''}
                                onChange={(e) => updateKpiField(ownerType, owner.id, k.code, 'parentKpiRef', e.target.value || null)}
                              >
                                <option value="">— Unmapped —</option>
                                {parentOpts.map((p) => (
                                  <option key={p.id} value={p.id}>↑ {p.ownerName}: {p.code}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="badge badge-custom">↓ {children.length} aligned child Goals</span>
                            )}
                          </td>
                          <td>
                            <select
                              aria-label={`Work Mix for ${k.code}`}
                              value={k.workMixId || ''}
                              onChange={(e) => updateKpiField(ownerType, owner.id, k.code, 'workMixId', e.target.value || null)}
                              style={{ maxWidth: 165 }}
                            >
                              <option value="">
                                {ownerType === 'portfolio'
                                  ? '— Unassigned —'
                                  : inheritedWm?.category
                                    ? `✨ Inherit (${inheritedWm.category.icon} ${inheritedWm.category.label})`
                                    : '✨ Inherit (Unclassified)'}
                              </option>
                              {workMixCats.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.icon} {cat.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              aria-label={`Goal target for ${k.code}`}
                              style={{ width: 72 }}
                              value={k.goal}
                              onChange={(e) => updateKpiField(ownerType, owner.id, k.code, 'goal', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              aria-label={`Minimum expected for ${k.code}`}
                              style={{ width: 72 }}
                              value={k.minExpected}
                              onChange={(e) => updateKpiField(ownerType, owner.id, k.code, 'minExpected', parseFloat(e.target.value) || 0)}
                            />
                          </td>
                          <td>
                            {isFutureQuarter ? (
                              '—'
                            ) : act !== null ? (
                              <>
                                <strong>{formatKpiVal(act, k.unit)}</strong>{' '}
                                {isAuto && (
                                  <span className={`badge ${isOverride ? 'rag-amber' : 'badge-standard'}`}>
                                    {isOverride ? '✎ Override' : '⚡ Live'}
                                  </span>
                                )}
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td>
                            {isFutureQuarter ? (
                              <span className="badge badge-standard">Planned</span>
                            ) : st ? (
                              <RagBadge rag={st.rag} label={st.label} />
                            ) : (
                              <span className="badge badge-standard">Unmeasured</span>
                            )}
                          </td>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              title="Edit methodology documentation URL"
                              onClick={() => openDrawer({ type: 'edit_okr_doc', recId: rec.id, idx })}
                            >
                              🔗✎
                            </button>
                            {!k.builtIn && (
                              <button
                                type="button"
                                data-testid={`delete-okr-${k.code}`}
                                className="btn btn-danger btn-xs"
                                style={{ marginLeft: 4 }}
                                title="Remove Goal"
                                onClick={() => deleteOkrItem(ownerType, owner.id, k)}
                              >
                                ✕
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
