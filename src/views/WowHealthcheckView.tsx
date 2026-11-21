import React, { useEffect, useState } from 'react';
import type { RagScore, StageId } from '@/types/pdlc';
import { LEVEL_INFO, STAGES, STANDARD_CHECKS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { ACTION_WIP_LIMIT, computeStageRagMap, computeStandardRagDist } from '@/domain/qualityModel';
import { getLatestHealthcheck, resolveSingleTeamSelection } from '@/domain/orgHelpers';
import { LevelTag, RagBadge, RagDistLozenges, SingleTeamPickerCard } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const WowHealthcheckView: React.FC = () => {
  const { state, updateState, openDrawer, showToast, toggleImprovementAction, updateImprovementActionImpact } = useApp();
  const selected = resolveSingleTeamSelection(state, state.wowHealthcheckTeam, false);

  const [metaDate, setMetaDate] = useState('2026-11-19');
  const [metaLabel, setMetaLabel] = useState('Nov 2026 Check-in');
  const [metaFacilitator, setMetaFacilitator] = useState('Agile Coach');
  const [draftRatings, setDraftRatings] = useState<Record<string, RagScore>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [draftCustomRatings, setDraftCustomRatings] = useState<Record<string, RagScore>>({});
  const [draftActions, setDraftActions] = useState<Array<{ stageId: StageId; text: string; owner: string; targetDate: string }>>([]);
  const [newActText, setNewActText] = useState('');
  const [newActStage, setNewActStage] = useState<StageId>('ready');
  const [newActOwner, setNewActOwner] = useState('');
  const [newActDate, setNewActDate] = useState('2026-12-15');

  const selKey = selected ? `${selected.level}:${selected.unit.id}` : '';
  useEffect(() => {
    if (!selected) return;
    const latest = getLatestHealthcheck(state, selected.level, selected.unit.id);
    setDraftRatings({ ...latest.ratings });
    setDraftNotes({ ...(latest.checkNotes || {}) });
    setDraftCustomRatings({});
    setDraftActions([]);
    setMetaDate('2026-11-19');
    setMetaLabel('Nov 2026 Check-in');
    setMetaFacilitator(latest.facilitator || 'Agile Coach');
  }, [selKey]);

  if (!selected) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
            <h1 className="page-title">Ways of Working Healthcheck</h1>
            <p className="page-desc">
              Select a single team below to run its <strong>Ways of Working Healthcheck</strong> (strictly that team&apos;s level-specific checks; no child teams, no TTM/TTE inputs).
            </p>
          </div>
        </div>
        <SingleTeamPickerCard
          mode="healthcheck"
          allowDefault={false}
          title="Select Your Team to Begin"
          subtitle="Choose your team using the single-team selector above or pick directly from the organizational levels below:"
        />
      </div>
    );
  }

  const { level, unit } = selected;
  const latest = getLatestHealthcheck(state, level, unit.id);
  const prevRatings = latest.ratings || {};
  const stdDist = computeStandardRagDist(level, draftRatings);
  const prevDist = computeStandardRagDist(level, prevRatings);
  const stageMap = computeStageRagMap(level, draftRatings);
  const unitCustom = state.customChecks.filter((c) => c.level === level && c.unitId === unit.id);
  const carriedActions = state.improvementActions.filter((a) => a.level === level && a.unitId === unit.id);
  const greenDelta = (stdDist.bluePct + stdDist.greenPct) - (prevDist.bluePct + prevDist.greenPct);

  const addDraftAction = () => {
    if (!newActText.trim()) return;
    const nextOpenTotal = carriedActions.filter((a) => a.status !== 'done').length + draftActions.length + 1;
    setDraftActions((prev) => [
      ...prev,
      {
        stageId: newActStage,
        text: newActText.trim(),
        owner: newActOwner.trim() || 'Team Lead',
        targetDate: newActDate || '2026-12-15',
      },
    ]);
    setNewActText('');
    setNewActOwner('');
    if (nextOpenTotal > ACTION_WIP_LIMIT) {
      showToast(`Action WIP Guard: ${nextOpenTotal} open actions exceed recommended max of ${ACTION_WIP_LIMIT}.`);
    }
  };

  const handleSave = () => {
    updateState((prev) => ({
      ...prev,
      customChecks: prev.customChecks.map((c) =>
        draftCustomRatings[c.id] ? { ...c, latestRag: draftCustomRatings[c.id] } : c
      ),
      improvementActions: [
        ...draftActions.map((a, i) => ({
          id: `act_${Date.now()}_${i}`,
          level,
          unitId: unit.id,
          stageId: a.stageId,
          text: a.text,
          owner: a.owner,
          targetDate: a.targetDate,
          status: 'open' as const,
        })),
        ...prev.improvementActions,
      ],
      healthchecks: [
        ...prev.healthchecks,
        {
          id: `hc_${Date.now()}`,
          level,
          unitId: unit.id,
          label: metaLabel.trim() || 'Check-in',
          recordedAt: metaDate || '2026-11-19',
          facilitator: metaFacilitator.trim() || 'Agile Coach',
          tteDays: latest.tteDays,
          ttmDays: latest.ttmDays,
          ratings: { ...draftRatings },
          checkNotes: { ...draftNotes },
        },
      ],
    }));
    setDraftActions([]);
    showToast(`Saved Ways of Working Healthcheck & actions for ${unit.name}.`);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
          <h1 className="page-title">
            Ways of Working Healthcheck — {unit.name} <LevelTag level={level} />
          </h1>
          <p className="page-desc">
            Assessing <strong>{LEVEL_INFO[level].label}-level</strong> Ways of Working checks strictly for{' '}
            <strong>{unit.name}</strong>. Capture RAG ratings, evidence notes on Amber/Red checks, and Improvement Actions.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={handleSave}>
          💾 Save Healthcheck &amp; Actions
        </button>
      </div>

      <div className="card metric-section-wow" style={{ marginBottom: 16, background: 'var(--pillar-wow-bg)', borderColor: 'var(--pillar-wow)' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--pillar-wow-text)', textTransform: 'uppercase' }}>
              🧭 WoW Standard Checks RAG Distribution (Charted)
            </div>
            <div style={{ marginTop: 4, display: 'flex', gap: 8, alignItems: 'center' }}>
              <RagDistLozenges dist={stdDist} />
              {greenDelta !== 0 && (
                <RagBadge rag={greenDelta > 0 ? 'green' : 'red'} label={`${greenDelta > 0 ? '+' : ''}${greenDelta}% vs prev`} />
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--primary-text-soft)', marginTop: 4 }}>
              <strong>Blue:</strong> Measure exceeded &amp; no longer adding value to measure (candidate to retire).
            </div>
          </div>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--violet)', textTransform: 'uppercase' }}>
              🌱 Custom (Not Charted)
            </div>
            <div style={{ fontWeight: 700, marginTop: 4 }}>{unitCustom.length} team checks</div>
          </div>
          <div>
            <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--text-soft)', textTransform: 'uppercase' }}>
              🎯 Improvement Actions
            </div>
            <div style={{ fontWeight: 700, marginTop: 4 }}>
              {carriedActions.filter((a) => a.status === 'open').length + draftActions.length} open
            </div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-strong)' }}>
          <div className="form-field" style={{ margin: 0 }}>
            <label htmlFor="hcMetaDate">Check-in Date</label>
            <input id="hcMetaDate" type="date" value={metaDate} onChange={(e) => setMetaDate(e.target.value)} />
          </div>
          <div className="form-field" style={{ margin: 0 }}>
            <label htmlFor="hcMetaLabel">Check-in Label</label>
            <input id="hcMetaLabel" type="text" value={metaLabel} onChange={(e) => setMetaLabel(e.target.value)} />
          </div>
          <div className="form-field" style={{ margin: 0 }}>
            <label htmlFor="hcMetaFacilitator">Facilitator</label>
            <input id="hcMetaFacilitator" type="text" value={metaFacilitator} onChange={(e) => setMetaFacilitator(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="stack" style={{ marginBottom: 16 }}>
        {STAGES.map((stage) => {
          const stdMs = STANDARD_CHECKS.filter((m) => m.level === level && m.stageId === stage.id);
          const custMs = unitCustom.filter((c) => c.stageId === stage.id);
          const info = stageMap[stage.id];
          return (
            <div key={stage.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 10 }}>
                <div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <strong>{stage.code}</strong>
                    <RagDistLozenges dist={info} />
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-soft)', marginTop: 3 }}>
                    <strong>Goal:</strong> {state.stageGoals[level][stage.id]}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-xs"
                  onClick={() => openDrawer({ type: 'add_custom_check', level, unitId: unit.id, stageId: stage.id })}
                >
                  + Add Custom Check
                </button>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {stdMs.map((m) => {
                  const cur = draftRatings[m.id] || 'amber';
                  const prev = prevRatings[m.id];
                  const noteVal = draftNotes[m.id] || '';
                  const showNote = cur === 'red' || cur === 'amber' || !!noteVal;
                  return (
                    <div key={m.id} style={{ padding: '10px 12px', border: `1px solid ${cur === 'red' ? 'var(--red)' : 'var(--border)'}`, borderRadius: 6, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span>{m.name}</span>
                            <span className="badge badge-standard" style={{ fontSize: 9.5 }}>Standard</span>
                            {prev && (
                              <span style={{ fontSize: 10.5, color: 'var(--text-soft)' }}>
                                Prev ({latest.recordedAt.slice(5)}): <RagBadge rag={prev} label={prev.toUpperCase()} />
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                            <span style={{ color: 'var(--green-text)' }}>G:</span> {m.green} ·{' '}
                            <span style={{ color: 'var(--red-text)' }}>R:</span> {m.red}
                          </div>
                        </div>
                        <div className="rag-group">
                          {(['red', 'amber', 'green', 'blue'] as RagScore[]).map((rv) => (
                            <button
                              key={rv}
                              type="button"
                              className={`rag-choice${cur === rv ? ` sel-${rv}` : ''}`}
                              title={rv === 'blue' ? 'Blue — Exceeded: no longer adding value to measure' : undefined}
                              onClick={() => setDraftRatings((p) => ({ ...p, [m.id]: rv }))}
                            >
                              {rv[0].toUpperCase() + rv.slice(1)}
                            </button>
                          ))}
                        </div>
                      </div>
                      {showNote && (
                        <input
                          type="text"
                          value={noteVal}
                          placeholder={`Capture evidence or root cause for this ${cur} check...`}
                          onChange={(e) => setDraftNotes((p) => ({ ...p, [m.id]: e.target.value }))}
                        />
                      )}
                    </div>
                  );
                })}
                {custMs.map((c) => {
                  const cur = draftCustomRatings[c.id] || c.latestRag;
                  return (
                    <div key={c.id} style={{ padding: '10px 12px', border: '1px dashed var(--violet-bold)', borderRadius: 6, background: 'var(--violet-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--violet)' }}>
                          🌱 {c.name} <span className="badge badge-custom" style={{ fontSize: 9.5 }}>Custom · Excluded from Charts</span>
                        </div>
                      </div>
                      <div className="rag-group">
                        {(['red', 'amber', 'green', 'blue'] as RagScore[]).map((rv) => (
                          <button
                            key={rv}
                            type="button"
                            className={`rag-choice${cur === rv ? ` sel-${rv}` : ''}`}
                            title={rv === 'blue' ? 'Blue — Exceeded: no longer adding value to measure' : undefined}
                            onClick={() => setDraftCustomRatings((p) => ({ ...p, [c.id]: rv }))}
                          >
                            {rv[0].toUpperCase() + rv.slice(1)}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Improvement Actions */}
      {(() => {
        const totalOpenWip = carriedActions.filter((a) => a.status !== 'done').length + draftActions.length;
        const wipExceeded = totalOpenWip > ACTION_WIP_LIMIT;
        return (
          <div className="card" style={{ borderLeft: '4px solid var(--violet)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
              <div>
                <h2 className="card-title" style={{ marginBottom: 2 }}>🎯 Improvement Actions (Inspect → Adapt)</h2>
                <p className="card-sub" style={{ margin: 0 }}>
                  Close actions with <strong>Verified Impact</strong> and respect the <strong>Action WIP Guard (≤{ACTION_WIP_LIMIT} open)</strong>.
                </p>
              </div>
              <span
                data-testid="action-wip-badge"
                className={`badge ${wipExceeded ? 'rag-red' : totalOpenWip === ACTION_WIP_LIMIT ? 'rag-amber' : 'rag-green'}`}
              >
                Action WIP: {totalOpenWip} / {ACTION_WIP_LIMIT}
              </span>
            </div>

            {wipExceeded && (
              <div
                data-testid="action-wip-warning"
                style={{
                  padding: '8px 11px',
                  marginBottom: 12,
                  borderRadius: 'var(--radius)',
                  background: 'var(--red-bg)',
                  border: '1px solid var(--red)',
                  color: 'var(--red-text)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                ⚠️ Action WIP Guard Exceeded ({totalOpenWip} open vs. recommended max {ACTION_WIP_LIMIT}): Finish and verify impact on existing actions before adding more.
              </div>
            )}

            {carriedActions.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)', marginBottom: 6 }}>
                  Carried Forward from Previous Check-ins
                </div>
                <div className="stack" style={{ gap: 6 }}>
                  {carriedActions.map((a) => (
                    <div key={a.id} style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 3, background: 'var(--bg-canvas)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <label style={{ display: 'flex', justifyContent: 'space-between', gap: 8, cursor: 'pointer', flexWrap: 'wrap' }}>
                        <span style={{ display: 'flex', gap: 8, alignItems: 'center', textDecoration: a.status === 'done' ? 'line-through' : 'none' }}>
                          <input type="checkbox" checked={a.status === 'done'} onChange={(e) => toggleImprovementAction(a.id, e.target.checked)} />
                          <span className="badge badge-standard">{a.stageId.toUpperCase().replace('_', ' ')}</span>
                          <strong>{a.text}</strong>
                        </span>
                        <span style={{ fontSize: 11.5, color: 'var(--text-soft)' }}>
                          {a.owner} · {a.targetDate}{' '}
                          {a.status === 'done' ? <RagBadge rag="green" label="Done · Verified" /> : <RagBadge rag="amber" label="Open" />}
                        </span>
                      </label>
                      {a.status === 'done' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 22 }}>
                          <label htmlFor={`impact-${a.id}`} style={{ fontSize: 11, fontWeight: 700, color: 'var(--green-text)', whiteSpace: 'nowrap' }}>
                            ✓ Verified Impact:
                          </label>
                          <input
                            id={`impact-${a.id}`}
                            data-testid={`verified-impact-input-${a.id}`}
                            type="text"
                            style={{ flex: 1, fontSize: 11.5, padding: '4px 8px' }}
                            value={a.verifiedImpact || ''}
                            placeholder="Describe verified RAG/flow impact (e.g., READY turned Green, TTM -3d)..."
                            onChange={(e) => updateImprovementActionImpact(a.id, e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {draftActions.length > 0 && (
              <div className="stack" style={{ gap: 6, marginBottom: 12 }}>
                {draftActions.map((a, idx) => (
                  <div key={`${a.text}_${idx}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', border: '1px solid var(--violet-bold)', borderRadius: 3, background: 'var(--violet-soft)' }}>
                    <span><strong>{a.stageId.toUpperCase()}</strong>: {a.text} ({a.owner} · {a.targetDate})</span>
                    <button type="button" className="btn btn-ghost btn-xs" onClick={() => setDraftActions((p) => p.filter((_, i) => i !== idx))}>✕</button>
                  </div>
                ))}
              </div>
            )}

            <div className="hc-action-form">
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="newHcActText">New Improvement Action</label>
                <input id="newHcActText" type="text" value={newActText} onChange={(e) => setNewActText(e.target.value)} placeholder="e.g., Introduce 3-Amigos slicing before READY exit..." />
              </div>
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="newHcActStage">Stage</label>
                <select id="newHcActStage" value={newActStage} onChange={(e) => setNewActStage(e.target.value as StageId)}>
                  {STAGES.map((s) => <option key={s.id} value={s.id}>{s.code}</option>)}
                </select>
              </div>
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="newHcActOwner">Owner</label>
                <input id="newHcActOwner" type="text" value={newActOwner} onChange={(e) => setNewActOwner(e.target.value)} placeholder="Name..." />
              </div>
              <div className="form-field" style={{ margin: 0 }}>
                <label htmlFor="newHcActDate">Target Date</label>
                <input id="newHcActDate" type="date" value={newActDate} onChange={(e) => setNewActDate(e.target.value)} />
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addDraftAction}>+ Add Action</button>
            </div>
          </div>
        );
      })()}

      <div className="sticky-save-bar" data-testid="sticky-save-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
          <strong>{unit.name}</strong>
          <RagDistLozenges dist={stdDist} />
          {draftActions.length > 0 && (
            <span className="badge badge-custom">+{draftActions.length} new action{draftActions.length === 1 ? '' : 's'}</span>
          )}
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
          💾 Save Changes
        </button>
      </div>
    </div>
  );
};
