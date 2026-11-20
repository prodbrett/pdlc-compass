import React from 'react';
import type { OrgLevel } from '@/types/pdlc';
import { STAGES } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { computeStageRagMap, evaluateKpiStatus, isImprovementActionOverdue } from '@/domain/qualityModel';
import { getLatestHealthcheck, resolveFocusedContext } from '@/domain/orgHelpers';
import { getTtmTteTargets } from '@/domain/kpiEngine';
import { LevelTag, RagBadge, RagCompactBarCell } from '@/components/common/Badges';
import { MetricLegendBar } from '@/components/ui/MetricPillar';

export const DeliveryRollupView: React.FC = () => {
  const { state, updateState, setScope, openDrawer } = useApp();
  const s = state.scope;
  const isDisplayAll =
    s.portfolioId === 'all' && s.labId === 'all' && s.domainId === 'all' && s.squadId === 'all';

  const toggleExpand = (id: string) => {
    updateState((prev) => ({
      ...prev,
      expandedNodes: { ...prev.expandedNodes, [id]: !prev.expandedNodes[id] },
    }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    state.portfolios.forEach((p) => (next[p.id] = true));
    state.journeyLabs.forEach((l) => (next[l.id] = true));
    state.domains.forEach((d) => (next[d.id] = true));
    updateState((prev) => ({ ...prev, expandedNodes: next }));
  };

  const collapseAll = () => updateState((prev) => ({ ...prev, expandedNodes: {} }));

  const renderActionChip = (level: OrgLevel, unitId: string) => {
    const open = state.improvementActions.filter(
      (a) => a.level === level && a.unitId === unitId && a.status !== 'done'
    );
    if (!open.length) return null;
    const overdue = open.some((a) => isImprovementActionOverdue(a));
    return (
      <button
        type="button"
        className="btn btn-ghost btn-xs"
        style={{
          marginLeft: 6,
          background: overdue ? 'var(--red-bg)' : 'var(--violet-soft)',
          color: overdue ? 'var(--red-text)' : 'var(--violet)',
        }}
        onClick={() => openDrawer({ type: 'team_actions', level, unitId })}
      >
        🎯 {open.length} open
      </button>
    );
  };

  const rows: React.ReactNode[] = [];

  if (!isDisplayAll) {
    const { level, unit } = resolveFocusedContext(state);
    const hc = getLatestHealthcheck(state, level, unit.id);
    const smap = computeStageRagMap(level, hc.ratings);
    const kpi = getTtmTteTargets(state, level, unit.id);
    rows.push(
      <tr key={`${level}_${unit.id}`} className={`row-${level}`}>
        <td>
          <LevelTag level={level} /> <strong>{unit.name}</strong>
          {renderActionChip(level, unit.id)}
        </td>
        {STAGES.map((st) => (
          <td key={st.id}><RagCompactBarCell dist={smap[st.id]} /></td>
        ))}
        <td><RagBadge rag={evaluateKpiStatus(hc.tteDays, kpi.tte).rag} label={`${hc.tteDays}d`} /></td>
        <td><RagBadge rag={evaluateKpiStatus(hc.ttmDays, kpi.ttm).rag} label={`${hc.ttmDays}d`} /></td>
        <td><button type="button" className="btn btn-secondary btn-xs" onClick={() => setScope(level, unit.id, 'trends')}>Focus →</button></td>
      </tr>
    );
  } else {
    state.portfolios.forEach((pf) => {
      const pfLabs = state.journeyLabs.filter((l) => l.portfolioId === pf.id);
      const pfOpen = !!state.expandedNodes[pf.id];
      const pfHc = getLatestHealthcheck(state, 'portfolio', pf.id);
      const pfMap = computeStageRagMap('portfolio', pfHc.ratings);
      const pfKpi = getTtmTteTargets(state, 'portfolio', pf.id);

      rows.push(
        <tr key={pf.id} className="row-portfolio">
          <td>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleExpand(pf.id)}>
              {pfOpen ? '▼' : '▶'}
            </button>{' '}
            <LevelTag level="portfolio" /> <strong>{pf.name}</strong>
            {renderActionChip('portfolio', pf.id)}
          </td>
          {STAGES.map((st) => (
            <td key={st.id}><RagCompactBarCell dist={pfMap[st.id]} /></td>
          ))}
          <td><RagBadge rag={evaluateKpiStatus(pfHc.tteDays, pfKpi.tte).rag} label={`${pfHc.tteDays}d`} /></td>
          <td><RagBadge rag={evaluateKpiStatus(pfHc.ttmDays, pfKpi.ttm).rag} label={`${pfHc.ttmDays}d`} /></td>
          <td><button type="button" className="btn btn-secondary btn-xs" onClick={() => setScope('portfolio', pf.id, 'trends')}>Focus →</button></td>
        </tr>
      );

      if (!pfOpen) return;
      pfLabs.forEach((lab) => {
        const labDoms = state.domains.filter((d) => d.labId === lab.id);
        const labOpen = !!state.expandedNodes[lab.id];
        const labHc = getLatestHealthcheck(state, 'lab', lab.id);
        const labMap = computeStageRagMap('lab', labHc.ratings);
        const labKpi = getTtmTteTargets(state, 'lab', lab.id);

        rows.push(
          <tr key={lab.id} className="row-lab">
            <td className="indent-1">
              <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleExpand(lab.id)}>
                {labOpen ? '▼' : '▶'}
              </button>{' '}
              <LevelTag level="lab" /> <strong>{lab.name}</strong>
              {renderActionChip('lab', lab.id)}
            </td>
            {STAGES.map((st) => (
              <td key={st.id}><RagCompactBarCell dist={labMap[st.id]} /></td>
            ))}
            <td><RagBadge rag={evaluateKpiStatus(labHc.tteDays, labKpi.tte).rag} label={`${labHc.tteDays}d`} /></td>
            <td><RagBadge rag={evaluateKpiStatus(labHc.ttmDays, labKpi.ttm).rag} label={`${labHc.ttmDays}d`} /></td>
            <td><button type="button" className="btn btn-secondary btn-xs" onClick={() => setScope('lab', lab.id, 'trends')}>Focus →</button></td>
          </tr>
        );

        if (!labOpen) return;
        labDoms.forEach((dom) => {
          const domSqs = state.squads.filter((sq) => sq.domainId === dom.id);
          const domOpen = !!state.expandedNodes[dom.id];
          const domHc = getLatestHealthcheck(state, 'domain', dom.id);
          const domMap = computeStageRagMap('domain', domHc.ratings);

          rows.push(
            <tr key={dom.id} className="row-domain">
              <td className="indent-2">
                <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleExpand(dom.id)}>
                  {domOpen ? '▼' : '▶'}
                </button>{' '}
                <LevelTag level="domain" /> <strong>{dom.name}</strong>
                {renderActionChip('domain', dom.id)}
              </td>
              {STAGES.map((st) => (
                <td key={st.id}><RagCompactBarCell dist={domMap[st.id]} /></td>
              ))}
              <td><RagBadge rag={evaluateKpiStatus(domHc.tteDays, labKpi.tte).rag} label={`${domHc.tteDays}d`} /></td>
              <td><RagBadge rag={evaluateKpiStatus(domHc.ttmDays, labKpi.ttm).rag} label={`${domHc.ttmDays}d`} /></td>
              <td><button type="button" className="btn btn-secondary btn-xs" onClick={() => setScope('domain', dom.id, 'trends')}>Focus →</button></td>
            </tr>
          );

          if (!domOpen) return;
          domSqs.forEach((sq) => {
            const sqHc = getLatestHealthcheck(state, 'squad', sq.id);
            const sqMap = computeStageRagMap('squad', sqHc.ratings);
            rows.push(
              <tr key={sq.id} className="row-squad">
                <td className="indent-3">
                  <LevelTag level="squad" /> <strong>{sq.name}</strong>
                  {renderActionChip('squad', sq.id)}
                </td>
                {STAGES.map((st) => (
                  <td key={st.id}><RagCompactBarCell dist={sqMap[st.id]} /></td>
                ))}
                <td><RagBadge rag={evaluateKpiStatus(sqHc.tteDays, labKpi.tte).rag} label={`${sqHc.tteDays}d`} /></td>
                <td><RagBadge rag={evaluateKpiStatus(sqHc.ttmDays, labKpi.ttm).rag} label={`${sqHc.ttmDays}d`} /></td>
                <td><button type="button" className="btn btn-secondary btn-xs" onClick={() => setScope('squad', sq.id, 'trends')}>Focus →</button></td>
              </tr>
            );
          });
        });
      });
    });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Delivery Rollup</h1>
          <p className="page-desc">
            Expandable 4-level guiding-team matrix showing direct stage Green / Amber / Red stacked bars, open Improvement Actions, TTE, and TTM.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {isDisplayAll ? (
            <>
              <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll}>Collapse All</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll}>Expand All</button>
            </>
          ) : (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setScope('all')}>Show Full Rollup</button>
          )}
        </div>
      </div>

      <MetricLegendBar pillars={['wow', 'delivery']} />

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="data-table" data-testid="rollup-table">
          <thead>
            <tr>
              <th rowSpan={2} style={{ minWidth: 300, verticalAlign: 'bottom' }}>Guiding Team Hierarchy</th>
              <th colSpan={7} className="th-group-wow">🧭 WoW Metrics · Stage Healthcheck RAG</th>
              <th colSpan={2} className="th-group-delivery">📦 Delivery Metrics · Flow</th>
              <th rowSpan={2} style={{ verticalAlign: 'bottom' }}>Inspect</th>
            </tr>
            <tr>
              {STAGES.map((st) => <th key={st.id} className="th-sub-wow">{st.code}</th>)}
              <th className="th-sub-delivery">TTE</th>
              <th className="th-sub-delivery">TTM</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    </div>
  );
};
