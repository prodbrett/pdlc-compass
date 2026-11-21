import React from 'react';
import type {
  AgileEventDefinition,
  BaseOrgUnit,
  DeviationStatus,
  GoalRagScore,
  OrgLevel,
  OutcomeRating,
  RagDistribution,
  RagScore,
  WorkItem,
} from '@/types/pdlc';
import { INTERNAL_VIEW_OPTIONS, LEVEL_INFO, SOPS, STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { computeStageRagMap, computeUnitProcessWeightSummary } from '@/domain/qualityModel';
import {
  getEffectiveRolesForUnit,
  getLatestHealthcheck,
  getRetrospectiveEvent,
  getStageProcedure,
  getUnitsForLevel,
} from '@/domain/orgHelpers';
import { resolveWorkItemWorkMix, type WorkMixOutcomeSummary } from '@/domain/workItemEngine';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const LevelTag: React.FC<{ level: OrgLevel; label?: string }> = ({ level, label }) => {
  const info = LEVEL_INFO[level];
  return (
    <span
      className={`lvl-tip hier-level-tag ${info.cssClass}`}
      title={`${info.label} (Jira: ${info.jiraType}) — ${info.focus}`}
    >
      {label || info.label}
    </span>
  );
};

export const DeliveryLevelTag: React.FC<{ level: OrgLevel }> = ({ level }) => {
  const info = LEVEL_INFO[level];
  return (
    <span
      className={`lvl-tip hier-level-tag ${info.cssClass}`}
      title={`Jira Issue Type: ${info.jiraType} · Owned by ${info.label}`}
    >
      {info.jiraType}
    </span>
  );
};

export const RagBadge: React.FC<{ rag: RagScore | GoalRagScore; label: string }> = ({ rag, label }) => (
  <span className={`badge rag-${rag}`}>{label}</span>
);

export const RagDistLozenges: React.FC<{ dist: RagDistribution }> = ({ dist }) => (
  <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
    {dist.blue > 0 && (
      <span className="badge rag-blue" title={`Blue (Exceeded · Retire): ${dist.blue}/${dist.total}`}>
        {dist.bluePct}%
      </span>
    )}
    <span className="badge rag-green" title={`Green: ${dist.green}/${dist.total}`}>
      {dist.greenPct}%
    </span>
    <span className="badge rag-amber" title={`Amber: ${dist.amber}/${dist.total}`}>
      {dist.amberPct}%
    </span>
    <span className="badge rag-red" title={`Red: ${dist.red}/${dist.total}`}>
      {dist.redPct}%
    </span>
  </span>
);

export const RagCompactBarCell: React.FC<{ dist: RagDistribution }> = ({ dist }) => {
  const tip = `${dist.blue > 0 ? `Blue (Exceeded · Retire): ${dist.blue}/${dist.total} (${dist.bluePct}%) · ` : ''}Green: ${dist.green}/${dist.total} (${dist.greenPct}%) · Amber: ${dist.amber}/${dist.total} (${dist.amberPct}%) · Red: ${dist.red}/${dist.total} (${dist.redPct}%)`;
  let caption = 'No checks';
  let color = 'var(--text-soft)';
  if (dist.total > 0) {
    if (dist.red > 0) {
      caption = `${dist.red} Red · ${dist.bluePct + dist.greenPct}% G+B`;
      color = 'var(--red-text)';
    } else if (dist.amber > 0) {
      caption = `${dist.bluePct > 0 ? `${dist.bluePct}% B · ` : ''}${dist.greenPct}% G · ${dist.amberPct}% A`;
      color = 'var(--amber-text)';
    } else if (dist.blue > 0 && dist.green === 0) {
      caption = '100% Blue · Retire';
      color = 'var(--primary-text-soft)';
    } else if (dist.blue > 0) {
      caption = `${dist.bluePct}% B · ${dist.greenPct}% G`;
      color = 'var(--primary-text-soft)';
    } else {
      caption = '100% Green';
      color = 'var(--green-text)';
    }
  }
  return (
    <div className="rag-mini-wrap" title={tip}>
      <div className="rag-mini-bar">
        {dist.bluePct > 0 && <span style={{ width: `${dist.bluePct}%`, background: 'var(--primary)' }} />}
        <span style={{ width: `${dist.greenPct}%`, background: 'var(--green)' }} />
        <span style={{ width: `${dist.amberPct}%`, background: 'var(--amber)' }} />
        <span style={{ width: `${dist.redPct}%`, background: 'var(--red)' }} />
      </div>
      <div style={{ fontSize: 10.5, fontWeight: 700, color }}>{caption}</div>
    </div>
  );
};

export const KpiRagValues: React.FC<{ dist: RagDistribution }> = ({ dist }) => (
  <div className="kpi-value">
    {dist.blue > 0 && (
      <span className="kpi-pair">
        <span>{dist.bluePct}%</span>
        <span className="badge rag-blue" title={`Blue (Exceeded · Retire): ${dist.blue}/${dist.total} (${dist.bluePct}%)`}>
          Blue
        </span>
      </span>
    )}
    <span className="kpi-pair">
      <span>{dist.greenPct}%</span>
      <span className="badge rag-green" title={`Green: ${dist.green}/${dist.total} (${dist.greenPct}%)`}>
        Green
      </span>
    </span>
    <span className="kpi-pair">
      <span>{dist.amberPct}%</span>
      <span className="badge rag-amber" title={`Amber: ${dist.amber}/${dist.total} (${dist.amberPct}%)`}>
        Amber
      </span>
    </span>
    <span className="kpi-pair">
      <span>{dist.redPct}%</span>
      <span className="badge rag-red" title={`Red: ${dist.red}/${dist.total} (${dist.redPct}%)`}>
        Red
      </span>
    </span>
  </div>
);

export const OkrAttainmentCounts: React.FC<{
  blue?: number;
  green: number;
  amber: number;
  red: number;
}> = ({ blue = 0, green, amber, red }) => (
  <div className="kpi-value">
    <span className="kpi-pair">
      <span>{blue}</span>
      <span className="badge rag-blue" title={`Goals Met or Exceeded: ${blue}`}>
        Met/Exceeded
      </span>
    </span>
    <span className="kpi-pair">
      <span>{green}</span>
      <span className="badge rag-green" title={`Above Minimum Expected: ${green}`}>
        Above Min
      </span>
    </span>
    <span className="kpi-pair">
      <span>{amber}</span>
      <span className="badge rag-amber" title={`Below Minimum with Active Work In Progress: ${amber}`}>
        In Progress
      </span>
    </span>
    <span className="kpi-pair">
      <span>{red}</span>
      <span className="badge rag-red" title={`Below Minimum with No Active Work: ${red}`}>
        No Work
      </span>
    </span>
  </div>
);

export const DeviationStatusBadge: React.FC<{ status: DeviationStatus }> = ({ status }) => {
  if (status === 'approved_coo') return <span className="badge rag-green">✓ Approved (COO)</span>;
  if (status === 'escalated_coo') return <span className="badge badge-custom">⬆ Escalated to COO</span>;
  if (status === 'rejected') return <span className="badge rag-red">✕ Rejected</span>;
  return <span className="badge rag-amber">⏳ Pending PMO</span>;
};

export const OutcomeBadge: React.FC<{ rating: OutcomeRating }> = ({ rating }) => {
  if (rating === 'exceeded') return <span className="badge rag-green">★ Exceeded Target</span>;
  if (rating === 'met') return <span className="badge rag-green">✓ Met Outcome</span>;
  if (rating === 'on_track') return <span className="badge badge-approved">⏳ On Track</span>;
  if (rating === 'partial') return <span className="badge rag-amber">◐ Partially Met</span>;
  return <span className="badge rag-red">✕ Missed Outcome</span>;
};

export const WorkMixBadge: React.FC<{ item: WorkItem }> = ({ item }) => {
  const { state } = useApp();
  const res = resolveWorkItemWorkMix(state, item);
  if (!res.category) {
    return (
      <span className="badge badge-standard" title="Work Mix: Unclassified (no category on Primary Goal or Portfolio Epic)">
        ⬜ Unclassified
      </span>
    );
  }
  const sourceNote =
    res.source === 'explicit'
      ? res.sourceLabel
      : `Inherited via ${res.sourceLabel}`;
  return (
    <span
      className={`badge ${res.category.badgeClass || 'badge-standard'}`}
      title={`Work Mix: ${res.category.label} (${sourceNote})`}
    >
      {res.category.icon} {res.category.label}
    </span>
  );
};

export const WorkMixOutcomeStrip: React.FC<{
  summary: WorkMixOutcomeSummary;
  title?: string;
}> = ({ summary, title }) => {
  const hitRag: RagScore =
    summary.hitRatePct >= 75 ? 'green' : summary.hitRatePct >= 50 ? 'amber' : 'red';
  return (
    <div
      className="card metric-section-goals"
      data-testid="work-mix-outcome-strip"
      style={{ marginBottom: 14 }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
          marginBottom: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <MetricPillarPill pillar="goals" />
          <MetricPillarPill pillar="delivery" />
          <strong style={{ fontSize: 13 }}>
            {title || '⚖️ Outcome Hit-Rate & Work Mix Balance'}
          </strong>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <span data-testid="outcome-hit-rate-badge" className={`badge rag-${hitRag}`}>
            Outcome Hit-Rate: {summary.hitRatePct}% ({summary.hits}/{summary.evaluatedCount} Met/Exceeded)
          </span>
          <span className="badge badge-standard">{summary.total} deliverables</span>
        </div>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 8,
        }}
      >
        {summary.breakdown.map((b) => (
          <div
            key={b.key}
            style={{
              padding: '8px 10px',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius)',
              background: 'var(--bg-canvas)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 700 }}>
              {b.icon} {b.label}
            </span>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700 }}>
              {b.count}{' '}
              <span style={{ color: 'var(--text-soft)', fontWeight: 500 }}>({b.pct}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const OkrDocLink: React.FC<{ docUrl?: string | null }> = ({ docUrl }) => {
  if (!docUrl) return null;
  return (
    <a className="doc-link" href={docUrl} target="_blank" rel="noopener noreferrer">
      🔗 Methodology Docs
    </a>
  );
};

export const SingleTeamPickerCard: React.FC<{
  mode: 'healthcheck' | 'config_wow' | 'grid' | 'audit' | 'onboarding';
  title: string;
  subtitle: string;
  allowDefault?: boolean;
}> = ({ mode, title, subtitle, allowDefault = false }) => {
  const { state, selectSingleTeam } = useApp();
  const levels: OrgLevel[] = ['portfolio', 'lab', 'domain', 'squad'];

  return (
    <div className="card">
      <h2 className="card-title">{title}</h2>
      <p className="card-sub">{subtitle}</p>
      <div className="hierarchy-grid">
        {levels.map((lv) => {
          const units = getUnitsForLevel(state, lv);
          return (
            <div key={lv} className="hier-col">
              <div className="hier-col-header">
                <LevelTag level={lv} label={LEVEL_INFO[lv].plural} />
              </div>
              <div className="hier-col-body">
                {allowDefault && (
                  <button
                    type="button"
                    data-testid={`pick-default-${lv}`}
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start', borderColor: 'var(--primary)', color: 'var(--primary-text-soft)' }}
                    onClick={() => selectSingleTeam(mode, lv, '__default__')}
                  >
                    ★ Default Ways of Working
                  </button>
                )}
                {units.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => selectSingleTeam(mode, lv, u.id)}
                  >
                    {u.name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AgileEventLinkButton: React.FC<{
  event?: AgileEventDefinition | null;
  level?: OrgLevel;
  unit?: BaseOrgUnit;
  testId?: string;
  docTestId?: string;
  docLabel?: string;
}> = ({ event, level, unit, testId, docTestId, docLabel = 'Event Docs' }) => {
  const { navigateTo, openTeamHealthcheck } = useApp();
  const link = event?.link;
  const docUrl = event?.docUrl?.trim();
  if (!link && !docUrl) return null;

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
      {docUrl && (
        <a
          data-testid={docTestId}
          className="doc-link"
          style={{ fontSize: 10.5 }}
          href={docUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Event Documentation: ${docUrl}`}
        >
          📖 {docLabel}
        </a>
      )}
      {link?.type === 'internal' && link.viewId && (() => {
        const viewOpt = INTERNAL_VIEW_OPTIONS.find((v) => v.id === link.viewId);
        const label = link.label?.trim() || viewOpt?.label || link.viewId;
        return (
          <button
            type="button"
            data-testid={testId}
            className="btn btn-secondary btn-xs"
            style={{ padding: '1px 6px', fontSize: 10.5 }}
            title={`Open in-app supporting page: ${label}`}
            onClick={() => {
              if (link.viewId === 'healthcheck' && level && unit && !unit.isDefault) {
                openTeamHealthcheck(level, unit.id);
              } else {
                navigateTo(link.viewId!);
              }
            }}
          >
            ↗ {label}
          </button>
        );
      })()}
      {link?.type === 'external' && link.url && (
        <a
          data-testid={testId}
          className="doc-link"
          style={{ fontSize: 10.5 }}
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          title={`Supporting Event Page: ${link.url}`}
        >
          🔗 {link.label?.trim() || 'Supporting Event Page'}
        </a>
      )}
    </span>
  );
};

export const RetrospectiveEventBanner: React.FC<{
  level: OrgLevel;
  unit: BaseOrgUnit;
  editable: boolean;
}> = ({ level, unit, editable }) => {
  const { state, openDrawer } = useApp();
  const retro = getRetrospectiveEvent(state, level, unit);

  return (
    <div
      className="card"
      data-testid="wow-retrospective-banner"
      style={{
        marginBottom: 12,
        borderLeft: '4px solid var(--violet)',
        background: 'var(--violet-soft)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span className="badge badge-custom">🔄 All-Stages Retrospective Event</span>
            <strong style={{ fontSize: 13 }}>{retro.name}</strong>
            {retro.cadence && <span className="badge badge-standard">{retro.cadence}</span>}
          </div>
          {retro.purpose && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {retro.purpose}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <AgileEventLinkButton
            event={retro}
            level={level}
            unit={unit}
            testId="retrospective-event-link"
            docTestId="retrospective-event-doc"
            docLabel="Retro Docs"
          />
          {editable && (
            <button
              type="button"
              data-testid="edit-retrospective-btn"
              className="btn btn-secondary btn-xs"
              onClick={() =>
                openDrawer({
                  type: 'edit_retrospective',
                  level,
                  unitId: unit.id,
                  isDefault: !!unit.isDefault,
                })
              }
            >
              ✎ Edit Retrospective
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const RaciGrid: React.FC<{
  level: OrgLevel;
  unit: BaseOrgUnit;
  editable: boolean;
}> = ({ level, unit, editable }) => {
  const { state, openDrawer } = useApp();
  const roles = getEffectiveRolesForUnit(state, level, unit);
  const hc = !unit.isDefault ? getLatestHealthcheck(state, level, unit.id) : null;
  const smap = hc ? computeStageRagMap(level, hc.ratings) : null;
  const pw = computeUnitProcessWeightSummary(state, level, unit, getStageProcedure);
  const isClean = pw.flaggedStages.length === 0;

  return (
    <div>
      <RetrospectiveEventBanner level={level} unit={unit} editable={editable} />
      <div
        className="card"
        data-testid="process-weight-banner"
        style={{
          marginBottom: 12,
          borderLeft: `4px solid ${isClean ? 'var(--green)' : 'var(--amber)'}`,
          background: isClean ? 'var(--surface)' : 'var(--amber-bg)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <MetricPillarPill pillar="wow" />
            <strong style={{ fontSize: 13 }}>🪶 Process Weight &amp; Simplification Check</strong>
            {isClean ? (
              <RagBadge rag="green" label={`Lean · Avg ${pw.avgActiveRoles} A/R/C roles/stage`} />
            ) : (
              <RagBadge
                rag="amber"
                label={`${pw.flaggedStages.length} Stage${pw.flaggedStages.length === 1 ? '' : 's'} with Consultation Bloat / Heavy Weight`}
              />
            )}
          </div>
          <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
            Avg active roles (A/R/C): <strong>{pw.avgActiveRoles}</strong> · Threshold: ≥3 C or ≥5 R+C
          </span>
        </div>
        {!isClean ? (
          <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {pw.flaggedStages.map((s) => (
              <span key={s.stageId} className={`badge rag-${s.levelRag}`} title={s.warnings.join(' · ')}>
                ⚠️ {s.stage.code}: {s.warnings[0]}
              </span>
            ))}
          </div>
        ) : (
          <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-muted)' }}>
            No consultation bloat detected across all 7 stages — keep simplifying as you go.
          </div>
        )}
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ minWidth: 165 }}>Role</th>
            {STAGES.map((st) => {
              const proc = getStageProcedure(state, level, unit, st.id);
              const sop = SOPS[proc.sopId] || SOPS.sop_intake_pm;
              return (
                <th key={st.id} style={{ minWidth: 145, verticalAlign: 'top' }}>
                  <div style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{st.code}</div>
                  {smap && <div style={{ marginBottom: 6 }}><RagCompactBarCell dist={smap[st.id]} /></div>}
                  <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'none', color: 'var(--text)' }}>
                    {proc.name}
                  </div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      style={{ padding: '1px 5px', fontSize: 10.5, color: 'var(--violet)' }}
                      onClick={() => openDrawer({ type: 'sop', sopId: sop.id, stageCode: st.code, docUrl: proc.docUrl })}
                    >
                      📄 SOP
                    </button>
                    {proc.docUrl && (
                      <a
                        className="doc-link"
                        style={{ fontSize: 10.5 }}
                        href={proc.docUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Procedure Documentation: ${proc.docUrl}`}
                      >
                        🔗 Docs
                      </a>
                    )}
                    {editable && (
                      <button
                        type="button"
                        data-testid={`edit-proc-${st.id}`}
                        className="btn btn-secondary btn-xs"
                        style={{ padding: '1px 6px', fontSize: 10.5 }}
                        onClick={() =>
                          openDrawer({
                            type: 'edit_procedure',
                            level,
                            unitId: unit.id,
                            isDefault: !!unit.isDefault,
                            stageId: st.id,
                          })
                        }
                      >
                        ✎ Edit
                      </button>
                    )}
                  </div>
                  {proc.agileEvent && (
                    <div
                      data-testid={`stage-event-${st.id}`}
                      style={{
                        marginTop: 6,
                        paddingTop: 6,
                        borderTop: '1px dashed var(--border)',
                        textTransform: 'none',
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text)' }}>
                        🗓️ {proc.agileEvent.name}
                      </div>
                      {proc.agileEvent.cadence && (
                        <div style={{ fontSize: 10, color: 'var(--text-soft)', marginBottom: 3 }}>
                          {proc.agileEvent.cadence}
                        </div>
                      )}
                      <AgileEventLinkButton
                        event={proc.agileEvent}
                        level={level}
                        unit={unit}
                        testId={`stage-event-link-${st.id}`}
                        docTestId={`stage-event-doc-${st.id}`}
                        docLabel="Event Docs"
                      />
                    </div>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {roles.map((r) => (
            <tr key={r.id}>
              <td>
                <strong>{r.name}</strong>
              </td>
              {STAGES.map((st) => {
                const proc = getStageProcedure(state, level, unit, st.id);
                const code = proc.raci[r.id] || '';
                return (
                  <td key={st.id}>
                    {code ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`raci-pill raci-${code}`}>{code}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>{proc.notes[r.id] || ''}</span>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-soft)' }}>—</span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
};
