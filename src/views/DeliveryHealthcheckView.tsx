import React, { useEffect, useState } from 'react';
import type { OutcomeRating, RagScore, StageId, WorkItem } from '@/types/pdlc';
import { STAGES, STANDARD_CHECKS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import {
  computeReachedRagDist,
  computeStageRagMap,
  dominantRagFromDist,
  getStageIndex,
} from '@/domain/qualityModel';
import { getUnitsForLevel } from '@/domain/orgHelpers';
import {
  getScopedDeliveryWorkItemSet,
  getTeamOkrs,
  getWorkItemCheckRatings,
  getWorkItemPortfolioId,
} from '@/domain/workItemEngine';
import { DeliveryLevelTag, LevelTag, OutcomeBadge, RagDistLozenges } from '@/components/common/Badges';
import { MetricPillarPill } from '@/components/ui/MetricPillar';

export const DeliveryHealthcheckView: React.FC = () => {
  const { state, updateState, showToast, openDrawer, deleteWorkItem } = useApp();
  const activeItem = state.activeDeliveryCheckItemId
    ? state.workItems.find((w) => w.id === state.activeDeliveryCheckItemId) || null
    : null;

  const [currentStage, setCurrentStage] = useState<StageId>('released');
  const [label, setLabel] = useState('Nov 2026 Delivery Check');
  const [outcomeRating, setOutcomeRating] = useState<OutcomeRating>('on_track');
  const [primaryKpiId, setPrimaryKpiId] = useState('');
  const [secondaryKpiIds, setSecondaryKpiIds] = useState<string[]>([]);
  const [targetStart, setTargetStart] = useState('');
  const [targetEnd, setTargetEnd] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [resolutionDate, setResolutionDate] = useState('');
  const [durations, setDurations] = useState<Record<StageId, number>>({
    intake: 0, backlog: 0, ideate: 0, ready: 0, in_progress: 0, done: 0, released: 0,
  });
  const [checkRatings, setCheckRatings] = useState<Record<string, RagScore>>({});
  const [outcome, setOutcome] = useState('');
  const [lessons, setLessons] = useState('');
  const [recommendedApproachChange, setRecommendedApproachChange] = useState('');

  useEffect(() => {
    if (!activeItem) return;
    setCurrentStage(activeItem.currentStage || 'released');
    setLabel('Nov 2026 Delivery Check');
    setOutcomeRating(activeItem.outcomeRating);
    setPrimaryKpiId(activeItem.primaryKpiId || '');
    setSecondaryKpiIds([...(activeItem.secondaryKpiIds || [])]);
    setTargetStart(activeItem.targetStart || '');
    setTargetEnd(activeItem.targetEnd || '');
    setDueDate(activeItem.dueDate || '');
    setResolutionDate(activeItem.resolutionDate || '');
    setDurations({ ...activeItem.durations });
    setCheckRatings({ ...getWorkItemCheckRatings(activeItem) });
    setOutcome(activeItem.outcome || '');
    setLessons(activeItem.lessons || '');
    setRecommendedApproachChange(activeItem.recommendedApproachChange || '');
  }, [activeItem?.id]);

  if (activeItem) {
    const unit = getUnitsForLevel(state, activeItem.level).find((u) => u.id === activeItem.unitId);
    const teamOkrs = getTeamOkrs(state, activeItem.level, activeItem.unitId);
    const currentStageIdx = getStageIndex(currentStage);
    const dist = computeReachedRagDist(activeItem.level, checkRatings, currentStage);
    const smap = computeStageRagMap(activeItem.level, checkRatings);

    const handleSave = () => {
      const nextStageRag = {} as Record<StageId, RagScore | null>;
      STAGES.forEach((st, idx) => {
        nextStageRag[st.id] = idx <= currentStageIdx ? dominantRagFromDist(smap[st.id]) : null;
      });
      updateState((prev) => ({
        ...prev,
        activeDeliveryCheckItemId: null,
        workItems: prev.workItems.map((w) =>
          w.id === activeItem.id
            ? {
                ...w,
                currentStage,
                status: currentStage === 'released' ? 'Completed' : 'In Flight',
                outcomeRating,
                primaryKpiId: primaryKpiId || null,
                secondaryKpiIds: secondaryKpiIds.filter((id) => id !== primaryKpiId),
                targetStart,
                targetEnd,
                dueDate,
                resolutionDate: currentStage === 'released' ? resolutionDate : '',
                durations: { ...durations },
                checkRatings: { ...checkRatings },
                stageRag: nextStageRag,
                outcome,
                lessons,
                recommendedApproachChange,
                checksHistory: [
                  {
                    date: '2026-11-19',
                    label,
                    facilitator: 'Delivery Lead',
                    blue: dist.blue,
                    green: dist.green,
                    amber: dist.amber,
                    red: dist.red,
                    total: dist.total,
                    bluePct: dist.bluePct,
                    greenPct: dist.greenPct,
                    amberPct: dist.amberPct,
                    redPct: dist.redPct,
                    outcomeRating,
                    outcome,
                    lessons,
                  },
                  ...w.checksHistory,
                ],
              }
            : w
        ),
      }));
      showToast(`Saved Delivery Healthcheck for ${activeItem.key}.`);
    };

    return (
      <div>
        <div className="page-header">
          <div>
            <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="delivery" /></div>
            <h1 className="page-title">
              ✅ Delivery Healthcheck — {activeItem.key}: {activeItem.title} <DeliveryLevelTag level={activeItem.level} />
            </h1>
            <p className="page-desc">
              Owned by <strong>{unit?.name}</strong>. Only stages up to Current Stage Status are editable; upcoming stages remain locked.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={() => updateState((p) => ({ ...p, activeDeliveryCheckItemId: null }))}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>
              💾 Save Healthcheck, Dates &amp; Lessons
            </button>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16, background: 'var(--primary-soft)', borderColor: 'var(--primary)' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10, marginBottom: 12 }}>
            <div className="form-field" style={{ margin: 0 }}>
              <label htmlFor="wiStageStatus">Deliverable Stage Status</label>
              <select id="wiStageStatus" value={currentStage} onChange={(e) => setCurrentStage(e.target.value as StageId)}>
                {STAGES.map((st, idx) => (
                  <option key={st.id} value={st.id}>{idx + 1}. {st.code}</option>
                ))}
              </select>
            </div>
            <div className="form-field" style={{ margin: 0 }}>
              <label htmlFor="wiCheckLabel">Check Label</label>
              <input id="wiCheckLabel" type="text" value={label} onChange={(e) => setLabel(e.target.value)} />
            </div>
            <div className="form-field" style={{ margin: 0 }}>
              <label htmlFor="wiPrimaryOkr">Primary Goal ({unit?.name})</label>
              <select
                id="wiPrimaryOkr"
                value={primaryKpiId}
                onChange={(e) => {
                  const val = e.target.value;
                  setPrimaryKpiId(val);
                  setSecondaryKpiIds((prev) => prev.filter((id) => id !== val));
                }}
              >
                <option value="">— Select Team Primary Goal —</option>
                {teamOkrs.map((k) => (
                  <option key={k.id} value={k.id}>{k.code} · {k.name}</option>
                ))}
              </select>
            </div>
            <div>
              <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)' }}>
                Reached Stages RAG ({currentStageIdx + 1}/7)
              </div>
              <div style={{ marginTop: 6 }}><RagDistLozenges dist={dist} /></div>
              <div style={{ fontSize: 10.5, color: 'var(--primary-text-soft)', marginTop: 4 }}>
                <strong>Blue:</strong> Exceeded &amp; no longer adding value to measure.
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            <div className="form-field" style={{ margin: 0 }}><label htmlFor="wiTargetStart">Target Start</label><input id="wiTargetStart" type="date" value={targetStart} onChange={(e) => setTargetStart(e.target.value)} /></div>
            <div className="form-field" style={{ margin: 0 }}><label htmlFor="wiTargetEnd">Target End</label><input id="wiTargetEnd" type="date" value={targetEnd} onChange={(e) => setTargetEnd(e.target.value)} /></div>
            <div className="form-field" style={{ margin: 0 }}><label htmlFor="wiDueDate">Due Date</label><input id="wiDueDate" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
            <div className="form-field" style={{ margin: 0 }}>
              <label htmlFor="wiResDate">Resolution Date</label>
              <input
                id="wiResDate"
                type="date"
                value={resolutionDate}
                disabled={currentStage !== 'released'}
                onChange={(e) => setResolutionDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-soft)', marginBottom: 6 }}>
            Secondary Goals Owned by {unit?.name}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {teamOkrs.map((k) => {
              const isPrim = primaryKpiId === k.id;
              return (
                <label key={k.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '4px 8px', border: '1px solid var(--border)', borderRadius: 3, opacity: isPrim ? 0.5 : 1 }}>
                  <input
                    type="checkbox"
                    disabled={isPrim}
                    checked={!isPrim && secondaryKpiIds.includes(k.id)}
                    onChange={(e) =>
                      setSecondaryKpiIds((prev) =>
                        e.target.checked ? [...prev, k.id] : prev.filter((id) => id !== k.id)
                      )
                    }
                  />
                  <strong>{k.code}</strong> {k.name}
                  {isPrim ? ' (Primary)' : ''}
                </label>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
            <div className="form-field" style={{ margin: 0, minWidth: 220 }}>
              <label htmlFor="wiOutcomeRating">Outcome Rating</label>
              <select
                id="wiOutcomeRating"
                value={outcomeRating}
                onChange={(e) => setOutcomeRating(e.target.value as OutcomeRating)}
              >
                <option value="exceeded">★ Exceeded Target</option>
                <option value="met">✓ Met Outcome</option>
                <option value="on_track">⏳ On Track</option>
                <option value="partial">◐ Partially Met</option>
                <option value="missed">✕ Missed Outcome</option>
              </select>
            </div>
            <OutcomeBadge rating={outcomeRating} />
          </div>
          <div className="two-col">
            <div className="form-field"><label htmlFor="wiOutcome">Measured Delivery Outcome</label><textarea id="wiOutcome" rows={2} value={outcome} onChange={(e) => setOutcome(e.target.value)} /></div>
            <div className="form-field"><label htmlFor="wiLessons">Lessons Learnt</label><textarea id="wiLessons" rows={2} value={lessons} onChange={(e) => setLessons(e.target.value)} /></div>
          </div>
          <div className="form-field" style={{ margin: 0 }}>
            <label htmlFor="wiRecChange">Recommended Change for Next Named Approach Version</label>
            <input id="wiRecChange" type="text" value={recommendedApproachChange} onChange={(e) => setRecommendedApproachChange(e.target.value)} />
          </div>
        </div>

        <div className="stack">
          {STAGES.map((stage, idx) => {
            const checks = STANDARD_CHECKS.filter((m) => m.level === activeItem.level && m.stageId === stage.id);
            const isLocked = idx > currentStageIdx;
            return (
              <div key={stage.id} className="card" style={isLocked ? { opacity: 0.55, borderStyle: 'dashed' } : undefined}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <strong>{stage.code}</strong>
                    {isLocked ? (
                      <span className="badge badge-standard">🔒 Upcoming · Locked</span>
                    ) : (
                      <RagDistLozenges dist={smap[stage.id]} />
                    )}
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <label htmlFor={`dur-${stage.id}`} style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-soft)' }}>
                      Duration (days):
                    </label>
                    <input
                      id={`dur-${stage.id}`}
                      type="number"
                      disabled={isLocked}
                      style={{ width: 74 }}
                      value={isLocked ? '' : durations[stage.id]}
                      onChange={(e) => setDurations((p) => ({ ...p, [stage.id]: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>
                </div>
                <div className="stack" style={{ gap: 6 }}>
                  {checks.map((m) => {
                    const cur = isLocked ? null : checkRatings[m.id];
                    return (
                      <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '7px 10px', border: '1px solid var(--border)', borderRadius: 4 }}>
                        <span style={{ fontSize: 12.5, fontWeight: 600 }}>{m.name}</span>
                        <div className="rag-group">
                          {(['red', 'amber', 'green', 'blue'] as RagScore[]).map((rv) => (
                            <button
                              key={rv}
                              type="button"
                              disabled={isLocked}
                              className={`rag-choice${cur === rv ? ` sel-${rv}` : ''}`}
                              title={rv === 'blue' ? 'Blue — Exceeded: no longer adding value to measure' : undefined}
                              onClick={() => setCheckRatings((p) => ({ ...p, [m.id]: rv }))}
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

        <div className="sticky-save-bar" data-testid="sticky-save-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12.5 }}>
            <strong>{activeItem.key}</strong>
            <RagDistLozenges dist={dist} />
            <OutcomeBadge rating={outcomeRating} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateState((p) => ({ ...p, activeDeliveryCheckItemId: null }))}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
              💾 Save Changes
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Hierarchy picker list
  const scopedSet = getScopedDeliveryWorkItemSet(state);
  const visibleItems = state.workItems.filter((w) => scopedSet.has(w.id));
  const byId = new Map(visibleItems.map((w) => [w.id, w]));
  const childrenMap = new Map<string, WorkItem[]>();
  visibleItems.forEach((w) => {
    if (w.parentWorkItemId && byId.has(w.parentWorkItemId)) {
      if (!childrenMap.has(w.parentWorkItemId)) childrenMap.set(w.parentWorkItemId, []);
      childrenMap.get(w.parentWorkItemId)!.push(w);
    }
  });

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    state.portfolios.forEach((p) => (next[`pfnode_${p.id}`] = true));
    state.workItems.forEach((w) => (next[w.id] = true));
    updateState((prev) => ({ ...prev, expandedReviewNodes: next }));
  };
  const collapseAll = () => updateState((prev) => ({ ...prev, expandedReviewNodes: {} }));

  const rows: React.ReactNode[] = [];
  const renderRow = (w: WorkItem, depth: number) => {
    const kids = childrenMap.get(w.id) || [];
    const isOpen = !!state.expandedReviewNodes[w.id];
    rows.push(
      <tr key={w.id}>
        <td className={`indent-${Math.min(4, depth)}`}>
          <DeliveryLevelTag level={w.level} /> <code>{w.key}</code> <strong>{w.title}</strong>
        </td>
        <td><span className="badge badge-approved">{w.currentStage.toUpperCase()}</span></td>
        <td><OutcomeBadge rating={w.outcomeRating} /></td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => updateState((p) => ({ ...p, activeDeliveryCheckItemId: w.id }))}
            >
              ✅ Healthcheck
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              title="Edit deliverable"
              onClick={() => openDrawer({ type: 'work_item_edit', itemId: w.id })}
            >
              ✎
            </button>
            <button
              type="button"
              className="btn btn-danger btn-xs"
              title="Delete deliverable"
              onClick={() => {
                if (typeof window.confirm === 'function' && !window.confirm(`Delete deliverable ${w.key} — "${w.title}"?`)) return;
                deleteWorkItem(w.id);
              }}
            >
              🗑️
            </button>
          </div>
        </td>
      </tr>
    );
    if (isOpen) kids.forEach((c) => renderRow(c, depth + 1));
  };

  state.portfolios.forEach((pf) => {
    const pfTop = visibleItems.filter(
      (w) => getWorkItemPortfolioId(state, w) === pf.id && (!w.parentWorkItemId || !byId.has(w.parentWorkItemId))
    );
    if (!pfTop.length) return;
    const pfKey = `pfnode_${pf.id}`;
    const pfOpen = !!state.expandedReviewNodes[pfKey];
    rows.push(
      <tr key={pfKey} className="row-portfolio">
        <td colSpan={4}>
          <button
            type="button"
            className="btn btn-ghost btn-xs"
            onClick={() => updateState((p) => ({ ...p, expandedReviewNodes: { ...p.expandedReviewNodes, [pfKey]: !p.expandedReviewNodes[pfKey] } }))}
          >
            {pfOpen ? '▼' : '▶'}
          </button>{' '}
          <LevelTag level="portfolio" /> <strong>{pf.name}</strong>
        </td>
      </tr>
    );
    if (pfOpen) pfTop.forEach((w) => renderRow(w, 1));
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div style={{ marginBottom: 4 }}><MetricPillarPill pillar="delivery" /></div>
          <h1 className="page-title">Delivery Healthcheck (Portfolio › Portfolio Epic › Business Epic › Capability › Feature)</h1>
          <p className="page-desc">Select a deliverable below to run a stage-gated Delivery Healthcheck.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={collapseAll}>Collapse All</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={expandAll}>Expand All</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDrawer({ type: 'jira_csv_import' })}>📥 Import Jira CSV</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => openDrawer({ type: 'work_item_edit', itemId: null })}>+ New Deliverable</button>
        </div>
      </div>
      <div className="card">
        <table className="data-table">
          <thead><tr><th>Delivered Item Hierarchy</th><th>Stage</th><th>Outcome</th><th>Action</th></tr></thead>
          <tbody>{rows}</tbody>
        </table>
      </div>
    </div>
  );
};
