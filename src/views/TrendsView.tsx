import React from 'react';
import { LEVEL_INFO, STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { resolveTrendsData } from '@/domain/trendEngine';
import { computeRagDistFromCounts, evaluateKpiStatus, isImprovementActionOverdue } from '@/domain/qualityModel';
import { getUnitsForLevel } from '@/domain/orgHelpers';
import { KpiRagValues, LevelTag, RagBadge, RagDistLozenges } from '@/components/common/Badges';
import { RagTrendChart } from '@/components/charts/RagTrendChart';
import { MetricLegendBar, MetricPillarPill } from '@/components/ui/MetricPillar';

export const TrendsView: React.FC = () => {
  const { state, updateState, openDrawer, openDeliveryReviewForItem, toggleImprovementAction } = useApp();
  const td = resolveTrendsData(state);
  const { scopeLevel, scopeName, ragLevel, targetUnits, isAggregated, stageFilter, stageObj, scopedActions, series, versions, resolvedItems, kpi } = td;
  const latestPt = series.length ? series[series.length - 1] : null;
  const firstPt = series.length > 1 ? series[0] : null;
  const dLatest = latestPt ? latestPt.dist : computeRagDistFromCounts(0, 0, 0);
  const greenShift = firstPt ? dLatest.greenPct - firstPt.dist.greenPct : null;
  const ragLevelLabel = LEVEL_INFO[ragLevel].label;
  const stageTitleTag = stageObj ? ` · ${stageObj.code} Stage` : '';
  const openCount = scopedActions.filter((a) => a.status !== 'done').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            Ways of Working Improvement — {scopeName}{' '}
            {scopeLevel !== 'all' ? <LevelTag level={scopeLevel} /> : <span className="badge badge-standard">Enterprise</span>}
          </h1>
          <p className="page-desc">
            Tracks improvement in <strong>{ragLevelLabel}-level Ways of Working checks{stageTitleTag}</strong> over time with TTM/TTE flow overlays, clickable WoW Version markers, and Active Improvement Actions.
          </p>
        </div>
      </div>

      <MetricLegendBar pillars={['wow', 'delivery']} />

      <div className="kpi-grid">
        <div className="kpi-card metric-wow">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="wow" />
            <div className="kpi-label">Latest {ragLevelLabel} RAG{stageObj ? ` (${stageObj.code})` : ''}</div>
          </div>
          <KpiRagValues dist={dLatest} />
          <div className="kpi-meta">{dLatest.green}G · {dLatest.amber}A · {dLatest.red}R ({dLatest.total} checks)</div>
        </div>
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">{isAggregated ? 'Avg ' : ''}Time to Market (TTM)</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{latestPt ? `${latestPt.ttmDays}d` : '—'}</span>
              {latestPt && <RagBadge rag={evaluateKpiStatus(latestPt.ttmDays, kpi.ttm).rag} label={evaluateKpiStatus(latestPt.ttmDays, kpi.ttm).label} />}
            </span>
          </div>
          <div className="kpi-meta">Goal ≤{kpi.ttm.goal}d · Min ≤{kpi.ttm.minExpected}d</div>
        </div>
        <div className="kpi-card metric-delivery">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="delivery" />
            <div className="kpi-label">{isAggregated ? 'Avg ' : ''}Time to Elaborate (TTE)</div>
          </div>
          <div className="kpi-value">
            <span className="kpi-pair">
              <span>{latestPt ? `${latestPt.tteDays}d` : '—'}</span>
              {latestPt && <RagBadge rag={evaluateKpiStatus(latestPt.tteDays, kpi.tte).rag} label={evaluateKpiStatus(latestPt.tteDays, kpi.tte).label} />}
            </span>
          </div>
          <div className="kpi-meta">Goal ≤{kpi.tte.goal}d · Min ≤{kpi.tte.minExpected}d</div>
        </div>
        <div className="kpi-card metric-wow">
          <div className="kpi-card-head">
            <MetricPillarPill pillar="wow" />
            <div className="kpi-label">Improvement (First → Latest)</div>
          </div>
          <div className="kpi-value">
            {greenShift !== null ? (
              <span className="kpi-pair">
                <span>
                  {greenShift >= 0 ? '+' : ''}
                  {greenShift}%
                </span>
                <RagBadge rag={greenShift >= 0 ? 'green' : 'red'} label="Green Shift" />
              </span>
            ) : (
              <span className="kpi-pair">
                <span>
                  {dLatest.green} / {dLatest.total}
                </span>
                <RagBadge rag="green" label="Green Checks" />
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
          <h2 className="card-title" style={{ margin: 0 }}>
            {ragLevelLabel}-Level RAG % Improvement Over Time{stageTitleTag} + TTM / TTE &amp; Milestones
          </h2>
          <div style={{ display: 'flex', gap: 12, fontSize: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
              <input type="checkbox" checked={state.chartToggles.ttm} onChange={(e) => updateState((p) => ({ ...p, chartToggles: { ...p.chartToggles, ttm: e.target.checked } }))} />
              <span style={{ color: 'var(--primary)', fontWeight: 700 }}>TTM &amp; Targets</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
              <input type="checkbox" checked={state.chartToggles.tte} onChange={(e) => updateState((p) => ({ ...p, chartToggles: { ...p.chartToggles, tte: e.target.checked } }))} />
              <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>TTE &amp; Targets</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
              <input type="checkbox" checked={state.chartToggles.versions} onChange={(e) => updateState((p) => ({ ...p, chartToggles: { ...p.chartToggles, versions: e.target.checked } }))} />
              <span style={{ color: 'var(--violet)', fontWeight: 700 }}>WoW Versions</span>
            </label>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, cursor: 'pointer' }}>
              <input type="checkbox" checked={state.chartToggles.resolvedItems} onChange={(e) => updateState((p) => ({ ...p, chartToggles: { ...p.chartToggles, resolvedItems: e.target.checked } }))} />
              <span>Delivered {LEVEL_INFO[ragLevel].jiraType}s ({resolvedItems.length})</span>
            </label>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12, padding: '7px 10px', background: 'var(--bg-canvas)', border: '1px solid var(--border)', borderRadius: 3 }}>
          <span style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>Filter by PDLC Stage:</span>
          <button type="button" className={`btn ${stageFilter === 'all' ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, trendsStageFilter: 'all' }))}>All 7 Stages</button>
          {STAGES.map((st) => (
            <button key={st.id} type="button" className={`btn ${stageFilter === st.id ? 'btn-primary' : 'btn-secondary'} btn-xs`} onClick={() => updateState((p) => ({ ...p, trendsStageFilter: st.id }))}>
              {st.code}
            </button>
          ))}
        </div>

        <div className="chart-wrap">
          <RagTrendChart td={td} />
        </div>

        {/* Chart Key / Legend */}
        <div
          style={{
            marginTop: 12,
            padding: '10px 12px',
            background: 'var(--bg-canvas)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '10px 16px',
            fontSize: 11.5,
            color: 'var(--text-muted)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <MetricPillarPill pillar="wow" label="WoW" />
              <span style={{ fontWeight: 700, color: 'var(--text)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                RAG Healthcheck Distribution
              </span>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <RagBadge rag="blue" label="Blue" /> <span>Exceeded · retire</span>
              <RagBadge rag="green" label="Green" /> <span>High quality</span>
              <RagBadge rag="amber" label="Amber" /> <span>Partial / risk</span>
              <RagBadge rag="red" label="Red" /> <span>Action needed</span>
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <MetricPillarPill pillar="delivery" label="Delivery" />
              <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                TTM — Time to Market (Blue)
              </span>
            </div>
            <div>
              <span style={{ display: 'inline-block', width: 18, borderTop: '2px solid var(--primary)', verticalAlign: 'middle', marginRight: 5 }} />
              Actual days ·{' '}
              <span style={{ display: 'inline-block', width: 16, borderTop: '1.5px dotted var(--primary)', verticalAlign: 'middle', margin: '0 4px' }} />
              Goal ·{' '}
              <span style={{ display: 'inline-block', width: 16, borderTop: '1.5px dashed var(--primary)', opacity: 0.6, verticalAlign: 'middle', margin: '0 4px' }} />
              Min
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <MetricPillarPill pillar="delivery" label="Delivery" />
              <span style={{ fontWeight: 700, color: 'var(--cyan)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                TTE — Time to Elaborate (Teal)
              </span>
            </div>
            <div>
              <span style={{ display: 'inline-block', width: 18, borderTop: '2px dashed var(--cyan)', verticalAlign: 'middle', marginRight: 5 }} />
              Actual days ·{' '}
              <span style={{ display: 'inline-block', width: 16, borderTop: '1.5px dotted var(--cyan)', verticalAlign: 'middle', margin: '0 4px' }} />
              Goal ·{' '}
              <span style={{ display: 'inline-block', width: 16, borderTop: '1.5px dashed var(--cyan)', opacity: 0.6, verticalAlign: 'middle', margin: '0 4px' }} />
              Min
            </div>
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <MetricPillarPill pillar="wow" label="WoW" />
              <MetricPillarPill pillar="delivery" label="Delivery" />
              <span style={{ fontWeight: 700, color: 'var(--text)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                Timeline Milestones
              </span>
            </div>
            <div>
              <span style={{ color: 'var(--pillar-wow-text)', fontWeight: 700 }}>🏷️ WoW Version</span> (WoW change) ·{' '}
              <span style={{ color: 'var(--pillar-delivery-text)', fontWeight: 700 }}>📦 Delivered Item</span> (Delivery · green = on time, red = late)
            </div>
          </div>
        </div>

        {versions.length > 0 && (
          <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-soft)', textTransform: 'uppercase' }}>
              Ways of Working Changes (Click for details):
            </span>
            {versions.map((v) => (
              <button
                key={v.id}
                type="button"
                className="btn btn-ghost btn-xs"
                style={{ background: 'var(--violet-soft)', color: 'var(--violet)', fontWeight: 700 }}
                onClick={() => openDrawer({ type: 'version', versionId: v.id })}
              >
                🏷️ {v.name} ({v.effectiveDate}) ↗
              </button>
            ))}
          </div>
        )}

        {state.chartToggles.resolvedItems && (
          <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-soft)', textTransform: 'uppercase' }}>
              Delivered {LEVEL_INFO[ragLevel].jiraType}s (Click to open Delivery Review):
            </span>
            {resolvedItems.length > 0 ? (
              resolvedItems.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  className="btn btn-ghost btn-xs"
                  style={{ background: 'var(--primary-soft)', color: 'var(--primary-text-soft)', fontWeight: 700 }}
                  onClick={() => openDeliveryReviewForItem(w.id)}
                >
                  📦 {w.key}: {w.title} ({w.resolutionDate}) ↗
                </button>
              ))
            ) : (
              <span style={{ fontSize: 12, color: 'var(--text-soft)' }}>
                No delivered {LEVEL_INFO[ragLevel].jiraType}s with a Resolution Date logged for this selection yet.
              </span>
            )}
          </div>
        )}
      </div>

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
          <span className="badge badge-standard">{td.causality.sampleCount} scoped deliverables analyzed</span>
        </div>
        <div className="two-col">
          <div className="sop-box" data-testid="diagnostic-ideate-outcome" style={{ borderLeft: '4px solid var(--pillar-goals)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <strong style={{ fontSize: 12.5 }}>💡 IDEATE Quality → Outcome Success</strong>
              <RagBadge
                rag={td.causality.ideateToOutcome.greenIdeateHitRatePct >= td.causality.ideateToOutcome.weakIdeateHitRatePct ? 'green' : 'amber'}
                label={`${td.causality.ideateToOutcome.greenIdeateHitRatePct}% vs ${td.causality.ideateToOutcome.weakIdeateHitRatePct}% Hit-Rate`}
              />
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-muted)' }}>
              Deliverables with <strong>Green IDEATE</strong> quality achieved <strong>Met / Exceeded</strong> outcomes{' '}
              <strong>{td.causality.ideateToOutcome.greenIdeateHitRatePct}%</strong> of the time (
              {td.causality.ideateToOutcome.greenIdeateSuccess}/{td.causality.ideateToOutcome.greenIdeateTotal}, avg TTE{' '}
              {td.causality.ideateToOutcome.greenIdeateAvgTte}d), compared to{' '}
              <strong>{td.causality.ideateToOutcome.weakIdeateHitRatePct}%</strong> (
              {td.causality.ideateToOutcome.weakIdeateSuccess}/{td.causality.ideateToOutcome.weakIdeateTotal}, avg TTE{' '}
              {td.causality.ideateToOutcome.weakIdeateAvgTte}d) when IDEATE was Amber/Red.
            </div>
          </div>
          <div className="sop-box" data-testid="diagnostic-ready-ttm" style={{ borderLeft: '4px solid var(--pillar-delivery)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
              <strong style={{ fontSize: 12.5 }}>⚡ READY + IN PROGRESS Quality → TTM Speed</strong>
              <RagBadge
                rag={
                  td.causality.execToTtm.greenExecAvgTtm <= td.causality.execToTtm.weakExecAvgTtm ||
                  !td.causality.execToTtm.weakExecTotal
                    ? 'green'
                    : 'amber'
                }
                label={`${td.causality.execToTtm.greenExecAvgTtm}d vs ${td.causality.execToTtm.weakExecAvgTtm}d Avg TTM`}
              />
            </div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: 'var(--text-muted)' }}>
              Deliverables with <strong>Green READY &amp; IN PROGRESS</strong> averaged{' '}
              <strong>{td.causality.execToTtm.greenExecAvgTtm}d TTM</strong> (
              {td.causality.execToTtm.greenExecOnTimePct}% on-time across {td.causality.execToTtm.greenExecTotal} items) vs.{' '}
              <strong>{td.causality.execToTtm.weakExecAvgTtm}d TTM</strong> (
              {td.causality.execToTtm.weakExecOnTimePct}% on-time across {td.causality.execToTtm.weakExecTotal} items) with
              Amber/Red execution
              {td.causality.execToTtm.ttmSavedDays > 0 && (
                <>
                  {' '}
                  — <strong>{td.causality.execToTtm.ttmSavedDays}d faster TTM</strong>
                </>
              )}
              .
            </div>
          </div>
        </div>
        {firstPt && latestPt && (
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid var(--border)', fontSize: 12, color: 'var(--text-muted)' }}>
            📈 Longitudinal trajectory: as standard Green RAG shifted from{' '}
            <strong>
              {firstPt.dist.greenPct}% → {latestPt.dist.greenPct}%
            </strong>
            , TTM moved from{' '}
            <strong>
              {firstPt.ttmDays}d → {latestPt.ttmDays}d
            </strong>{' '}
            and TTE moved from{' '}
            <strong>
              {firstPt.tteDays}d → {latestPt.tteDays}d
            </strong>
            .
          </div>
        )}
      </div>

      {/* Active Improvement Actions */}
      <div className="card" style={{ marginBottom: 16, borderLeft: '4px solid var(--violet)' }}>
        <h3 className="card-title">🎯 Active Improvement Actions ({openCount} Open{stageObj ? ` · ${stageObj.code}` : ''})</h3>
        {scopedActions.length ? (
          <div className="stack" style={{ gap: 6 }}>
            {scopedActions.map((a) => {
              const u = getUnitsForLevel(state, a.level).find((x) => x.id === a.unitId);
              const overdue = isImprovementActionOverdue(a);
              return (
                <div key={a.id} style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 3, background: 'var(--bg-canvas)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, cursor: 'pointer', flexWrap: 'wrap' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: a.status === 'done' ? 'line-through' : 'none' }}>
                      <input type="checkbox" checked={a.status === 'done'} onChange={(e) => toggleImprovementAction(a.id, e.target.checked)} />
                      <span className="badge badge-standard">{a.stageId.toUpperCase().replace('_', ' ')}</span>
                      {isAggregated && u && <strong>{u.name}:</strong>}
                      <span>{a.text}</span>
                    </span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-soft)' }}>
                      {a.owner} · {a.targetDate}{' '}
                      {a.status === 'done' ? <RagBadge rag="green" label="Done" /> : overdue ? <RagBadge rag="red" label="Overdue" /> : <RagBadge rag="amber" label="Open" />}
                    </span>
                  </label>
                  {a.status === 'done' && a.verifiedImpact && (
                    <div data-testid={`verified-impact-display-${a.id}`} style={{ paddingLeft: 24, fontSize: 11.5, color: 'var(--green-text)', fontWeight: 600 }}>
                      ✓ Verified Impact: {a.verifiedImpact}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ fontSize: 12.5, color: 'var(--text-soft)' }}>No improvement actions logged for this selection yet.</div>
        )}
      </div>

      <div className="card">
        <h3 className="card-title">Recorded {ragLevelLabel} Healthchecks Over Time{stageTitleTag}</h3>
        <table className="data-table">
          <thead><tr><th>Period</th><th>Healthcheck</th><th>RAG Distribution</th><th>TTE</th><th>TTM</th></tr></thead>
          <tbody>
            {[...series].reverse().map((pt) => (
              <tr key={`${pt.recordedAt}_${pt.label}`}>
                <td style={{ fontFamily: 'var(--mono)' }}>{isAggregated ? pt.periodLabel : pt.recordedAt}</td>
                <td><strong>{pt.label}</strong></td>
                <td><RagDistLozenges dist={pt.dist} /></td>
                <td>{pt.tteDays}d</td>
                <td>{pt.ttmDays}d</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
