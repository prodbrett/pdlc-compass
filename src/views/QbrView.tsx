import React from 'react';
import { RESULTS_QUARTERS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { buildQbrPresentationHtml, computeQbrData } from '@/domain/qbrEngine';
import { evaluateKpiStatus, formatKpiVal } from '@/domain/qualityModel';
import { getTtmTteTargets } from '@/domain/kpiEngine';
import { computeWorkItemFlow, scheduleStatusInfo } from '@/domain/workItemEngine';
import {
  DeliveryLevelTag,
  KpiRagValues,
  LevelTag,
  OkrAttainmentCounts,
  OutcomeBadge,
  RagBadge,
  RagCompactBarCell,
  RagDistLozenges,
  WorkMixBadge,
  WorkMixOutcomeStrip,
} from '@/components/common/Badges';
import { QbrOkrChart } from '@/components/charts/QbrOkrChart';
import { MetricLegendBar, MetricPillarPill } from '@/components/ui/MetricPillar';

export const QbrView: React.FC = () => {
  const { state, updateState, openDrawer, openDeliveryReviewForItem, isDarkTheme, showToast } = useApp();
  const qbr = computeQbrData(state, state.qbrQuarter);
  const curPt = qbr.trajectorySeries[3];
  const prevPt = qbr.trajectorySeries[2];
  const proj2Pt = qbr.trajectorySeries[5];
  const qoqDelta = curPt.green - prevPt.green;
  const projDelta = proj2Pt.green - curPt.green;

  const presentFullScreen = () => {
    const html = buildQbrPresentationHtml(state, qbr, isDarkTheme);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank');
    if (win) {
      showToast('Launched full-screen QBR presentation in a new tab (press F for Fullscreen).');
    } else {
      URL.revokeObjectURL(url);
      openDrawer({ type: 'qbr_preview', html });
    }
  };

  const exportDeck = () => {
    const html = buildQbrPresentationHtml(state, qbr, isDarkTheme);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PDLC-Compass-QBR-${qbr.quarter.replace(/\s+/g, '-')}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported full-screen presentation: PDLC-Compass-QBR-${qbr.quarter.replace(/\s+/g, '-')}.html`);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quarterly Business Review — {qbr.quarter}</h1>
          <p className="page-desc">
            Executive summary for <strong>{qbr.scopeName}</strong>: Goal counts, Business Epics delivered vs. due &amp;
            undelivered, and Ways of Working RAG counts &amp; percentages.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            aria-label="QBR Quarter"
            value={qbr.quarter}
            onChange={(e) => updateState((prev) => ({ ...prev, qbrQuarter: e.target.value }))}
          >
            {RESULTS_QUARTERS.map((rq, idx) => {
              const offset = idx - (RESULTS_QUARTERS.length - 1);
              return (
                <option key={rq} value={rq}>
                  {rq}{offset === 0 ? ' (Current)' : ` (${offset}Q)`}
                </option>
              );
            })}
          </select>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={presentFullScreen}
          >
            🖥️ Present Full-Screen
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportDeck}>
            📽️ Export Presentation (HTML)
          </button>
        </div>
      </div>

      <MetricLegendBar pillars={['goals', 'delivery', 'wow']} />

      {/* Executive Headline Strip */}
      <div className="kpi-grid">
        <div className="kpi-card metric-goals">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="goals" />
            <div className="kpi-label">Goal Attainment ({qbr.quarter})</div>
          </div>
          <OkrAttainmentCounts green={curPt.green} amber={curPt.amber} red={curPt.red} />
          <div className="kpi-meta">
            {curPt.total} measured Goals ({qbr.okrScopeLabel}) · {qoqDelta >= 0 ? '+' : ''}{qoqDelta} vs {prevPt.quarter}
          </div>
        </div>
        <div className="kpi-card metric-goals">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="goals" />
            <div className="kpi-label">2-Quarter Goal Projection ({qbr.projQuarters[1]})</div>
          </div>
          <OkrAttainmentCounts green={proj2Pt.green} amber={proj2Pt.amber} red={proj2Pt.red} />
          <div className="kpi-meta">
            Projected ({projDelta >= 0 ? '+' : ''}{projDelta} Goals Met/Exceeded vs {qbr.quarter})
          </div>
        </div>
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">Business Epics ({qbr.quarter})</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{qbr.completedBusEpics.length}</span>
              <RagBadge rag="green" label="Delivered" />
            </span>
            <span className="kpi-pair">
              <span>{qbr.dueUnresolvedBusEpics.length}</span>
              <RagBadge rag={qbr.dueUnresolvedBusEpics.length > 0 ? 'amber' : 'green'} label="Due · Undelivered" />
            </span>
          </div>
          <div className="kpi-meta">
            {qbr.completedBusEpics.length} delivered in {qbr.quarter} · {qbr.dueUnresolvedBusEpics.length} due without Resolution Date
          </div>
        </div>
        <div className="kpi-card metric-wow">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="wow" />
            <div className="kpi-label">Ways of Working Health ({qbr.quarter})</div>
          </div>
          <KpiRagValues dist={qbr.wowOverall} />
          <div className="kpi-meta">
            {qbr.wowOverall.green}G · {qbr.wowOverall.amber}A · {qbr.wowOverall.red}R ({qbr.wowOverall.total} Journey Lab checks across {qbr.wowOverall.labCount} Lab{qbr.wowOverall.labCount === 1 ? '' : 's'})
          </div>
        </div>
      </div>

      {/* Section 01: Goal Delivery */}
      <div className="card metric-section-goals" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
              <MetricPillarPill pillar="goals" />
              <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--pillar-goals-text)' }}>
                Section 01 · Strategic Goals
              </span>
            </div>
            <h2 className="card-title" style={{ fontSize: 17, margin: '2px 0 3px' }}>
              Goal Attainment Counts — 3-Quarter History, Current Quarter &amp; 2-Quarter Projection
            </h2>
            <p className="card-sub" style={{ margin: 0 }}>
              Headline cards, 6-quarter stacked chart, and scorecard table below all reconcile to the exact same{' '}
              <strong>{qbr.okrRows.length} Goals</strong> (<strong>{qbr.okrScopeLabel}</strong>).
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, fontSize: 11.5, color: 'var(--text-muted)', flexWrap: 'wrap', alignItems: 'center' }}>
            {qbr.canToggleExecOkrs && (
              <div className="seg" style={{ marginRight: 4 }} title="Choose whether QBR Goal totals, chart, and scorecard reflect Portfolio & Journey Lab Goals or all org levels">
                <button
                  type="button"
                  className={qbr.okrScopeMode === 'exec' ? 'active' : ''}
                  onClick={() => updateState((prev) => ({ ...prev, qbrOkrScope: 'exec' }))}
                >
                  Portfolio &amp; Lab Goals ({qbr.execOkrCount})
                </button>
                <button
                  type="button"
                  className={qbr.okrScopeMode === 'all' ? 'active' : ''}
                  onClick={() => updateState((prev) => ({ ...prev, qbrOkrScope: 'all' }))}
                >
                  All Org Levels ({qbr.allOkrCount})
                </button>
              </div>
            )}
            <RagBadge rag="green" label="Goals Met / Exceeded" />
            <RagBadge rag="amber" label="Minimums Met" />
            <RagBadge rag="red" label="Below Minimum" />
          </div>
        </div>

        <div className="chart-wrap" style={{ marginBottom: 16 }}>
          <QbrOkrChart qbr={qbr} dark={isDarkTheme} />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" data-testid="qbr-okr-scorecard">
            <thead>
              <tr>
                <th style={{ minWidth: 220 }}>Team &amp; Goal ({qbr.okrRows.length})</th>
                <th>Target (Goal / Min)</th>
                {qbr.histQuarters.slice(0, 3).map((qh) => (
                  <th key={qh} className="qbr-col-hist">{qh}</th>
                ))}
                <th className="qbr-col-current">{qbr.quarter} (Current)</th>
                {qbr.projQuarters.map((qp) => (
                  <th key={qp} className="qbr-col-proj">{qp} (Proj.)</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {qbr.okrRows.length ? (
                qbr.okrRows.map((row) => (
                  <tr key={`${row.ownerType}_${row.ownerId}_${row.code}`}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <LevelTag level={row.ownerType} />
                        <strong>{row.ownerName}</strong>
                      </div>
                      <div style={{ fontSize: 12, marginTop: 2, color: 'var(--text-muted)' }}>
                        {row.name}
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 11.5 }}>
                      <div>
                        <span style={{ color: 'var(--green-text)', fontWeight: 700 }}>Goal:</span>{' '}
                        {row.direction === 'lower' ? '≤' : '≥'}{formatKpiVal(row.goal, row.unit)}
                      </div>
                      <div>
                        <span style={{ color: 'var(--amber-text)', fontWeight: 700 }}>Min:</span>{' '}
                        {row.direction === 'lower' ? '≤' : '≥'}{formatKpiVal(row.minExpected, row.unit)}
                      </div>
                    </td>
                    {row.histVals.slice(0, 3).map((hv) => (
                      <td
                        key={hv.quarter}
                        className="qbr-col-hist"
                        style={{
                          fontFamily: 'var(--mono)',
                          fontSize: 12,
                          fontWeight: 600,
                          color:
                            hv.rag === 'green'
                              ? 'var(--green-text)'
                              : hv.rag === 'amber'
                                ? 'var(--amber-text)'
                                : hv.rag === 'red'
                                  ? 'var(--red-text)'
                                  : 'var(--text-soft)',
                        }}
                      >
                        {formatKpiVal(hv.val, row.unit)}
                      </td>
                    ))}
                    <td className="qbr-col-current">
                      <div style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 13, marginBottom: 3 }}>
                        {formatKpiVal(row.current.val, row.unit)}
                      </div>
                      {row.current.rag ? (
                        <RagBadge rag={row.current.rag} label={row.current.label} />
                      ) : (
                        <span className="badge badge-standard">Unmeasured</span>
                      )}
                    </td>
                    {row.projVals.map((pv) => (
                      <td key={pv.quarter} className="qbr-col-proj">
                        <div style={{ fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 12.5, marginBottom: 3 }}>
                          {formatKpiVal(pv.val, row.unit)}
                        </div>
                        {pv.rag ? (
                          <RagBadge rag={pv.rag} label={pv.label} />
                        ) : (
                          <span className="badge badge-standard">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-soft)', padding: 18 }}>
                    No Goals in current scope.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 02: Business Epics */}
      <div className="card metric-section-delivery" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
          <MetricPillarPill pillar="delivery" />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--pillar-delivery-text)' }}>
            Section 02 · Quarter Delivery Outcomes
          </span>
        </div>
        <h2 className="card-title">Business Epics in {qbr.quarter} — Delivered vs. Due &amp; Undelivered</h2>
        <div style={{ marginTop: 10 }}>
          <WorkMixOutcomeStrip
            summary={qbr.deliveryWorkMix}
            title={`⚖️ ${qbr.quarter} Business Epics — Outcome Hit-Rate & Work Mix`}
          />
        </div>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green-text)', margin: '10px 0 8px' }}>
          1. Delivered Business Epics — Resolution Date in {qbr.quarter} ({qbr.completedBusEpics.length})
        </div>
        {qbr.deliveryGroups.map((grp) => (
          <div key={grp.portfolio.id} style={{ border: '1px solid var(--border)', borderRadius: 4, marginBottom: 10, padding: 10 }}>
            <div style={{ marginBottom: 6 }}><LevelTag level="portfolio" /> <strong>{grp.portfolio.name}</strong></div>
            {grp.epics.map((peGrp) => (
              <div key={peGrp.portfolioEpic.id} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <DeliveryLevelTag level="portfolio" /> <span>{peGrp.portfolioEpic.title}</span>
                </div>
                <table className="data-table">
                  <thead><tr><th>Business Epic</th><th>Owning Lab</th><th>Delivered</th><th>Flow</th><th>Outcome</th></tr></thead>
                  <tbody>
                    {peGrp.businessEpics.map((be) => {
                      const lab = state.journeyLabs.find((l) => l.id === be.unitId);
                      const flow = computeWorkItemFlow(be);
                      const kpi = getTtmTteTargets(state, 'lab', be.unitId);
                      const sch = scheduleStatusInfo(be);
                      return (
                        <tr key={be.id}>
                          <td>
                            <button type="button" className="btn btn-ghost btn-xs" style={{ color: 'var(--primary)', textAlign: 'left', paddingLeft: 0 }} onClick={() => openDeliveryReviewForItem(be.id)}>
                              {be.title}
                            </button>{' '}
                            <WorkMixBadge item={be} />
                          </td>
                          <td>{lab?.name || '—'}</td>
                          <td>{be.resolutionDate} <RagBadge rag={sch.rag} label={sch.label} /></td>
                          <td>
                            <RagBadge rag={evaluateKpiStatus(flow.tte, kpi.tte).rag} label={`TTE ${flow.tte}d`} />{' '}
                            <RagBadge rag={evaluateKpiStatus(flow.ttm, kpi.ttm).rag} label={`TTM ${flow.ttm}d`} />
                          </td>
                          <td><OutcomeBadge rating={be.outcomeRating} /> {be.outcome}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        ))}

        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--amber-text)', margin: '14px 0 8px' }}>
          2. Due in {qbr.quarter} — Resolution Date Not Set ({qbr.dueUnresolvedBusEpics.length})
        </div>
        {qbr.dueUnresolvedGroups.length ? (
          qbr.dueUnresolvedGroups.map((grp) => (
            <div key={grp.portfolio.id} style={{ border: '1px solid var(--border)', borderRadius: 4, marginBottom: 8, padding: 10 }}>
              <div style={{ marginBottom: 6 }}><LevelTag level="portfolio" /> <strong>{grp.portfolio.name}</strong></div>
              {grp.epics.map((peGrp) => (
                <div key={peGrp.portfolioEpic.id}>
                  {peGrp.businessEpics.map((be) => (
                    <div key={be.id} style={{ fontSize: 12.5, padding: '4px 0' }}>
                      <strong>{be.title}</strong> <span style={{ color: 'var(--text-soft)' }}>(Due {be.dueDate})</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))
        ) : (
          <div style={{ fontSize: 12.5, color: 'var(--text-soft)' }}>No undelivered Business Epics due in {qbr.quarter}.</div>
        )}
      </div>

      {/* Section 03: Ways of Working Overview */}
      <div className="card metric-section-wow">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
          <MetricPillarPill pillar="wow" />
          <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--pillar-wow-text)' }}>
            Section 03 · Execution Health &amp; Operating Model
          </span>
        </div>
        <h2 className="card-title">Ways of Working Healthcheck Overview — {qbr.quarter}</h2>
        <div className="stack" style={{ marginBottom: 14 }}>
          {qbr.portfolioWowGroups.map((pfGrp) => (
            <div key={pfGrp.portfolio.id} style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LevelTag level="portfolio" /> <strong>{pfGrp.portfolio.name}</strong>
                  <span className="badge badge-standard">
                    {pfGrp.labCount} Journey Lab{pfGrp.labCount === 1 ? '' : 's'} Aggregated
                  </span>
                  {pfGrp.openActionsCount > 0 && (
                    <span className="badge badge-custom">🎯 {pfGrp.openActionsCount} Open Improvement Actions</span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <RagDistLozenges dist={pfGrp.dist} />
                  <RagBadge rag={pfGrp.tteSt.rag} label={`Avg TTE ${pfGrp.avgTte}d`} />
                  <RagBadge rag={pfGrp.ttmSt.rag} label={`Avg TTM ${pfGrp.avgTtm}d`} />
                </div>
              </div>
              <div className="pipeline">
                {pfGrp.stageOverview.map((st) => (
                  <div key={st.stage.id} className="pipe-stage">
                    <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 5 }}>{st.stage.code}</div>
                    <RagCompactBarCell dist={st} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="sop-box">
          <h4>Operating Model &amp; Governance Snapshot</h4>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, fontSize: 12.5 }}>
            <div>Blueprint Fill Rate: <strong>{qbr.wowOverall.bpFillPct}%</strong> ({qbr.wowOverall.bpFilled}/{qbr.wowOverall.bpTotal})</div>
            <div>COO Approved Deviations: <strong>{qbr.wowOverall.devApproved}</strong></div>
            <div>Pending PMO / Escalated COO: <strong>{qbr.wowOverall.devPending + qbr.wowOverall.devEscalated}</strong></div>
            <div>Open Improvement Actions: <strong>{qbr.wowOverall.openActionsCount}</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
};
