import React from 'react';

export type MetricPillarKey = 'wow' | 'delivery' | 'goals';

export interface MetricPillarMeta {
  key: MetricPillarKey;
  icon: string;
  label: string;
  short: string;
  desc: string;
}

export const METRIC_PILLARS: Record<MetricPillarKey, MetricPillarMeta> = {
  wow: {
    key: 'wow',
    icon: '🧭',
    label: 'WoW Metric',
    short: 'WoW',
    desc: 'Ways of Working practices, Stage RAG health & SOP maturity',
  },
  delivery: {
    key: 'delivery',
    icon: '📦',
    label: 'Delivery Metric',
    short: 'Delivery',
    desc: 'Work item delivery, schedule & flow cycle times (TTE / TTM)',
  },
  goals: {
    key: 'goals',
    icon: '🎯',
    label: 'Goals Metric',
    short: 'Goals',
    desc: 'Quarterly target attainment & strategic outcomes',
  },
};

export const MetricPillarPill: React.FC<{
  pillar: MetricPillarKey;
  label?: string;
}> = ({ pillar, label }) => {
  const m = METRIC_PILLARS[pillar];
  return (
    <span className={`metric-pill metric-pill-${pillar}`} title={`${m.label}: ${m.desc}`}>
      {m.icon} {label || m.label}
    </span>
  );
};

export const MetricLegendBar: React.FC<{
  pillars?: MetricPillarKey[];
}> = ({ pillars = ['goals', 'delivery', 'wow'] }) => (
  <div className="metric-legend-bar" aria-label="Metric Pillar Key">
    <span className="ml-title">Metric Key:</span>
    {pillars.map((p) => {
      const m = METRIC_PILLARS[p];
      return (
        <span key={p} className="metric-legend-item">
          <MetricPillarPill pillar={p} />
          <span>{m.desc}</span>
        </span>
      );
    })}
  </div>
);
