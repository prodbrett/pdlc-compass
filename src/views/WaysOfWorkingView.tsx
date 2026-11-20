import React from 'react';
import { LEVEL_INFO } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { resolveSingleTeamSelection } from '@/domain/orgHelpers';
import { LevelTag, RaciGrid, SingleTeamPickerCard } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const WaysOfWorkingView: React.FC = () => {
  const { state } = useApp();
  const selected = resolveSingleTeamSelection(state, state.wowReadTarget, true);

  if (!selected) {
    return (
      <div>
        <div className="page-header">
          <div>
            <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="wow" /></div>
            <h1 className="page-title">Ways of Working</h1>
            <p className="page-desc">
              Select a level&apos;s <strong>Default Ways of Working</strong> or an individual team to inspect its RACI matrix, procedures, Documentation links, and SOP checklists.
            </p>
          </div>
        </div>
        <SingleTeamPickerCard
          mode="grid"
          allowDefault
          title="Select Default Ways of Working or a Team"
          subtitle="Choose a level default or pick a specific team below:"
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
            Ways of Working — {unit.name} <LevelTag level={level} />{' '}
            {isDefault && <span className="badge badge-approved">Standard Default</span>}
          </h1>
          <p className="page-desc">
            Read-only procedures, single-Accountable RACI, Documentation links, and SOP checklists for{' '}
            <strong>{isDefault ? `${LEVEL_INFO[level].label} Default Ways of Working` : unit.name}</strong>.
          </p>
        </div>
        <span className="badge badge-custom">🏷️ Active: {unit.activeVersionName || 'Baseline'}</span>
      </div>
      <RaciGrid level={level} unit={unit} editable={false} />
    </div>
  );
};
