import React from 'react';
import type { TrendsData } from '@/domain/trendEngine';
import { useApp } from '@/state/AppContext';

export const RagTrendChart: React.FC<{ td: TrendsData }> = ({ td }) => {
  const { state, isDarkTheme, openDrawer, openDeliveryReviewForItem } = useApp();
  const { series, versions, resolvedItems, kpi } = td;

  if (!series.length) {
    return (
      <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-soft)' }}>
        No healthchecks recorded yet for this selection.
      </div>
    );
  }

  const W = 980;
  const H = 412;
  const pad = { top: 56, right: 82, bottom: 86, left: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const allDates = [
    ...series.map((p) => new Date(p.recordedAt).getTime()),
    ...(state.chartToggles.versions ? versions.map((v) => new Date(v.effectiveDate).getTime()) : []),
    ...(state.chartToggles.resolvedItems ? resolvedItems.map((w) => new Date(w.resolutionDate).getTime()) : []),
  ].filter((t) => !Number.isNaN(t));

  const minT = Math.min(...allDates) - 9 * 86400000;
  const maxT = Math.max(...allDates) + 12 * 86400000;
  const xOf = (d: string) => pad.left + ((new Date(d).getTime() - minT) / Math.max(1, maxT - minT)) * plotW;
  const yPct = (pct: number) => pad.top + plotH - (pct / 100) * plotH;
  const maxDays =
    Math.max(
      35,
      kpi.ttm.minExpected + 4,
      ...series.map((p) => Math.max(p.ttmDays || 0, p.tteDays || 0))
    ) + 4;
  const yDays = (d: number) => pad.top + plotH - (d / maxDays) * plotH;

  const dayTicks: number[] = [];
  for (let d = 0; d <= maxDays; d += 10) dayTicks.push(d);

  const pts = series.map((sPt) => {
    const bluePct = sPt.dist.bluePct || 0;
    const greenTop = Math.min(100, bluePct + sPt.dist.greenPct);
    const amberTop = Math.min(100, greenTop + sPt.dist.amberPct);
    return {
      pt: sPt,
      x: xOf(sPt.recordedAt),
      bluePct,
      greenTop,
      greenPct: sPt.dist.greenPct,
      amberTop,
      amberPct: sPt.dist.amberPct,
      redPct: sPt.dist.redPct,
    };
  });

  const areaPath = (topFn: (p: (typeof pts)[number]) => number, botFn: (p: (typeof pts)[number]) => number) => {
    if (pts.length === 1) {
      const p = pts[0];
      return `M ${p.x - 28} ${topFn(p)} L ${p.x + 28} ${topFn(p)} L ${p.x + 28} ${botFn(p)} L ${p.x - 28} ${botFn(p)} Z`;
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

  const ttmLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${yDays(p.pt.ttmDays).toFixed(1)}`).join(' ');
  const tteLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${yDays(p.pt.tteDays).toFixed(1)}`).join(' ');
  const greenLine = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${yPct(p.greenTop).toFixed(1)}`).join(' ');

  const cGrid = isDarkTheme ? '#38414a' : '#dcdfe4';
  const cAxis = isDarkTheme ? '#8c9bab' : '#626f86';
  const cText = isDarkTheme ? '#dee4ea' : '#172b4d';
  const cRedArea = isDarkTheme ? '#5d1f1a' : '#ffd5d2';
  const cAmbArea = isDarkTheme ? '#533f04' : '#f8e6a0';
  const cGrnArea = isDarkTheme ? '#164b35' : '#baf3db';
  const cBlueArea = isDarkTheme ? '#1c2b41' : '#cce0ff';
  const cGrnLine = isDarkTheme ? '#4bce97' : '#1f845a';
  const cGrnBg = isDarkTheme ? '#1c3329' : '#dcfff1';
  const cGrnTxt = isDarkTheme ? '#7ee2b8' : '#216e4e';
  const cAmbBg = isDarkTheme ? '#332e1b' : '#fff7d6';
  const cAmbTxt = isDarkTheme ? '#f5cd47' : '#7f5f01';
  const cRedBg = isDarkTheme ? '#42221f' : '#ffeceb';
  const cRedTxt = isDarkTheme ? '#fd9891' : '#ae2e24';
  const cBlue = isDarkTheme ? '#579dff' : '#0c66e4';
  const cBlueTxt = isDarkTheme ? '#85b8ff' : '#0055cc';
  const cBlueBg = isDarkTheme ? '#1c2b41' : '#e9f2ff';
  const cTeal = isDarkTheme ? '#6cc3e0' : '#227d9b';
  const cPurp = isDarkTheme ? '#9f8fef' : '#6e5dc6';
  const cPurpBg = isDarkTheme ? '#352c63' : '#f3f0ff';
  const cPurpTxt = isDarkTheme ? '#b8acf6' : '#5e4db2';
  const cStroke = isDarkTheme ? '#22272b' : '#ffffff';

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: '100%', height: 'auto', display: 'block', minWidth: 780 }}
      role="img"
      aria-label="Ways of Working Improvement RAG and Flow chart"
    >
      {/* Left Y-Axis: RAG % Gridlines */}
      {[0, 25, 50, 75, 100].map((pct) => (
        <g key={pct}>
          <line
            x1={pad.left}
            y1={yPct(pct)}
            x2={W - pad.right}
            y2={yPct(pct)}
            stroke={cGrid}
            strokeDasharray={pct === 0 ? '0' : '3 3'}
          />
          <text x={pad.left - 10} y={yPct(pct) + 4} textAnchor="end" fontSize="11" fill={cAxis} fontWeight="600">
            {pct}%
          </text>
        </g>
      ))}

      {/* Right Y-Axis: Flow Days (TTM / TTE) */}
      {dayTicks.map((d) => (
        <text key={d} x={W - pad.right + 10} y={yDays(d) + 4} fontSize="10.5" fill={cAxis} fontWeight="600">
          {d}d
        </text>
      ))}

      {/* Stacked RAG % Area Bands (Blue -> Green -> Amber -> Red) */}
      <path d={areaPath(() => yPct(100), (p) => yPct(p.amberTop))} fill={cRedArea} fillOpacity={0.72} />
      <path d={areaPath((p) => yPct(p.amberTop), (p) => yPct(p.greenTop))} fill={cAmbArea} fillOpacity={0.78} />
      <path d={areaPath((p) => yPct(p.greenTop), (p) => yPct(p.bluePct))} fill={cGrnArea} fillOpacity={0.86} />
      <path d={areaPath((p) => yPct(p.bluePct), () => yPct(0))} fill={cBlueArea} fillOpacity={0.88} />
      {pts.length > 1 && (
        <path d={greenLine} fill="none" stroke={cGrnLine} strokeWidth={1.8} strokeOpacity={0.85} />
      )}

      {/* WoW Version Milestone Markers (Clickable) */}
      {state.chartToggles.versions &&
        versions.map((v, idx) => {
          const vx = xOf(v.effectiveDate);
          const fy = idx % 2 === 0 ? 8 : 28;
          const bx = Math.max(pad.left, Math.min(W - pad.right - 174, vx - 80));
          return (
            <g
              key={v.id}
              style={{ cursor: 'pointer' }}
              onClick={() => openDrawer({ type: 'version', versionId: v.id })}
            >
              <line
                x1={vx}
                y1={pad.top - 8}
                x2={vx}
                y2={pad.top + plotH}
                stroke={cPurp}
                strokeWidth={1.35}
                strokeOpacity={0.75}
                strokeDasharray="4 4"
              />
              <circle cx={vx} cy={pad.top} r={3.5} fill={cPurp} />
              <rect x={bx} y={fy} width={168} height={19} rx={3} fill={cPurpBg} stroke={cPurp} strokeOpacity={0.7} />
              <text x={bx + 84} y={fy + 13} textAnchor="middle" fontSize="10" fontWeight="700" fill={cPurpTxt}>
                🏷️ {v.name.slice(0, 22)} ↗
              </text>
              <title>{`Click to inspect WoW Version: ${v.name} (${v.effectiveDate})`}</title>
            </g>
          );
        })}

      {/* TTM Line + Matching Blue Goal & Min Target Lines */}
      {state.chartToggles.ttm && (
        <g>
          <line
            x1={pad.left}
            y1={yDays(kpi.ttm.goal)}
            x2={W - pad.right}
            y2={yDays(kpi.ttm.goal)}
            stroke={cBlue}
            strokeWidth={1.05}
            strokeOpacity={0.58}
            strokeDasharray="2 3"
          />
          <text
            x={W - pad.right - 4}
            y={yDays(kpi.ttm.goal) - 3}
            textAnchor="end"
            fontSize="9"
            fontWeight="600"
            fill={cBlueTxt}
            fillOpacity={0.88}
          >
            TTM Goal ≤{kpi.ttm.goal}d
          </text>
          <line
            x1={pad.left}
            y1={yDays(kpi.ttm.minExpected)}
            x2={W - pad.right}
            y2={yDays(kpi.ttm.minExpected)}
            stroke={cBlue}
            strokeWidth={1}
            strokeOpacity={0.4}
            strokeDasharray="6 4"
          />
          <text
            x={W - pad.right - 4}
            y={yDays(kpi.ttm.minExpected) - 3}
            textAnchor="end"
            fontSize="9"
            fontWeight="600"
            fill={cBlueTxt}
            fillOpacity={0.72}
          >
            TTM Min ≤{kpi.ttm.minExpected}d
          </text>
          {pts.length > 1 && (
            <path d={ttmLine} fill="none" stroke={cBlue} strokeWidth={1.6} strokeOpacity={0.78} />
          )}
          {pts.map((p) => (
            <g key={`ttm_${p.pt.recordedAt}_${p.pt.label}`}>
              <circle
                cx={p.x}
                cy={yDays(p.pt.ttmDays)}
                r={3.2}
                fill={cBlue}
                fillOpacity={0.9}
                stroke={cStroke}
                strokeWidth={1.2}
              />
              <text
                x={p.x}
                y={yDays(p.pt.ttmDays) - 8}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill={cBlueTxt}
                fillOpacity={0.88}
              >
                {p.pt.ttmDays}d
              </text>
            </g>
          ))}
        </g>
      )}

      {/* TTE Line + Matching Teal Goal & Min Target Lines */}
      {state.chartToggles.tte && (
        <g>
          <line
            x1={pad.left}
            y1={yDays(kpi.tte.goal)}
            x2={W - pad.right}
            y2={yDays(kpi.tte.goal)}
            stroke={cTeal}
            strokeWidth={1.05}
            strokeOpacity={0.58}
            strokeDasharray="2 3"
          />
          <text
            x={W - pad.right - 4}
            y={yDays(kpi.tte.goal) - 3}
            textAnchor="end"
            fontSize="9"
            fontWeight="600"
            fill={cTeal}
            fillOpacity={0.9}
          >
            TTE Goal ≤{kpi.tte.goal}d
          </text>
          <line
            x1={pad.left}
            y1={yDays(kpi.tte.minExpected)}
            x2={W - pad.right}
            y2={yDays(kpi.tte.minExpected)}
            stroke={cTeal}
            strokeWidth={1}
            strokeOpacity={0.4}
            strokeDasharray="6 4"
          />
          <text
            x={W - pad.right - 4}
            y={yDays(kpi.tte.minExpected) - 3}
            textAnchor="end"
            fontSize="9"
            fontWeight="600"
            fill={cTeal}
            fillOpacity={0.75}
          >
            TTE Min ≤{kpi.tte.minExpected}d
          </text>
          {pts.length > 1 && (
            <path
              d={tteLine}
              fill="none"
              stroke={cTeal}
              strokeWidth={1.4}
              strokeOpacity={0.75}
              strokeDasharray="4 3"
            />
          )}
          {pts.map((p) => {
            const cy = yDays(p.pt.tteDays);
            return (
              <g key={`tte_${p.pt.recordedAt}_${p.pt.label}`}>
                <rect
                  x={p.x - 2.8}
                  y={cy - 2.8}
                  width={5.6}
                  height={5.6}
                  transform={`rotate(45 ${p.x} ${cy})`}
                  fill={cTeal}
                  fillOpacity={0.88}
                  stroke={cStroke}
                  strokeWidth={1}
                />
                <text
                  x={p.x}
                  y={cy + 13}
                  textAnchor="middle"
                  fontSize="9.5"
                  fontWeight="600"
                  fill={cTeal}
                  fillOpacity={0.88}
                >
                  {p.pt.tteDays}d
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Delivered Deliverables Plotted at Active RAG Level (Click navigates to Delivery Review) */}
      {state.chartToggles.resolvedItems &&
        resolvedItems.map((w, idx) => {
          const rx = xOf(w.resolutionDate);
          const pillW = 82;
          const px = Math.max(pad.left, Math.min(W - pad.right - pillW, rx - pillW / 2));
          const py = pad.top + plotH - (idx % 2 === 0 ? 25 : 46);
          const onTime = !w.dueDate || w.resolutionDate <= w.dueDate;
          const dotCol = onTime ? cGrnLine : cRedTxt;
          return (
            <g
              key={w.id}
              style={{ cursor: 'pointer' }}
              onClick={() => openDeliveryReviewForItem(w.id)}
            >
              <line
                x1={rx}
                y1={py + 16}
                x2={rx}
                y2={pad.top + plotH}
                stroke={dotCol}
                strokeWidth={1.2}
                strokeDasharray="2 2"
                strokeOpacity={0.8}
              />
              <circle cx={rx} cy={pad.top + plotH} r={4} fill={dotCol} stroke={cStroke} strokeWidth={1.4} />
              <rect x={px} y={py} width={pillW} height={17} rx={3} fill={cBlueBg} stroke={dotCol} strokeWidth={1} />
              <text x={px + pillW / 2} y={py + 12} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={cBlueTxt}>
                📦 {w.key}
              </text>
              <title>{`Delivered ${w.resolutionDate}: ${w.key} — ${w.title} (Click to open Delivery Review)`}</title>
            </g>
          );
        })}

      {/* X-Axis Period Dates + ADS RAG % Lozenges Underneath Each Point */}
      {pts.map((p) => {
        const yDate = pad.top + plotH + 18;
        const yLoz = pad.top + plotH + 26;
        const lw = 34;
        const gap = 3;
        const totalW = lw * 3 + gap * 2;
        const startX = Math.max(pad.left - 8, Math.min(W - pad.right - totalW + 8, p.x - totalW / 2));
        return (
          <g key={`lbl_${p.pt.recordedAt}_${p.pt.label}`}>
            <text x={p.x} y={yDate} textAnchor="middle" fontSize="11" fontWeight="600" fill={cText}>
              {p.pt.periodLabel}
            </text>
            <g>
              <title>{`Green: ${p.pt.dist.green} of ${p.pt.dist.total} (${p.greenPct}%)`}</title>
              <rect x={startX} y={yLoz} width={lw} height={17} rx={3} fill={cGrnBg} />
              <text x={startX + lw / 2} y={yLoz + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill={cGrnTxt}>
                {p.greenPct}%
              </text>
            </g>
            <g>
              <title>{`Amber: ${p.pt.dist.amber} of ${p.pt.dist.total} (${p.amberPct}%)`}</title>
              <rect x={startX + lw + gap} y={yLoz} width={lw} height={17} rx={3} fill={cAmbBg} />
              <text
                x={startX + lw + gap + lw / 2}
                y={yLoz + 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={cAmbTxt}
              >
                {p.amberPct}%
              </text>
            </g>
            <g>
              <title>{`Red: ${p.pt.dist.red} of ${p.pt.dist.total} (${p.redPct}%)`}</title>
              <rect x={startX + (lw + gap) * 2} y={yLoz} width={lw} height={17} rx={3} fill={cRedBg} />
              <text
                x={startX + (lw + gap) * 2 + lw / 2}
                y={yLoz + 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={cRedTxt}
              >
                {p.redPct}%
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};
