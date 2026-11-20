import React from 'react';
import { LEVEL_INFO, STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { resolveSingleTeamSelection } from '@/domain/orgHelpers';
import { downloadCsvFile, exportWowConfigCsv } from '@/domain/configCsvEngine';
import { LevelTag, RaciGrid, SingleTeamPickerCard } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const ConfigWowView: React.FC = () => {
  const { state, updateState, openDrawer, showToast } = useApp();
  const selected = resolveSingleTeamSelection(state, state.configWowTeam, true);

  const exportWowCsv = () => {
    const csv = exportWowConfigCsv(state, selected);
    const fname = selected
      ? `pdlc-wow-${selected.level}-${selected.isDefault ? 'default' : selected.unit.id}.csv`
      : 'pdlc-ways-of-working-and-goals.csv';
    downloadCsvFile(csv, fname);
    showToast(`Exported Ways of Working CSV template: ${fname}`);
  };

  const openWowCsvImport = () => {
    openDrawer({
      type: 'config_csv_import',
      section: 'wow',
      context: { selectedWowTarget: selected },
    });
  };

  if (!selected) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
            <h1 className="page-title">Configure Ways of Working &amp; Stage Goals</h1>
            <p className="page-desc">
              Select a level&apos;s <strong>Default Ways of Working</strong> or a specific team below to configure procedures, single-Accountable RACI, Named Versions, and Stage Goals.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={exportWowCsv}>
              📤 Export CSV
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={openWowCsvImport}>
              📥 Import CSV
            </button>
          </div>
        </div>
        <SingleTeamPickerCard
          mode="config_wow"
          allowDefault
          title="Select Default Ways of Working or a Team to Configure"
          subtitle="Choose Default Ways of Working for a level or pick a single team below:"
        />
      </div>
    );
  }

  const { level, unit, isDefault } = selected;
  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
          <h1 className="page-title">
            Configure Ways of Working &amp; Stage Goals — {unit.name} <LevelTag level={level} />{' '}
            {isDefault && <span className="badge badge-approved">Standard Default</span>}
          </h1>
          <p className="page-desc">
            Edit procedures, Documentation &amp; SOP links, Single-Accountable RACI, and per-level High-Level Stage Goals.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportWowCsv}>
            📤 Export CSV
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={openWowCsvImport}>
            📥 Import CSV
          </button>
          <span className="badge badge-custom">🏷️ Active: {unit.activeVersionName || 'Baseline'}</span>
        </div>
      </div>

      {state.pendingLessonBanner && (
        <div className="card" style={{ marginBottom: 14, borderLeft: '4px solid var(--violet)', background: 'var(--violet-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ fontSize: 12.5 }}>
            <strong style={{ color: 'var(--violet)' }}>💡 Delivery Lesson Context ({state.pendingLessonBanner.key}):</strong>{' '}
            {state.pendingLessonBanner.recommendation}
          </div>
          <button type="button" className="btn btn-ghost btn-xs" onClick={() => updateState((p) => ({ ...p, pendingLessonBanner: null }))}>
            ✕ Dismiss
          </button>
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <RaciGrid level={level} unit={unit} editable />
      </div>

      <div className="card">
        <h2 className="card-title">High-Level Stage Goals — {LEVEL_INFO[level].label} Level</h2>
        <div className="stack" style={{ gap: 8 }}>
          {STAGES.map((st) => (
            <div key={st.id} style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 10, alignItems: 'center' }}>
              <span className="badge badge-standard">{st.code}</span>
              <input
                type="text"
                value={state.stageGoals[level][st.id]}
                onChange={(e) => {
                  const val = e.target.value;
                  updateState((prev) => ({
                    ...prev,
                    stageGoals: {
                      ...prev.stageGoals,
                      [level]: { ...prev.stageGoals[level], [st.id]: val },
                    },
                  }));
                }}
                onBlur={() => showToast('Updated high-level stage goal.')}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
