import React from 'react';
import type { QbrData } from '@/domain/qbrEngine';

export const QbrOkrChart: React.FC<{ qbr: QbrData; dark?: boolean }> = ({ qbr, dark = false }) => {
  const series = qbr.trajectorySeries;
  const W = 920;
  const H = 315;
  const pad = { top: 56, right: 32, bottom: 72, left: 52 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const maxTotal = Math.max(4, ...series.map((p) => p.total));
  const step = maxTotal <= 10 ? 2 : maxTotal <= 25 ? 5 : 10;
  const yMax = Math.ceil(maxTotal / step) * step;
  const slotW = plotW / series.length;
  const barW = Math.min(72, slotW * 0.52);
  const xCenter = (i: number) => pad.left + slotW * (i + 0.5);
  const yVal = (v: number) => pad.top + plotH - (v / yMax) * plotH;

  const cGrid = dark ? '#38414a' : '#dcdfe4';
  const cAxis = dark ? '#8c9bab' : '#626f86';
  const cText = dark ? '#b6c2cf' : '#172b4d';
  const cBlue = dark ? '#579dff' : '#0c66e4';
  const cBlueSoft = dark ? '#1c2b41' : '#e9f2ff';
  const cPurp = dark ? '#9f8fef' : '#6e5dc6';
  const cPurpSoft = dark ? '#352c63' : '#f3f0ff';
  const cGrnFill = dark ? '#1f845a' : '#22a06b';
  const cAmbFill = dark ? '#cf9f02' : '#e2b203';
  const cRedFill = dark ? '#c9372c' : '#e2483d';
  const cGrnBg = dark ? '#1c3329' : '#dcfff1';
  const cGrnTxt = dark ? '#7ee2b8' : '#216e4e';
  const cAmbBg = dark ? '#332e1b' : '#fff7d6';
  const cAmbTxt = dark ? '#f5cd47' : '#7f5f01';
  const cRedBg = dark ? '#42221f' : '#ffeceb';
  const cRedTxt = dark ? '#fd9891' : '#ae2e24';

  const yTicks: number[] = [];
  for (let v = 0; v <= yMax; v += step) yTicks.push(v);

  const curColX = pad.left + slotW * 3;
  const projStartX = pad.left + slotW * 4;
  const projWidth = W - pad.right - projStartX;
  const projCenterX = projStartX + projWidth / 2;
  const curX = xCenter(3);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
      role="img"
      aria-label="6-quarter Goal attainment counts chart"
    >
      {/* Current Quarter Column Shading */}
      <rect
        x={curColX}
        y={pad.top}
        width={slotW}
        height={plotH}
        fill={cBlueSoft}
        fillOpacity={0.42}
      />

      {/* Projected Horizon Shading (+1Q, +2Q) */}
      <rect
        x={projStartX}
        y={pad.top}
        width={projWidth}
        height={plotH}
        fill={cPurpSoft}
        fillOpacity={0.58}
      />

      {/* Y-Axis Gridlines (OKR Counts) */}
      {yTicks.map((v) => (
        <g key={v}>
          <line
            x1={pad.left}
            y1={yVal(v)}
            x2={W - pad.right}
            y2={yVal(v)}
            stroke={cGrid}
            strokeDasharray={v === 0 ? '0' : '3 3'}
          />
          <text x={pad.left - 10} y={yVal(v) + 4} textAnchor="end" fontSize="10.5" fontWeight="600" fill={cAxis}>
            {v}
          </text>
        </g>
      ))}

      {/* Column Header Badges — dedicated top band well above bars & OKR counts */}
      <rect x={curX - 38} y={8} width={76} height={20} rx={3} fill={cBlueSoft} stroke={cBlue} />
      <text x={curX} y={21.5} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={cBlue} letterSpacing="0.04em">
        CURRENT
      </text>

      <rect x={projCenterX - 80} y={8} width={160} height={20} rx={3} fill={cPurpSoft} stroke={cPurp} />
      <text
        x={projCenterX}
        y={21.5}
        textAnchor="middle"
        fontSize="9.5"
        fontWeight="700"
        fill={cPurp}
        letterSpacing="0.05em"
      >
        2-QUARTER PROJECTION
      </text>

      {/* Stacked Count Bars */}
      {series.map((p, i) => {
        const cx = xCenter(i);
        const bx = cx - barW / 2;
        const bTop = yVal(p.blue);
        const bH = Math.max(0, yVal(0) - bTop);
        const gTop = yVal(p.blue + p.green);
        const gH = Math.max(0, bTop - gTop);
        const aTop = yVal(p.blue + p.green + p.amber);
        const aH = Math.max(0, gTop - aTop);
        const rTop = yVal(p.blue + p.green + p.amber + p.red);
        const rH = Math.max(0, aTop - rTop);
        const opacity = p.isProjected ? 0.72 : 0.94;
        const projStroke = p.isProjected ? { stroke: cPurp, strokeWidth: 1.2, strokeDasharray: '3 2' } : {};
        const subLbl = i < 3 ? `${i - 3}Q` : i === 3 ? 'Current' : `+${i - 3}Q Proj`;
        const pillW = 20;
        const pillGap = 2;
        const pillsTotalW = pillW * 4 + pillGap * 3;
        const px = cx - pillsTotalW / 2;
        const py = pad.top + plotH + 40;

        return (
          <g key={p.quarter}>
            {p.blue > 0 && (
              <rect x={bx} y={bTop} width={barW} height={bH} fill={cBlue} fillOpacity={opacity} {...projStroke}>
                <title>{`${p.quarter} — Goals Met / Exceeded: ${p.blue}`}</title>
              </rect>
            )}
            {p.green > 0 && (
              <rect x={bx} y={gTop} width={barW} height={gH} fill={cGrnFill} fillOpacity={opacity} {...projStroke}>
                <title>{`${p.quarter} — Above Minimum: ${p.green}`}</title>
              </rect>
            )}
            {p.amber > 0 && (
              <rect x={bx} y={aTop} width={barW} height={aH} fill={cAmbFill} fillOpacity={opacity} {...projStroke}>
                <title>{`${p.quarter} — Below Min · In Progress: ${p.amber}`}</title>
              </rect>
            )}
            {p.red > 0 && (
              <rect x={bx} y={rTop} width={barW} height={rH} fill={cRedFill} fillOpacity={opacity} {...projStroke}>
                <title>{`${p.quarter} — Below Min · No Active Work: ${p.red}`}</title>
              </rect>
            )}

            {bH >= 15 && (
              <text x={cx} y={bTop + bH / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                {p.blue}
              </text>
            )}
            {gH >= 15 && (
              <text x={cx} y={gTop + gH / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                {p.green}
              </text>
            )}
            {aH >= 15 && (
              <text x={cx} y={aTop + aH / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#172b4d">
                {p.amber}
              </text>
            )}
            {rH >= 15 && (
              <text x={cx} y={rTop + rH / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                {p.red}
              </text>
            )}

            <text
              x={cx}
              y={rTop - 8}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="700"
              fill={p.isProjected ? cPurp : cAxis}
            >
              {p.total} Goals
            </text>
            <text
              x={cx}
              y={pad.top + plotH + 18}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill={p.isCurrent ? cBlue : cText}
            >
              {p.quarter}
            </text>
            <text
              x={cx}
              y={pad.top + plotH + 32}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="600"
              fill={p.isProjected ? cPurp : cAxis}
            >
              {subLbl}
            </text>

            <g>
              <title>{`Goals Met / Exceeded: ${p.blue}`}</title>
              <rect x={px} y={py} width={pillW} height={17} rx={3} fill={cBlueSoft} />
              <text x={px + pillW / 2} y={py + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill={cBlue}>
                {p.blue}
              </text>
            </g>
            <g>
              <title>{`Above Minimum: ${p.green}`}</title>
              <rect x={px + pillW + pillGap} y={py} width={pillW} height={17} rx={3} fill={cGrnBg} />
              <text x={px + pillW + pillGap + pillW / 2} y={py + 12} textAnchor="middle" fontSize="10" fontWeight="700" fill={cGrnTxt}>
                {p.green}
              </text>
            </g>
            <g>
              <title>{`Below Min · In Progress: ${p.amber}`}</title>
              <rect x={px + (pillW + pillGap) * 2} y={py} width={pillW} height={17} rx={3} fill={cAmbBg} />
              <text
                x={px + (pillW + pillGap) * 2 + pillW / 2}
                y={py + 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={cAmbTxt}
              >
                {p.amber}
              </text>
            </g>
            <g>
              <title>{`Below Min · No Active Work: ${p.red}`}</title>
              <rect x={px + (pillW + pillGap) * 3} y={py} width={pillW} height={17} rx={3} fill={cRedBg} />
              <text
                x={px + (pillW + pillGap) * 3 + pillW / 2}
                y={py + 12}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill={cRedTxt}
              >
                {p.red}
              </text>
            </g>
          </g>
        );
      })}
    </svg>
  );
};
