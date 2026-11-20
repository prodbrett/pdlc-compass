import React from 'react';
import { LEVEL_INFO, SOPS, STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { computeCopPeerInsights, resolveCopPeers } from '@/domain/compareEngine';
import { computeStageRagMap } from '@/domain/qualityModel';
import { getLatestHealthcheck, getStageProcedure } from '@/domain/orgHelpers';
import { LevelTag, RagBadge, RagCompactBarCell } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const CompareView: React.FC = () => {
  const { state, openDrawer, logCopInsightAction } = useApp();
  const { level, peers, selectedId, scopeContextLabel } = resolveCopPeers(state);
  const insights = computeCopPeerInsights(state, level, peers);

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
          <h1 className="page-title">
            Community of Practice — Peer Benchmarking <LevelTag level={level} />
          </h1>
          <p className="page-desc">
            Comparing <strong>{peers.length} {LEVEL_INFO[level].label}{peers.length === 1 ? '' : 's'}</strong> {scopeContextLabel} to spot approved procedures to adopt and peer coaching matches.
          </p>
        </div>
      </div>

      {peers.length >= 2 && (
        <div className="two-col" style={{ marginBottom: 16 }}>
          <div className="card" style={{ borderTop: '3px solid var(--primary)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)' }}>
              💡 Approved Procedures to Adopt
            </div>
            <h3 className="card-title">Different Procedures Achieving Stronger RAG</h3>
            {insights.adoptRecs.length ? (
              <div className="stack" style={{ gap: 8 }}>
                {insights.adoptRecs.map((r) => {
                  const sop = SOPS[r.procedure.sopId] || SOPS.sop_intake_pm;
                  return (
                    <div key={`adopt_${r.learner.id}_${r.stage.id}`} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 3, background: 'var(--bg-canvas)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        <span>
                          <span className="badge badge-standard">{r.stage.code}</span>{' '}
                          <strong>{r.learner.name}</strong>{' '}
                          <RagBadge rag={r.learnerDist.red > 0 ? 'red' : 'amber'} label={`${r.learnerDist.greenPct}% G`} />
                        </span>
                        <span style={{ display: 'inline-flex', gap: 5 }}>
                          <button type="button" className="btn btn-ghost btn-xs" style={{ color: 'var(--violet)' }} onClick={() => openDrawer({ type: 'sop', sopId: sop.id, stageCode: r.stage.code, docUrl: r.procedure.docUrl })}>
                            📄 Inspect SOP
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => logCopInsightAction('adopt', level, r.learner.id, r.stage.id, r.mentor.name, r.procedure.name)}
                          >
                            🎯 Log Adoption Action
                          </button>
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Consider <strong>{r.mentor.name}</strong>&apos;s <strong>{r.procedure.name}</strong> ({r.mentorDist.greenPct}% G).
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12.5, color: 'var(--text-soft)' }}>All peers currently use aligned standard procedures.</div>
            )}
          </div>

          <div className="card" style={{ borderTop: '3px solid var(--green)' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--green-text)' }}>
              🤝 Peer Coaching Matches
            </div>
            <h3 className="card-title">Same Procedure Applied More Successfully</h3>
            {insights.pairRecs.length ? (
              <div className="stack" style={{ gap: 8 }}>
                {insights.pairRecs.map((r) => {
                  const sop = SOPS[r.procedure.sopId] || SOPS.sop_intake_pm;
                  return (
                    <div key={`pair_${r.learner.id}_${r.stage.id}`} style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 3, background: 'var(--bg-canvas)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        <span>
                          <span className="badge badge-standard">{r.stage.code}</span>{' '}
                          <strong>{r.learner.name}</strong>{' '}
                          <RagBadge rag={r.learnerDist.red > 0 ? 'red' : 'amber'} label={`${r.learnerDist.greenPct}% G`} />
                        </span>
                        <span style={{ display: 'inline-flex', gap: 5 }}>
                          <button type="button" className="btn btn-ghost btn-xs" style={{ color: 'var(--violet)' }} onClick={() => openDrawer({ type: 'sop', sopId: sop.id, stageCode: r.stage.code, docUrl: r.procedure.docUrl })}>
                            📄 Shared SOP
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-xs"
                            onClick={() => logCopInsightAction('pair', level, r.learner.id, r.stage.id, r.mentor.name, r.procedure.name)}
                          >
                            🎯 Log Coaching Action
                          </button>
                        </span>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        Shares <strong>{r.procedure.name}</strong> with <strong>{r.mentor.name}</strong> ({r.mentorDist.greenPct}% G).
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: 12.5, color: 'var(--text-soft)' }}>No large RAG gaps detected between peers using the same procedure.</div>
            )}
          </div>
        </div>
      )}

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Stage</th>
              {peers.map((u) => {
                const hc = getLatestHealthcheck(state, level, u.id);
                return (
                  <th key={u.id} style={u.id === selectedId ? { background: 'var(--primary-soft)' } : undefined}>
                    {u.name}
                    <div style={{ fontSize: 11, color: 'var(--primary)' }}>TTE {hc.tteDays}d · TTM {hc.ttmDays}d</div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {STAGES.map((st) => (
              <tr key={st.id}>
                <td><strong>{st.code}</strong></td>
                {peers.map((u) => {
                  const hc = getLatestHealthcheck(state, level, u.id);
                  const smap = computeStageRagMap(level, hc.ratings)[st.id];
                  const proc = getStageProcedure(state, level, u, st.id);
                  const sop = SOPS[proc.sopId] || SOPS.sop_intake_pm;
                  return (
                    <td key={u.id}>
                      <RagCompactBarCell dist={smap} />
                      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 6, display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                        <span>{proc.name}</span>
                        <span className={`badge ${proc.isCustom ? 'badge-custom' : 'badge-standard'}`} style={{ fontSize: 9 }}>
                          {proc.isCustom ? 'Custom' : 'Default'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        style={{ padding: '1px 4px', fontSize: 11, color: 'var(--violet)' }}
                        onClick={() => openDrawer({ type: 'sop', sopId: sop.id, stageCode: st.code, docUrl: proc.docUrl })}
                      >
                        📄 SOP
                      </button>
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
