import React from 'react';
import type { WorkItem } from '@/types/pdlc';
import { useApp } from '@/state/AppContext';
import { computeReachedRagDist, evaluateKpiStatus } from '@/domain/qualityModel';
import { getUnitsForLevel } from '@/domain/orgHelpers';
import { findKpiById, getTtmTteTargets } from '@/domain/kpiEngine';
import {
  computeWorkItemFlow,
  computeWorkMixAndOutcomeSummary,
  getScopedDeliveryWorkItemSet,
  getWorkItemCheckRatings,
  getWorkItemPortfolioId,
  scheduleStatusInfo,
} from '@/domain/workItemEngine';
import { downloadCsvFile, exportDeliverablesCsv } from '@/domain/configCsvEngine';
import {
  DeliveryLevelTag,
  LevelTag,
  OutcomeBadge,
  RagBadge,
  RagCompactBarCell,
  WorkMixBadge,
  WorkMixOutcomeStrip,
} from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const DeliverablesAdminView: React.FC = () => {
  const { state, updateState, openDrawer, deleteWorkItem, openDeliveryReviewForItem, showToast } = useApp();
  const scopedSet = getScopedDeliveryWorkItemSet(state);
  const visibleItems = state.workItems.filter((w) => scopedSet.has(w.id));

  const pfEpics = visibleItems.filter((w) => w.level === 'portfolio').length;
  const busEpics = visibleItems.filter((w) => w.level === 'lab').length;
  const caps = visibleItems.filter((w) => w.level === 'domain').length;
  const feats = visibleItems.filter((w) => w.level === 'squad').length;
  const deliveredCnt = visibleItems.filter((w) => !!w.resolutionDate).length;
  const inFlightCnt = visibleItems.length - deliveredCnt;
  const workMixSummary = computeWorkMixAndOutcomeSummary(state, visibleItems);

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

  const rows: React.ReactNode[] = [];

  const renderNode = (w: WorkItem, depth: number) => {
    const kids = childrenMap.get(w.id) || [];
    const isOpen = !!state.expandedReviewNodes[w.id];
    const flow = computeWorkItemFlow(w);
    const kpi = getTtmTteTargets(state, w.level, w.unitId);
    const sch = scheduleStatusInfo(w);
    const unit = getUnitsForLevel(state, w.level).find((u) => u.id === w.unitId);
    const wiDist = computeReachedRagDist(w.level, getWorkItemCheckRatings(w), w.currentStage);
    const primKpi = findKpiById(state, w.primaryKpiId);

    rows.push(
      <tr key={w.id} className={w.level === 'portfolio' ? 'row-lab' : w.level === 'lab' ? 'row-domain' : 'row-squad'}>
        <td className={`indent-${Math.min(4, depth)}`}>
          {kids.length > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() =>
                updateState((p) => ({
                  ...p,
                  expandedReviewNodes: { ...p.expandedReviewNodes, [w.id]: !p.expandedReviewNodes[w.id] },
                }))
              }
            >
              {isOpen ? '▼' : '▶'}
            </button>
          )}{' '}
          <DeliveryLevelTag level={w.level} /> <code>{w.key}</code>{' '}
          <strong style={{ cursor: 'pointer' }} onClick={() => openDrawer({ type: 'work_item_edit', itemId: w.id })}>
            {w.title}
          </strong>{' '}
          <WorkMixBadge item={w} />
          <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>
            Owning Team: {unit?.name || '—'} · Stage: {w.currentStage.toUpperCase().replace('_', ' ')}
          </div>
        </td>
        <td>
          {primKpi ? (
            <span className="badge badge-approved" title={primKpi.name}>
              ★ {primKpi.code}
            </span>
          ) : (
            <span style={{ fontSize: 11.5, color: 'var(--text-soft)' }}>—</span>
          )}
        </td>
        <td>
          <div style={{ fontSize: 11.5 }}>
            Due: {w.dueDate || '—'} · Delivered: {w.resolutionDate || 'In Flight'}
          </div>
          <RagBadge rag={sch.rag} label={sch.label} />
        </td>
        <td>
          <RagBadge rag={evaluateKpiStatus(flow.tte, kpi.tte).rag} label={`TTE ${flow.tte}d`} />{' '}
          <RagBadge rag={evaluateKpiStatus(flow.ttm, kpi.ttm).rag} label={`TTM ${flow.ttm}d`} />
        </td>
        <td>
          <RagCompactBarCell dist={wiDist} />
        </td>
        <td>
          <OutcomeBadge rating={w.outcomeRating} />
        </td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              data-testid={`edit-wi-${w.key}`}
              className="btn btn-secondary btn-xs"
              title="Edit deliverable"
              onClick={() => openDrawer({ type: 'work_item_edit', itemId: w.id })}
            >
              ✎ Edit
            </button>
            <button
              type="button"
              data-testid={`delete-wi-${w.key}`}
              className="btn btn-danger btn-xs"
              title="Delete deliverable"
              onClick={() => {
                if (typeof window.confirm === 'function' && !window.confirm(`Delete deliverable ${w.key} — "${w.title}"?`)) {
                  return;
                }
                deleteWorkItem(w.id);
              }}
            >
              🗑️
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              title="Inspect in Delivery Reviews"
              onClick={() => openDeliveryReviewForItem(w.id)}
            >
              Inspect ↗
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
    const pfOpen = !!state.expandedReviewNodes[pfKey];
    rows.push(
      <tr key={pfKey} className="row-portfolio">
        <td colSpan={7}>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() =>
              updateState((p) => ({
                ...p,
                expandedReviewNodes: { ...p.expandedReviewNodes, [pfKey]: !p.expandedReviewNodes[pfKey] },
              }))
            }
          >
            {pfOpen ? '▼' : '▶'}
          </button>{' '}
          <LevelTag level="portfolio" /> <strong>{pf.name}</strong>
        </td>
      </tr>
    );
    if (pfOpen) pfTop.forEach((w) => renderNode(w, 1));
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}>
            <MetricPillarPill pillar="delivery" />
          </div>
          <h1 className="page-title">Deliverables &amp; Jira Import</h1>
          <p className="page-desc">
            Create, edit, delete, and bulk-import deliverables from Jira CSV exports across the 4-tier delivery hierarchy (
            <strong>Portfolio Epic › Business Epic › Capability › Feature</strong>). Changes propagate immediately to{' '}
            <strong>Delivery Reviews</strong>, <strong>Delivery Healthcheck</strong>, <strong>Ways of Working Improvement</strong>, and{' '}
            <strong>Quarterly Business Review</strong>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll}>
            Collapse All
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll}>
            Expand All
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const csv = exportDeliverablesCsv(state, true);
              downloadCsvFile(csv, 'pdlc-deliverables-template.csv');
              showToast('Exported current deliverables as CSV template.');
            }}
          >
            📤 Export CSV
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openDrawer({ type: 'jira_csv_import' })}
          >
            📥 Import Jira CSV
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => openDrawer({ type: 'work_item_edit', itemId: null })}
          >
            + New Deliverable
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">Deliverables in Scope</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{visibleItems.length}</span>
              <span className="badge badge-standard">In Scope</span>
            </span>
          </div>
          <div className="kpi-meta">
            {pfEpics} Portfolio Epics · {busEpics} Business Epics · {caps} Capabilities · {feats} Features
          </div>
        </div>
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">Delivered (Resolution Date Set)</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{deliveredCnt}</span>
              <RagBadge rag="green" label="Delivered" />
            </span>
          </div>
          <div className="kpi-meta">Plotted on Trends &amp; QBR Section 02</div>
        </div>
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">In Flight</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{inFlightCnt}</span>
              <RagBadge rag={inFlightCnt > 0 ? 'amber' : 'green'} label="Active" />
            </span>
          </div>
          <div className="kpi-meta">Open deliverables awaiting Resolution Date</div>
        </div>
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">Bulk Ingestion</div>
          </div>
          <div style={{ margin: '8px 0 4px', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => {
                const csv = exportDeliverablesCsv(state, true);
                downloadCsvFile(csv, 'pdlc-deliverables-template.csv');
                showToast('Exported current deliverables as CSV template.');
              }}
            >
              📤 Export CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => openDrawer({ type: 'jira_csv_import' })}
            >
              📥 Import Jira CSV
            </button>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => openDrawer({ type: 'work_item_edit', itemId: null })}
            >
              + New Deliverable
            </button>
          </div>
          <div className="kpi-meta">RFC-4180 CSV parser with column mapping &amp; 1-N parent linking</div>
        </div>
      </div>

      <WorkMixOutcomeStrip
        summary={workMixSummary}
        title="⚖️ Outcome Hit-Rate & Work Mix Balance"
      />

      <div className="card metric-section-delivery" style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th rowSpan={2} style={{ minWidth: 300, verticalAlign: 'bottom' }}>
                Delivered Item Hierarchy ({visibleItems.length})
              </th>
              <th className="th-group-goals">🎯 Goals</th>
              <th colSpan={2} className="th-group-delivery">
                📦 Delivery Metrics
              </th>
              <th className="th-group-wow">🧭 WoW</th>
              <th className="th-group-goals">🎯 Outcome</th>
              <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>
                Manage
              </th>
            </tr>
            <tr>
              <th className="th-sub-goals">Primary Goal</th>
              <th className="th-sub-delivery">Schedule</th>
              <th className="th-sub-delivery">Flow</th>
              <th className="th-sub-wow">Stage RAG</th>
              <th className="th-sub-goals">Outcome</th>
            </tr>
          </thead>
          <tbody>
            {rows.length ? (
              rows
            ) : (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-soft)', padding: 24 }}>
                  No deliverables match the current scope. Click <strong>+ New Deliverable</strong> or{' '}
                  <strong>📥 Import Jira CSV</strong> to add items.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
