import React from 'react';
import { RESULTS_QUARTERS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { buildQbrPresentationHtml, computeQbrData } from '@/domain/qbrEngine';
import { evaluateKpiStatus, formatKpiVal } from '@/domain/qualityModel';
import { getTtmTteTargets } from '@/domain/kpiEngine';
import { computeWorkItemFlow, scheduleStatusInfo } from '@/domain/workItemEngine';
import {
  DeliveryLevelTag,
  LevelTag,
  OkrAttainmentCounts,
  OkrDocLink,
  OutcomeBadge,
  RagBadge,
  RagCompactBarCell,
  RagDistLozenges,
} from '@/components/common/Badges';
import { QbrOkrChart } from '@/components/charts/QbrOkrChart';

export const QbrView: React.FC = () => {
  const { state, updateState, openDrawer, openDeliveryReviewForItem, isDarkTheme } = useApp();
  const qbr = computeQbrData(state, state.qbrQuarter);
  const curPt = qbr.trajectorySeries[3];
  const prevPt = qbr.trajectorySeries[2];
  const proj2Pt = qbr.trajectorySeries[5];
  const qoqDelta = curPt.green - prevPt.green;
  const projDelta = proj2Pt.green - curPt.green;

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
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Quarterly Business Review — {qbr.quarter}</h1>
          <p className="page-desc">
            Executive summary for <strong>{qbr.scopeName}</strong>: OKR counts, Business Epics completed vs. due &amp;
            unresolved, and Ways of Working RAG counts &amp; percentages.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            aria-label="QBR Quarter"
            value={qbr.quarter}
            onChange={(e) => updateState((prev) => ({ ...prev, qbrQuarter: e.target.value }))}
          >
            {RESULTS_QUARTERS.map((rq) => (
              <option key={rq} value={rq}>{rq}</option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openDrawer({ type: 'qbr_preview', html: buildQbrPresentationHtml(state, qbr, isDarkTheme) })}
          >
            🖥️ Present Full-Screen
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportDeck}>
            📽️ Export Presentation (HTML)
          </button>
        </div>
      </div>

      {/* Executive Headline Strip */}
      <div className="kpi-grid">
        <div className="kpi-card" style={{ borderTop: '3px solid var(--primary)' }}>
          <div className="kpi-label">OKR Attainment ({qbr.quarter})</div>
          <div style={{ margin: '8px 0 6px' }}>
            <OkrAttainmentCounts green={curPt.green} amber={curPt.amber} red={curPt.red} />
          </div>
          <div className="kpi-meta">
            {curPt.total} measured OKRs ({qbr.okrScopeLabel}) · {qoqDelta >= 0 ? '+' : ''}{qoqDelta} vs {prevPt.quarter}
          </div>
        </div>
        <div className="kpi-card" style={{ borderTop: '3px solid var(--violet)' }}>
          <div className="kpi-label">2-Quarter OKR Projection ({qbr.projQuarters[1]})</div>
          <div style={{ margin: '8px 0 6px' }}>
            <OkrAttainmentCounts green={proj2Pt.green} amber={proj2Pt.amber} red={proj2Pt.red} />
          </div>
          <div className="kpi-meta">
            Projected ({projDelta >= 0 ? '+' : ''}{projDelta} Goals Met/Exceeded vs {qbr.quarter})
          </div>
        </div>
        <div className="kpi-card" style={{ borderTop: '3px solid var(--green)' }}>
          <div className="kpi-label">Business Epics ({qbr.quarter})</div>
          <div className="kpi-value">
            <span>{qbr.completedBusEpics.length}</span>
            <RagBadge rag="green" label="Resolved" />
            <span>{qbr.dueUnresolvedBusEpics.length}</span>
            <RagBadge rag={qbr.dueUnresolvedBusEpics.length > 0 ? 'amber' : 'green'} label="Due · Unresolved" />
          </div>
          <div className="kpi-meta">
            {qbr.completedBusEpics.length} resolved in {qbr.quarter} · {qbr.dueUnresolvedBusEpics.length} due without resolution date
          </div>
        </div>
        <div className="kpi-card" style={{ borderTop: '3px solid var(--cyan)' }}>
          <div className="kpi-label">Ways of Working Health ({qbr.quarter})</div>
          <div style={{ margin: '7px 0 5px' }}>
            <RagDistLozenges dist={qbr.wowOverall} />
          </div>
          <div className="kpi-meta">
            {qbr.wowOverall.green}G · {qbr.wowOverall.amber}A · {qbr.wowOverall.red}R ({qbr.wowOverall.total} Journey Lab checks)
          </div>
        </div>
      </div>

      {/* Section 01: OKR Delivery */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)' }}>
              Section 01 · Strategic Results
            </div>
            <h2 className="card-title">OKR Attainment Counts — 3-Quarter History, Current &amp; 2-Quarter Projection</h2>
            <p className="card-sub">
              Reconciled across headline, chart, and scorecard: <strong>{qbr.okrRows.length} OKRs</strong> ({qbr.okrScopeLabel}).
            </p>
          </div>
          {qbr.canToggleExecOkrs && (
            <div className="seg">
              <button
                type="button"
                className={qbr.okrScopeMode === 'exec' ? 'active' : ''}
                onClick={() => updateState((prev) => ({ ...prev, qbrOkrScope: 'exec' }))}
              >
                Portfolio &amp; Lab OKRs ({qbr.execOkrCount})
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
        </div>

        <div style={{ marginBottom: 14 }}>
          <QbrOkrChart qbr={qbr} dark={isDarkTheme} />
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" data-testid="qbr-okr-scorecard">
            <thead>
              <tr>
                <th>Team &amp; OKR ({qbr.okrRows.length})</th>
                <th>Target (Goal / Min)</th>
                {qbr.histQuarters.slice(0, 3).map((qh) => (
                  <th key={qh}>{qh}</th>
                ))}
                <th>{qbr.quarter} (Current)</th>
                {qbr.projQuarters.map((qp) => (
                  <th key={qp}>{qp} (Proj.)</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {qbr.okrRows.map((row) => (
                <tr key={`${row.ownerType}_${row.ownerId}_${row.code}`}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <LevelTag level={row.ownerType} />
                      <strong>{row.ownerName}</strong>
                    </div>
                    <div style={{ fontSize: 12, marginTop: 2, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span><strong>{row.code}</strong> · {row.name}</span>
                      <OkrDocLink docUrl={row.docUrl} />
                    </div>
                  </td>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 11.5 }}>
                    <div>Goal: {row.direction === 'lower' ? '≤' : '≥'}{formatKpiVal(row.goal, row.unit)}</div>
                    <div>Min: {row.direction === 'lower' ? '≤' : '≥'}{formatKpiVal(row.minExpected, row.unit)}</div>
                  </td>
                  {row.histVals.slice(0, 3).map((hv) => (
                    <td key={hv.quarter} style={{ fontFamily: 'var(--mono)' }}>{formatKpiVal(hv.val, row.unit)}</td>
                  ))}
                  <td>
                    <div style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{formatKpiVal(row.current.val, row.unit)}</div>
                    {row.current.rag && <RagBadge rag={row.current.rag} label={row.current.label} />}
                  </td>
                  {row.projVals.map((pv) => (
                    <td key={pv.quarter}>
                      <div style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{formatKpiVal(pv.val, row.unit)}</div>
                      {pv.rag && <RagBadge rag={pv.rag} label={pv.label} />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 02: Business Epics */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--green-text)' }}>
          Section 02 · Quarter Delivery Outcomes
        </div>
        <h2 className="card-title">Business Epics in {qbr.quarter} — Completed vs. Due &amp; Unresolved</h2>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green-text)', margin: '10px 0 8px' }}>
          1. Completed Business Epics — Resolution Date in {qbr.quarter} ({qbr.completedBusEpics.length})
        </div>
        {qbr.deliveryGroups.map((grp) => (
          <div key={grp.portfolio.id} style={{ border: '1px solid var(--border)', borderRadius: 4, marginBottom: 10, padding: 10 }}>
            <div style={{ marginBottom: 6 }}><LevelTag level="portfolio" /> <strong>{grp.portfolio.name}</strong></div>
            {grp.epics.map((peGrp) => (
              <div key={peGrp.portfolioEpic.id} style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  <DeliveryLevelTag level="portfolio" /> <code>{peGrp.portfolioEpic.key}</code> · {peGrp.portfolioEpic.title}
                </div>
                <table className="data-table">
                  <thead><tr><th>Business Epic</th><th>Owning Lab</th><th>Resolved</th><th>Flow</th><th>Outcome</th></tr></thead>
                  <tbody>
                    {peGrp.businessEpics.map((be) => {
                      const lab = state.journeyLabs.find((l) => l.id === be.unitId);
                      const flow = computeWorkItemFlow(be);
                      const kpi = getTtmTteTargets(state, 'lab', be.unitId);
                      const sch = scheduleStatusInfo(be);
                      return (
                        <tr key={be.id}>
                          <td>
                            <button type="button" className="btn btn-ghost btn-xs" style={{ color: 'var(--primary)' }} onClick={() => openDeliveryReviewForItem(be.id)}>
                              {be.key}: {be.title} ↗
                            </button>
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
                      <code>{be.key}</code> · <strong>{be.title}</strong> (Due {be.dueDate})
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))
        ) : (
          <div style={{ fontSize: 12.5, color: 'var(--text-soft)' }}>No unresolved Business Epics due in {qbr.quarter}.</div>
        )}
      </div>

      {/* Section 03: Ways of Working Overview */}
      <div className="card">
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--violet)' }}>
          Section 03 · Execution Health &amp; Operating Model
        </div>
        <h2 className="card-title">Ways of Working Healthcheck Overview — {qbr.quarter}</h2>
        <div className="stack" style={{ marginBottom: 14 }}>
          {qbr.portfolioWowGroups.map((pfGrp) => (
            <div key={pfGrp.portfolio.id} style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <LevelTag level="portfolio" /> <strong>{pfGrp.portfolio.name}</strong>
                  <span className="badge badge-standard">{pfGrp.labCount} Journey Labs Aggregated</span>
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
