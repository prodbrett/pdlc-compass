import React from 'react';
import type {
  BaseOrgUnit,
  DeviationStatus,
  OrgLevel,
  OutcomeRating,
  RagDistribution,
  RagScore,
} from '@/types/pdlc';
import { LEVEL_INFO, SOPS, STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { computeStageRagMap } from '@/domain/qualityModel';
import { getEffectiveRolesForUnit, getLatestHealthcheck, getStageProcedure, getUnitsForLevel } from '@/domain/orgHelpers';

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

export const RagBadge: React.FC<{ rag: RagScore; label: string }> = ({ rag, label }) => (
  <span className={`badge rag-${rag}`}>{label}</span>
);

export const RagDistLozenges: React.FC<{ dist: RagDistribution }> = ({ dist }) => (
  <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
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
  const tip = `Green: ${dist.green}/${dist.total} (${dist.greenPct}%) · Amber: ${dist.amber}/${dist.total} (${dist.amberPct}%) · Red: ${dist.red}/${dist.total} (${dist.redPct}%)`;
  let caption = 'No checks';
  let color = 'var(--text-soft)';
  if (dist.total > 0) {
    if (dist.red > 0) {
      caption = `${dist.red} Red · ${dist.greenPct}% G`;
      color = 'var(--red-text)';
    } else if (dist.amber > 0) {
      caption = `${dist.greenPct}% G · ${dist.amberPct}% A`;
      color = 'var(--amber-text)';
    } else {
      caption = '100% Green';
      color = 'var(--green-text)';
    }
  }
  return (
    <div className="rag-mini-wrap" title={tip}>
      <div className="rag-mini-bar">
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

export const OkrAttainmentCounts: React.FC<{ green: number; amber: number; red: number }> = ({
  green,
  amber,
  red,
}) => (
  <div className="kpi-value">
    <span className="kpi-pair">
      <span>{green}</span>
      <span className="badge rag-green" title={`Goals Met or Exceeded: ${green}`}>
        Met/Exceeded
      </span>
    </span>
    <span className="kpi-pair">
      <span>{amber}</span>
      <span className="badge rag-amber" title={`Minimums Met: ${amber}`}>
        Min Met
      </span>
    </span>
    <span className="kpi-pair">
      <span>{red}</span>
      <span className="badge rag-red" title={`Below Minimum: ${red}`}>
        Below Min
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

export const RaciGrid: React.FC<{
  level: OrgLevel;
  unit: BaseOrgUnit;
  editable: boolean;
}> = ({ level, unit, editable }) => {
  const { state, openDrawer } = useApp();
  const roles = getEffectiveRolesForUnit(state, level, unit);
  const hc = !unit.isDefault ? getLatestHealthcheck(state, level, unit.id) : null;
  const smap = hc ? computeStageRagMap(level, hc.ratings) : null;

  return (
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
  );
};
