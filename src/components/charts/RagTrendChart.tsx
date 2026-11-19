import React from 'react';
import type { TrendsData } from '@/domain/trendEngine';
import { useApp } from '@/state/AppContext';

export const RagTrendChart: React.FC<{ td: TrendsData }> = ({ td }) => {
  const { state, isDarkTheme, openDrawer, openDeliveryReviewForItem } = useApp();
  const { series, versions, resolvedItems, kpi } = td;

  if (!series.length) {
    return (
      <div style={{ padding: 30, textAlign: 'center', color: 'var(--text-soft)' }}>
        No healthchecks recorded yet for this selection.
      </div>
    );
  }

  const W = 940;
  const H = 360;
  const pad = { top: 44, right: 70, bottom: 60, left: 52 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const allDates = [
    ...series.map((p) => new Date(p.recordedAt).getTime()),
    ...versions.map((v) => new Date(v.effectiveDate).getTime()),
    ...(state.chartToggles.resolvedItems ? resolvedItems.map((w) => new Date(w.resolutionDate).getTime()) : []),
  ];
  const minT = Math.min(...allDates) - 9 * 86400000;
  const maxT = Math.max(...allDates) + 12 * 86400000;
  const xOf = (d: string) => pad.left + ((new Date(d).getTime() - minT) / Math.max(1, maxT - minT)) * plotW;
  const yPct = (pct: number) => pad.top + plotH - (pct / 100) * plotH;
  const maxDays = Math.max(35, kpi.ttm.minExpected + 4, ...series.map((p) => Math.max(p.ttmDays || 0, p.tteDays || 0))) + 4;
  const yDays = (d: number) => pad.top + plotH - (d / maxDays) * plotH;

  const pts = series.map((pt) => ({
    pt,
    x: xOf(pt.recordedAt),
    greenPct: pt.dist.greenPct,
    amberTop: Math.min(100, pt.dist.greenPct + pt.dist.amberPct),
  }));

  const areaPath = (topFn: (p: (typeof pts)[number]) => number, botFn: (p: (typeof pts)[number]) => number) => {
    if (pts.length === 1) {
      const p = pts[0];
      return `M ${p.x - 24} ${topFn(p)} L ${p.x + 24} ${topFn(p)} L ${p.x + 24} ${botFn(p)} L ${p.x - 24} ${botFn(p)} Z`;
    }
    return (
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${topFn(p).toFixed(1)}`).join(' ') +
      ' ' +
      [...pts]
        .reverse()
        .map((p) => `L ${p.x.toFixed(1)} ${botFn(p).toFixed(1)}`)
        .join(' ') +
      ' Z'
    );
  };

  const cGrid = isDarkTheme ? '#38414a' : '#dcdfe4';
  const cAxis = isDarkTheme ? '#8c9bab' : '#626f86';
  const cRed = isDarkTheme ? '#5d1f1a' : '#ffd5d2';
  const cAmb = isDarkTheme ? '#533f04' : '#f8e6a0';
  const cGrn = isDarkTheme ? '#164b35' : '#baf3db';
  const cBlue = isDarkTheme ? '#579dff' : '#0c66e4';
  const cTeal = isDarkTheme ? '#6cc3e0' : '#227d9b';
  const cPurp = isDarkTheme ? '#9f8fef' : '#6e5dc6';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="Ways of Working Improvement RAG and Flow chart">
      {[0, 25, 50, 75, 100].map((pct) => (
        <g key={pct}>
          <line x1={pad.left} y1={yPct(pct)} x2={W - pad.right} y2={yPct(pct)} stroke={cGrid} strokeDasharray={pct === 0 ? '0' : '3 3'} />
          <text x={pad.left - 8} y={yPct(pct) + 4} textAnchor="end" fontSize="10.5" fill={cAxis}>
            {pct}%
          </text>
        </g>
      ))}
      <path d={areaPath(() => yPct(100), (p) => yPct(p.amberTop))} fill={cRed} fillOpacity="0.72" />
      <path d={areaPath((p) => yPct(p.amberTop), (p) => yPct(p.greenPct))} fill={cAmb} fillOpacity="0.78" />
      <path d={areaPath((p) => yPct(p.greenPct), () => yPct(0))} fill={cGrn} fillOpacity="0.86" />

      {state.chartToggles.ttm && (
        <g>
          <line x1={pad.left} y1={yDays(kpi.ttm.goal)} x2={W - pad.right} y2={yDays(kpi.ttm.goal)} stroke={cBlue} strokeDasharray="2 3" strokeOpacity="0.6" />
          {pts.length > 1 && (
            <path d={pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${yDays(p.pt.ttmDays).toFixed(1)}`).join(' ')} fill="none" stroke={cBlue} strokeWidth="2" />
          )}
          {pts.map((p) => (
            <circle key={`ttm_${p.pt.recordedAt}`} cx={p.x} cy={yDays(p.pt.ttmDays)} r="3.5" fill={cBlue} />
          ))}
        </g>
      )}

      {state.chartToggles.tte && (
        <g>
          <line x1={pad.left} y1={yDays(kpi.tte.goal)} x2={W - pad.right} y2={yDays(kpi.tte.goal)} stroke={cTeal} strokeDasharray="2 3" strokeOpacity="0.6" />
          {pts.length > 1 && (
            <path d={pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${yDays(p.pt.tteDays).toFixed(1)}`).join(' ')} fill="none" stroke={cTeal} strokeWidth="1.6" strokeDasharray="4 3" />
          )}
        </g>
      )}

      {state.chartToggles.versions &&
        versions.map((v) => {
          const vx = xOf(v.effectiveDate);
          return (
            <g key={v.id} style={{ cursor: 'pointer' }} onClick={() => openDrawer({ type: 'version', versionId: v.id })}>
              <line x1={vx} y1={pad.top} x2={vx} y2={pad.top + plotH} stroke={cPurp} strokeDasharray="4 4" />
              <circle cx={vx} cy={pad.top} r="4" fill={cPurp} />
            </g>
          );
        })}

      {state.chartToggles.resolvedItems &&
        resolvedItems.map((w) => {
          const rx = xOf(w.resolutionDate);
          return (
            <g key={w.id} style={{ cursor: 'pointer' }} onClick={() => openDeliveryReviewForItem(w.id)}>
              <circle cx={rx} cy={pad.top + plotH - 12} r="4.5" fill={cBlue} />
            </g>
          );
        })}

      {pts.map((p) => (
        <text key={`lbl_${p.pt.recordedAt}`} x={p.x} y={H - 20} textAnchor="middle" fontSize="10.5" fill={cAxis}>
          {p.pt.periodLabel}
        </text>
      ))}
    </svg>
  );
};
