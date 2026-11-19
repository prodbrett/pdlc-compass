import React from 'react';
import type { WorkItem } from '@/types/pdlc';
import { STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { computeStageRagMap, evaluateKpiStatus, getStageIndex } from '@/domain/qualityModel';
import { getUnitsForLevel } from '@/domain/orgHelpers';
import { findKpiById, getTtmTteTargets } from '@/domain/kpiEngine';
import {
  computeWorkItemFlow,
  getScopedDeliveryWorkItemSet,
  getWorkItemCheckRatings,
  getWorkItemPortfolioId,
  matchesDeliveryReviewFilter,
  scheduleStatusInfo,
} from '@/domain/workItemEngine';
import {
  DeliveryLevelTag,
  LevelTag,
  OutcomeBadge,
  RagBadge,
  RagCompactBarCell,
} from '@/components/common/Badges';

export const DeliveryReviewsView: React.FC = () => {
  const { state, updateState, promoteLessonToAction, openLessonInConfigWow, openDrawer, deleteWorkItem } = useApp();
  const scopedSet = getScopedDeliveryWorkItemSet(state);
  const rawScoped = state.workItems.filter((w) => scopedSet.has(w.id));
  const f = state.deliveryReviewFilter;

  const inFlightCnt = rawScoped.filter((w) => matchesDeliveryReviewFilter(w, 'in_flight')).length;
  const atRiskCnt = rawScoped.filter((w) => matchesDeliveryReviewFilter(w, 'at_risk')).length;
  const missingOutCnt = rawScoped.filter((w) => matchesDeliveryReviewFilter(w, 'missing_outcome')).length;

  let visibleItems = rawScoped;
  if (f !== 'all') {
    const rawById = new Map(rawScoped.map((w) => [w.id, w]));
    const keep = new Set<string>();
    rawScoped.forEach((w) => {
      if (matchesDeliveryReviewFilter(w, f)) {
        let cur: WorkItem | undefined = w;
        while (cur) {
          keep.add(cur.id);
          cur = cur.parentWorkItemId ? rawById.get(cur.parentWorkItemId) : undefined;
        }
      }
    });
    visibleItems = rawScoped.filter((w) => keep.has(w.id));
  }

  const byId = new Map(visibleItems.map((w) => [w.id, w]));
  const childrenMap = new Map<string, WorkItem[]>();
  visibleItems.forEach((w) => {
    if (w.parentWorkItemId && byId.has(w.parentWorkItemId)) {
      if (!childrenMap.has(w.parentWorkItemId)) childrenMap.set(w.parentWorkItemId, []);
      childrenMap.get(w.parentWorkItemId)!.push(w);
    }
  });

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    state.portfolios.forEach((p) => (next[`pfnode_${p.id}`] = true));
    state.workItems.forEach((w) => (next[w.id] = true));
    updateState((prev) => ({ ...prev, expandedReviewNodes: next }));
  };
  const collapseAll = () => updateState((prev) => ({ ...prev, expandedReviewNodes: {} }));

  const item =
    visibleItems.find((w) => w.id === state.selectedWorkItemId && matchesDeliveryReviewFilter(w, f)) ||
    visibleItems.find((w) => matchesDeliveryReviewFilter(w, f)) ||
    visibleItems[0] ||
    null;

  const autoExpandDepth = f !== 'all' ? 4 : 0;
  const rows: React.ReactNode[] = [];

  const renderNode = (w: WorkItem, depth: number) => {
    const kids = childrenMap.get(w.id) || [];
    const isOpen = !!state.expandedReviewNodes[w.id] || depth < autoExpandDepth;
    const flow = computeWorkItemFlow(w);
    const kpi = getTtmTteTargets(state, w.level, w.unitId);
    const sch = scheduleStatusInfo(w);
    const unit = getUnitsForLevel(state, w.level).find((u) => u.id === w.unitId);

    rows.push(
      <tr key={w.id} className={w.level === 'portfolio' ? 'row-lab' : w.level === 'lab' ? 'row-domain' : 'row-squad'}>
        <td className={`indent-${Math.min(4, depth)}`}>
          {kids.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => updateState((p) => ({ ...p, expandedReviewNodes: { ...p.expandedReviewNodes, [w.id]: !p.expandedReviewNodes[w.id] } }))}
            >
              {isOpen ? '▼' : '▶'}
            </button>
          )}{' '}
          <DeliveryLevelTag level={w.level} /> <code>{w.key}</code>{' '}
          <strong style={{ cursor: 'pointer' }} onClick={() => updateState((p) => ({ ...p, selectedWorkItemId: w.id }))}>
            {w.title}
          </strong>
          <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>Owning Team: {unit?.name || '—'}</div>
        </td>
        <td>
          <div style={{ fontSize: 11.5 }}>Due: {w.dueDate || '—'} · Resolved: {w.resolutionDate || 'In Flight'}</div>
          <RagBadge rag={sch.rag} label={sch.label} />
        </td>
        <td>
          <RagBadge rag={evaluateKpiStatus(flow.tte, kpi.tte).rag} label={`TTE ${flow.tte}d`} />{' '}
          <RagBadge rag={evaluateKpiStatus(flow.ttm, kpi.ttm).rag} label={`TTM ${flow.ttm}d`} />
        </td>
        <td><OutcomeBadge rating={w.outcomeRating} /></td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`btn ${item?.id === w.id ? 'btn-primary' : 'btn-secondary'} btn-xs`}
              onClick={() => updateState((p) => ({ ...p, selectedWorkItemId: w.id }))}
            >
              Inspect
            </button>
            <button
              type="button"
              data-testid={`edit-wi-${w.key}`}
              className="btn btn-secondary btn-xs"
              title="Edit deliverable"
              onClick={() => openDrawer({ type: 'work_item_edit', itemId: w.id })}
            >
              ✎
            </button>
            <button
              type="button"
              data-testid={`delete-wi-${w.key}`}
              className="btn btn-danger btn-xs"
              title="Delete deliverable"
              onClick={() => {
                if (typeof window.confirm === 'function' && !window.confirm(`Delete deliverable ${w.key} — "${w.title}"?`)) return;
                deleteWorkItem(w.id);
              }}
            >
              🗑️
            </button>
          </div>
        </td>
      </tr>
    );

    if (isOpen) kids.forEach((c) => renderNode(c, depth + 1));
  };

  state.portfolios.forEach((pf) => {
    const pfTop = visibleItems.filter(
      (w) => getWorkItemPortfolioId(state, w) === pf.id && (!w.parentWorkItemId || !byId.has(w.parentWorkItemId))
    );
    if (!pfTop.length) return;
    const pfKey = `pfnode_${pf.id}`;
    const pfOpen = !!state.expandedReviewNodes[pfKey] || autoExpandDepth >= 1;
    rows.push(
      <tr key={pfKey} className="row-portfolio">
        <td colSpan={5}>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => updateState((p) => ({ ...p, expandedReviewNodes: { ...p.expandedReviewNodes, [pfKey]: !p.expandedReviewNodes[pfKey] } }))}
          >
            {pfOpen ? '▼' : '▶'}
          </button>{' '}
          <LevelTag level="portfolio" /> <strong>{pf.name}</strong>
        </td>
      </tr>
    );
    if (pfOpen) pfTop.forEach((w) => renderNode(w, 1));
  });

  const itemUnit = item ? getUnitsForLevel(state, item.level).find((u) => u.id === item.unitId) : null;
  const itemSmap = item ? computeStageRagMap(item.level, getWorkItemCheckRatings(item)) : null;
  const maxIdx = item ? getStageIndex(item.currentStage) : 0;
  const primKpi = item ? findKpiById(state, item.primaryKpiId) : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Delivery Reviews (Portfolio › Portfolio Epic › Business Epic › Capability › Feature)</h1>
          <p className="page-desc">
            Inspect delivered and in-flight work items, OKR alignment, stage RAG quality, outcomes, and lessons learnt.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll}>Collapse All</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll}>Expand All</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDrawer({ type: 'jira_csv_import' })}>📥 Import Jira CSV</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openDrawer({ type: 'work_item_edit', itemId: null })}>+ New Deliverable</button>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>Quick Filter:</span>
        <button type="button" className={`btn ${f === 'all' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'all' }))}>All ({rawScoped.length})</button>
        <button type="button" className={`btn ${f === 'in_flight' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'in_flight' }))}>⏳ In Flight ({inFlightCnt})</button>
        <button type="button" className={`btn ${f === 'at_risk' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'at_risk' }))}>⚠️ At Risk / Late ({atRiskCnt})</button>
        <button type="button" className={`btn ${f === 'missing_outcome' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'missing_outcome' }))}>📝 Missing Outcome ({missingOutCnt})</button>
      </div>

      <div className="card" style={{ overflowX: 'auto', marginBottom: 16 }}>
        <table className="data-table">
          <thead><tr><th>Delivered Item Hierarchy</th><th>Schedule</th><th>Flow</th><th>Outcome</th><th>Inspect</th></tr></thead>
          <tbody>{rows}</tbody>
        </table>
      </div>

      {item && itemSmap && (
        <div className="card" id="selectedWorkItemDetail">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <DeliveryLevelTag level={item.level} />
            <code>{item.key}</code>
            <span className="badge badge-approved">{item.currentStage.toUpperCase().replace('_', ' ')}</span>
            <OutcomeBadge rating={item.outcomeRating} />
            <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>Owning Team: <strong>{itemUnit?.name}</strong></span>
          </div>
          <h2 style={{ margin: '0 0 10px' }}>{item.title}</h2>
          <div style={{ fontSize: 12, marginBottom: 12 }}>
            <strong>Primary OKR:</strong> {primKpi ? `${primKpi.code} · ${primKpi.name}` : '—'}
          </div>

          <div className="pipeline" style={{ marginBottom: 14 }}>
            {STAGES.map((st, idx) => {
              const reached = idx <= maxIdx;
              return (
                <div key={st.id} className="pipe-stage" style={reached ? undefined : { opacity: 0.55, borderStyle: 'dashed' }}>
                  <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 5 }}>{st.code}</div>
                  {reached ? <RagCompactBarCell dist={itemSmap[st.id]} /> : <span className="badge badge-standard">🔒 Upcoming</span>}
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 4 }}>{reached ? `${item.durations[st.id]}d` : '—'}</div>
                </div>
              );
            })}
          </div>

          <div className="two-col">
            <div className="sop-box">
              <h4>Measured Delivery Outcome</h4>
              <p style={{ margin: 0 }}>{item.outcome || 'No outcome recorded yet.'}</p>
            </div>
            <div className="sop-box" style={{ background: 'var(--violet-soft)', borderColor: 'var(--violet-bold)' }}>
              <h4 style={{ color: 'var(--violet)' }}>Lessons Learnt</h4>
              <p style={{ margin: 0 }}>{item.lessons || 'No lessons recorded yet.'}</p>
              {item.recommendedApproachChange && (
                <div style={{ marginTop: 8, paddingTop: 8, borderTop: '1px dashed var(--violet-bold)', fontSize: 12 }}>
                  <div><strong>Recommended Approach Update:</strong> {item.recommendedApproachChange}</div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                    <button type="button" className="btn btn-secondary btn-xs" onClick={() => promoteLessonToAction(item.id)}>
                      🎯 Create Improvement Action
                    </button>
                    <button type="button" className="btn btn-secondary btn-xs" onClick={() => openLessonInConfigWow(item.id)}>
                      🛠️ Update Ways of Working ↗
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
