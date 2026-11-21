import React from 'react';
import type { WorkItem } from '@/types/pdlc';
import { STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { computeStageRagMap, evaluateKpiStatus, getStageIndex } from '@/domain/qualityModel';
import { getUnitsForLevel } from '@/domain/orgHelpers';
import { findKpiById, getTtmTteTargets } from '@/domain/kpiEngine';
import {
  computeItemStageDiagnostic,
  computeStageCausalityDiagnostics,
  computeWorkItemFlow,
  computeWorkMixAndOutcomeSummary,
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
  WorkMixBadge,
  WorkMixOutcomeStrip,
} from '@/components/common/Badges';
import { MetricLegendBar, MetricPillarPill } from '@/components/ui/MetricPillar';
import { computeReachedRagDist } from '@/domain/qualityModel';

export const DeliveryReviewsView: React.FC = () => {
  const { state, updateState, promoteLessonToAction, openLessonInConfigWow } = useApp();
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
    const wiDist = computeReachedRagDist(w.level, getWorkItemCheckRatings(w), w.currentStage);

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
          </strong>{' '}
          <WorkMixBadge item={w} />
          <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>Owning Team: {unit?.name || '—'}</div>
        </td>
        <td>
          <div style={{ fontSize: 11.5 }}>Due: {w.dueDate || '—'} · Delivered: {w.resolutionDate || 'In Flight'}</div>
          <RagBadge rag={sch.rag} label={sch.label} />
        </td>
        <td>
          <RagBadge rag={evaluateKpiStatus(flow.tte, kpi.tte).rag} label={`TTE ${flow.tte}d`} />{' '}
          <RagBadge rag={evaluateKpiStatus(flow.ttm, kpi.ttm).rag} label={`TTM ${flow.ttm}d`} />
        </td>
        <td><RagCompactBarCell dist={wiDist} /></td>
        <td><OutcomeBadge rating={w.outcomeRating} /></td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <button
            type="button"
            className={`btn ${item?.id === w.id ? 'btn-primary' : 'btn-secondary'} btn-xs`}
            onClick={() => updateState((p) => ({ ...p, selectedWorkItemId: w.id }))}
          >
            Inspect
          </button>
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
        <td colSpan={6}>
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
  const scopeCausality = computeStageCausalityDiagnostics(state, rawScoped);
  const scopeWorkMix = computeWorkMixAndOutcomeSummary(state, rawScoped);
  const itemDiag = item ? computeItemStageDiagnostic(state, item) : null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Delivery Reviews (Portfolio › Portfolio Epic › Business Epic › Capability › Feature)</h1>
          <p className="page-desc">
            Read-first review of delivered and in-flight work items, Goal alignment, stage RAG quality, outcomes, and lessons learnt. To create, edit, delete, or import Jira CSV deliverables, use <strong>Configure &amp; Govern › Deliverables &amp; Jira Import</strong>.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll}>Collapse All</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll}>Expand All</button>
        </div>
      </div>

      <MetricLegendBar pillars={['delivery', 'wow', 'goals']} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>Quick Filter:</span>
        <button type="button" className={`btn ${f === 'all' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'all' }))}>All ({rawScoped.length})</button>
        <button type="button" className={`btn ${f === 'in_flight' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'in_flight' }))}>⏳ In Flight ({inFlightCnt})</button>
        <button type="button" className={`btn ${f === 'at_risk' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'at_risk' }))}>⚠️ At Risk / Late ({atRiskCnt})</button>
        <button type="button" className={`btn ${f === 'missing_outcome' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, deliveryReviewFilter: 'missing_outcome' }))}>📝 Missing Outcome ({missingOutCnt})</button>
      </div>

      <WorkMixOutcomeStrip
        summary={scopeWorkMix}
        title="⚖️ Outcome Hit-Rate & Work Mix Balance (Scoped Deliverables)"
      />

      {/* Stage-to-Outcome & Stage-to-TTM Causality Diagnostic Callouts */}
      <div className="card metric-section-wow" data-testid="stage-causality-callout" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <MetricPillarPill pillar="wow" />
            <MetricPillarPill pillar="delivery" />
            <MetricPillarPill pillar="goals" />
            <h3 className="card-title" style={{ margin: 0 }}>
              🔬 Stage-to-Outcome &amp; Stage-to-TTM Causality Diagnostics
            </h3>
          </div>
          <span className="badge badge-standard">{scopeCausality.sampleCount} scoped deliverables analyzed</span>
        </div>
        <div className="two-col">
          <div className="sop-box" data-testid="diagnostic-ideate-outcome" style={{ borderLeft: '4px solid var(--pillar-goals)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <strong style={{ fontSize: 12.5 }}>💡 IDEATE Quality → Outcome Success</strong>
              <RagBadge
                rag={
                  scopeCausality.ideateToOutcome.greenIdeateHitRatePct >=
                  scopeCausality.ideateToOutcome.weakIdeateHitRatePct
                    ? 'green'
                    : 'amber'
                }
                label={`${scopeCausality.ideateToOutcome.greenIdeateHitRatePct}% vs ${scopeCausality.ideateToOutcome.weakIdeateHitRatePct}% Hit-Rate`}
              />
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-muted)' }}>
              Deliverables with <strong>Green IDEATE</strong> quality achieved <strong>Met / Exceeded</strong> outcomes{' '}
              <strong>{scopeCausality.ideateToOutcome.greenIdeateHitRatePct}%</strong> of the time (
              {scopeCausality.ideateToOutcome.greenIdeateSuccess}/{scopeCausality.ideateToOutcome.greenIdeateTotal}, avg TTE{' '}
              {scopeCausality.ideateToOutcome.greenIdeateAvgTte}d), compared to{' '}
              <strong>{scopeCausality.ideateToOutcome.weakIdeateHitRatePct}%</strong> (
              {scopeCausality.ideateToOutcome.weakIdeateSuccess}/{scopeCausality.ideateToOutcome.weakIdeateTotal}, avg TTE{' '}
              {scopeCausality.ideateToOutcome.weakIdeateAvgTte}d) when IDEATE was Amber/Red.
            </div>
          </div>
          <div className="sop-box" data-testid="diagnostic-ready-ttm" style={{ borderLeft: '4px solid var(--pillar-delivery)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <strong style={{ fontSize: 12.5 }}>⚡ READY + IN PROGRESS Quality → TTM Speed</strong>
              <RagBadge
                rag={
                  scopeCausality.execToTtm.greenExecAvgTtm <= scopeCausality.execToTtm.weakExecAvgTtm ||
                  !scopeCausality.execToTtm.weakExecTotal
                    ? 'green'
                    : 'amber'
                }
                label={`${scopeCausality.execToTtm.greenExecAvgTtm}d vs ${scopeCausality.execToTtm.weakExecAvgTtm}d Avg TTM`}
              />
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-muted)' }}>
              Deliverables with <strong>Green READY &amp; IN PROGRESS</strong> averaged{' '}
              <strong>{scopeCausality.execToTtm.greenExecAvgTtm}d TTM</strong> (
              {scopeCausality.execToTtm.greenExecOnTimePct}% on-time across {scopeCausality.execToTtm.greenExecTotal} items) vs.{' '}
              <strong>{scopeCausality.execToTtm.weakExecAvgTtm}d TTM</strong> (
              {scopeCausality.execToTtm.weakExecOnTimePct}% on-time across {scopeCausality.execToTtm.weakExecTotal} items) with
              Amber/Red execution
              {scopeCausality.execToTtm.ttmSavedDays > 0 && (
                <>
                  {' '}
                  — <strong>{scopeCausality.execToTtm.ttmSavedDays}d faster TTM</strong>
                </>
              )}
              .
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ overflowX: 'auto', marginBottom: 16 }}>
        <table className="data-table">
          <thead>
            <tr>
              <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Delivered Item Hierarchy</th>
              <th colSpan={2} className="th-group-delivery">📦 Delivery Metrics</th>
              <th className="th-group-wow">🧭 WoW Metric</th>
              <th className="th-group-goals">🎯 Goals / Outcome</th>
              <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Inspect</th>
            </tr>
            <tr>
              <th className="th-sub-delivery">Schedule</th>
              <th className="th-sub-delivery">Flow</th>
              <th className="th-sub-wow">Stage Quality</th>
              <th className="th-sub-goals">Outcome</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      </div>

      {item && itemSmap && (
        <div className="card metric-section-delivery" id="selectedWorkItemDetail">
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
            <MetricPillarPill pillar="delivery" />
            <DeliveryLevelTag level={item.level} />
            <code>{item.key}</code>
            <span className="badge badge-approved">{item.currentStage.toUpperCase().replace('_', ' ')}</span>
            <WorkMixBadge item={item} />
            <OutcomeBadge rating={item.outcomeRating} />
            <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>Owning Team: <strong>{itemUnit?.name}</strong></span>
          </div>
          <h2 style={{ margin: '0 0 10px' }}>{item.title}</h2>
          <div style={{ fontSize: 12, marginBottom: 12 }}>
            <strong>Primary Goal:</strong> {primKpi ? `${primKpi.code} · ${primKpi.name}` : '—'}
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

          {itemDiag && (
            <div className="two-col" data-testid="item-stage-diagnostic" style={{ marginBottom: 12 }}>
              <div className="sop-box" style={{ borderLeft: '4px solid var(--pillar-goals)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <h4 style={{ margin: 0 }}>💡 IDEATE → Outcome Diagnostic</h4>
                  <RagBadge rag={itemDiag.ideateSignal} label={`IDEATE ${itemDiag.ideateDist.greenPct}% Green`} />
                </div>
                <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>{itemDiag.ideateCausalNote}</p>
              </div>
              <div className="sop-box" style={{ borderLeft: '4px solid var(--pillar-delivery)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <h4 style={{ margin: 0 }}>⚡ READY + IN PROGRESS → TTM Diagnostic</h4>
                  <RagBadge rag={itemDiag.ttmSignal} label={`TTM ${itemDiag.ttm}d`} />
                </div>
                <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>{itemDiag.ttmCausalNote}</p>
              </div>
            </div>
          )}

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
