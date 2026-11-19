import React from 'react';
import type { QbrData } from '@/domain/qbrEngine';

export const QbrOkrChart: React.FC<{ qbr: QbrData; dark?: boolean }> = ({ qbr, dark = false }) => {
  const series = qbr.trajectorySeries;
  const W = 900;
  const H = 260;
  const pad = { top: 32, right: 24, bottom: 56, left: 48 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxTotal = Math.max(4, ...series.map((p) => p.total));
  const step = maxTotal <= 10 ? 2 : maxTotal <= 25 ? 5 : 10;
  const yMax = Math.ceil(maxTotal / step) * step;
  const slotW = plotW / series.length;
  const barW = Math.min(68, slotW * 0.5);
  const yOf = (val: number) => pad.top + plotH - (val / yMax) * plotH;

  const cGrid = dark ? '#38414a' : '#dcdfe4';
  const cAxis = dark ? '#8c9bab' : '#626f86';
  const cGreen = dark ? '#4bce97' : '#1f845a';
  const cAmber = dark ? '#f5cd47' : '#e2b203';
  const cRed = dark ? '#f87168' : '#c9372c';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img" aria-label="6-quarter OKR attainment counts chart">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => {
        const v = Math.round(yMax * f);
        const y = yOf(v);
        return (
          <g key={f}>
            <line x1={pad.left} y1={y} x2={W - pad.right} y2={y} stroke={cGrid} strokeDasharray={f === 0 ? '0' : '3 3'} />
            <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="11" fill={cAxis}>
              {v}
            </text>
          </g>
        );
      })}
      {series.map((pt, i) => {
        const cx = pad.left + slotW * i + slotW / 2;
        const bx = cx - barW / 2;
        const hG = (pt.green / yMax) * plotH;
        const hA = (pt.amber / yMax) * plotH;
        const hR = (pt.red / yMax) * plotH;
        const yG = yOf(pt.green);
        const yA = yOf(pt.green + pt.amber);
        const yR = yOf(pt.total);
        return (
          <g key={pt.quarter} opacity={pt.isProjected ? 0.78 : 1}>
            {pt.green > 0 && <rect x={bx} y={yG} width={barW} height={hG} fill={cGreen} />}
            {pt.amber > 0 && <rect x={bx} y={yA} width={barW} height={hA} fill={cAmber} />}
            {pt.red > 0 && <rect x={bx} y={yR} width={barW} height={hR} fill={cRed} />}
            <text x={cx} y={yR - 6} textAnchor="middle" fontSize="11" fontWeight="700" fill={cAxis}>
              {pt.total}
            </text>
            <text x={cx} y={H - 28} textAnchor="middle" fontSize="11.5" fontWeight={pt.isCurrent ? '800' : '600'} fill={cAxis}>
              {pt.quarter}
            </text>
            <text x={cx} y={H - 12} textAnchor="middle" fontSize="10" fill={cAxis}>
              {pt.isCurrent ? 'Current' : pt.isProjected ? 'Projected' : 'Historical'}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
