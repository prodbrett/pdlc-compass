import React from 'react';
import { LEVEL_INFO, SOPS, STAGES, STANDARD_CHECKS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { getEffectiveRolesForUnit, getStageProcedure, resolveSingleTeamSelection } from '@/domain/orgHelpers';
import {
  AgileEventLinkButton,
  LevelTag,
  RetrospectiveEventBanner,
  SingleTeamPickerCard,
} from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const PlaybooksView: React.FC = () => {
  const { state, updateState, openDrawer } = useApp();
  const selected = resolveSingleTeamSelection(state, state.wowReadTarget, true);

  if (!selected) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
            <h1 className="page-title">Playbooks</h1>
            <p className="page-desc">
              Select a level&apos;s <strong>Default Ways of Working</strong> or a specific team and role to view an actionable guide across all 7 PDLC stages.
            </p>
          </div>
        </div>
        <SingleTeamPickerCard
          mode="onboarding"
          allowDefault
          title="Select Default Ways of Working or a Team"
          subtitle="Choose a level default or pick a specific team below:"
        />
      </div>
    );
  }

  const { level, unit, isDefault } = selected;
  const roles = getEffectiveRolesForUnit(state, level, unit);
  const role = roles.find((r) => r.id === state.onboardingRoleId) || roles[0];
  const assignedHolder = !isDefault ? unit.blueprintAssignments?.[role.id] || '' : '';

  const stageCards = STAGES.map((st, idx) => {
    const proc = getStageProcedure(state, level, unit, st.id);
    const code = proc.raci[role.id] || '';
    const isActive = code === 'A' || code === 'R';
    return { st, idx, proc, code, isActive };
  });
  const activeCount = stageCards.filter((s) => s.isActive).length;
  const shown = state.onboardingOnlyActiveStages ? stageCards.filter((s) => s.isActive) : stageCards;

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
          <h1 className="page-title">
            Playbooks — {unit.name} <LevelTag level={level} />{' '}
            {isDefault && <span className="badge badge-approved">Standard Default</span>}
          </h1>
          <p className="page-desc">
            Actionable playbook for <strong>{role.name}</strong>
            {assignedHolder ? ` (${assignedHolder})` : ''} covering procedures, in-app SOP checklists, stage collaborators, and quality standards.
          </p>
        </div>
        <div className="seg">
          <button
            type="button"
            className={!state.onboardingOnlyActiveStages ? 'active' : ''}
            onClick={() => updateState((p) => ({ ...p, onboardingOnlyActiveStages: false }))}
          >
            All 7 Stages
          </button>
          <button
            type="button"
            className={state.onboardingOnlyActiveStages ? 'active' : ''}
            onClick={() => updateState((p) => ({ ...p, onboardingOnlyActiveStages: true }))}
          >
            Active Only · A/R ({activeCount})
          </button>
        </div>
      </div>

      <RetrospectiveEventBanner level={level} unit={unit} editable={false} />

      <div className="stack">
        {shown.map(({ st, idx, proc, code, isActive }) => {
          const sop = SOPS[proc.sopId] || SOPS.sop_intake_pm;
          const stdChecks = STANDARD_CHECKS.filter((m) => m.level === level && m.stageId === st.id);
          const collaborators = roles.filter(
            (r) => r.id !== role.id && (proc.raci[r.id] === 'A' || proc.raci[r.id] === 'R')
          );

          return (
            <div key={st.id} className="card" style={isActive ? { borderLeft: '4px solid var(--primary)' } : undefined}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                <div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>STAGE {idx + 1} · {st.code}</span>
                    <span className={`badge ${proc.isCustom ? 'badge-custom' : 'badge-standard'}`} style={{ fontSize: 9.5 }}>
                      {proc.isCustom ? 'Custom Procedure' : 'Default Baseline'}
                    </span>
                  </div>
                  <h3 style={{ margin: '3px 0 4px' }}>{proc.name}</h3>
                  <div style={{ fontSize: 12, color: 'var(--text-soft)', marginBottom: 5 }}>
                    <strong>Stage Goal:</strong> {state.stageGoals[level][st.id]}
                  </div>
                  <div style={{ fontSize: 12.5, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong>Your Role ({role.name}):</strong>
                    {code ? <span className={`raci-pill raci-${code}`}>{code}</span> : <span className="badge badge-standard">Not directly assigned</span>}
                    <span style={{ color: 'var(--text-muted)' }}>{proc.notes[role.id] || ''}</span>
                  </div>
                  {proc.agileEvent && (
                    <div style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 6 }}>
                      <strong>🗓️ Key Agile Event:</strong>
                      <span>{proc.agileEvent.name}</span>
                      {proc.agileEvent.cadence && <span className="badge badge-standard">{proc.agileEvent.cadence}</span>}
                      <AgileEventLinkButton event={proc.agileEvent} level={level} unit={unit} />
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-xs"
                    onClick={() => openDrawer({ type: 'sop', sopId: sop.id, stageCode: st.code, docUrl: proc.docUrl })}
                  >
                    📄 Open SOP Checklist
                  </button>
                  {proc.docUrl && (
                    <a className="btn btn-secondary btn-xs" href={proc.docUrl} target="_blank" rel="noopener noreferrer">
                      🔗 Documentation
                    </a>
                  )}
                </div>
              </div>

              {collaborators.length > 0 && (
                <div style={{ paddingTop: 8, borderTop: '1px solid var(--border)', marginBottom: 8 }}>
                  <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)', marginBottom: 5 }}>
                    Key Stage Collaborators (Accountable &amp; Responsible)
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {collaborators.map((r) => {
                      const rCode = proc.raci[r.id];
                      const person = !isDefault ? unit.blueprintAssignments?.[r.id] || '' : '';
                      return (
                        <span key={r.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 7px', border: '1px solid var(--border)', borderRadius: 3, background: 'var(--bg-canvas)', fontSize: 11.5 }}>
                          <span className={`raci-pill raci-${rCode}`} style={{ height: 18, minWidth: 18, fontSize: 10 }}>{rCode}</span>
                          <strong>{r.name}</strong>
                          {person && <span style={{ color: 'var(--text-soft)' }}>({person})</span>}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {stdChecks.length > 0 && (
                <div className="sop-box">
                  <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--green-text)', marginBottom: 4 }}>
                    ✓ What Good Looks Like ({LEVEL_INFO[level].label} Quality Criteria)
                  </div>
                  {stdChecks.map((m) => (
                    <div key={m.id} style={{ fontSize: 11.5, marginBottom: 3 }}>
                      <strong>{m.name}:</strong> <span style={{ color: 'var(--green-text)' }}>Green:</span> {m.green} ·{' '}
                      <span style={{ color: 'var(--red-text)' }}>Avoid:</span> {m.red}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
