import React from 'react';
import { useApp } from '@/state/AppContext';
import { resolveSingleTeamSelection } from '@/domain/orgHelpers';
import { LevelTag, SingleTeamPickerCard } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const WaysOfWorkingHistoryView: React.FC = () => {
  const { state, openDrawer } = useApp();
  const selected = resolveSingleTeamSelection(state, state.wowReadTarget, true);

  if (!selected) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
            <h1 className="page-title">Ways of Working History</h1>
            <p className="page-desc">
              Select a level&apos;s <strong>Default Ways of Working</strong> or a specific team to inspect its chronological named version history and Before vs. After impact.
            </p>
          </div>
        </div>
        <SingleTeamPickerCard
          mode="audit"
          allowDefault
          title="Select Default Ways of Working or a Team"
          subtitle="Choose a level default or pick a specific team below:"
        />
      </div>
    );
  }

  const { level, unit, isDefault } = selected;
  const versions = state.approachVersions
    .filter((v) => v.level === level && v.unitId === unit.id)
    .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
          <h1 className="page-title">
            Ways of Working History — {unit.name} <LevelTag level={level} />{' '}
            {isDefault && <span className="badge badge-approved">Standard Default</span>}
          </h1>
          <p className="page-desc">
            Read-only chronological history of descriptively named (never numbered) Ways of Working updates for{' '}
            <strong>{unit.name}</strong>.
          </p>
        </div>
      </div>
      <div className="card">
        <table className="data-table">
          <thead>
            <tr>
              <th>Named Version</th>
              <th>Date</th>
              <th>Author</th>
              <th>Stage</th>
              <th>Summary</th>
            </tr>
          </thead>
          <tbody>
            {versions.length ? (
              versions.map((v) => (
                <tr key={v.id}>
                  <td>
                    <button
                      type="button"
                      data-testid="history-version-btn"
                      className="btn btn-ghost btn-xs"
                      style={{ background: 'var(--violet-soft)', color: 'var(--violet)', fontWeight: 700 }}
                      onClick={() => openDrawer({ type: 'version', versionId: v.id })}
                    >
                      🏷️ {v.name} ↗
                    </button>
                  </td>
                  <td style={{ fontFamily: 'var(--mono)' }}>{v.effectiveDate}</td>
                  <td>{v.author}</td>
                  <td>{v.area}</td>
                  <td>{v.summary}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-soft)' }}>
                  No versions logged yet for this selection.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
