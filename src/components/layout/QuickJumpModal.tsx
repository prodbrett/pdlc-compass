import React, { useEffect, useMemo, useState } from 'react';
import type { ViewId } from '@/types/pdlc';
import { LEVEL_INFO } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import { getUnitsForLevel } from '@/domain/orgHelpers';

const QUICK_JUMP_VIEWS: Array<{ id: ViewId; icon: string; title: string; sub: string }> = [
  { id: 'qbr', icon: '📑', title: 'Quarterly Business Review', sub: 'Review & Insights' },
  { id: 'portfolio', icon: '📊', title: 'Delivery Rollup', sub: 'Review & Insights' },
  { id: 'trends', icon: '📈', title: 'Ways of Working Improvement', sub: 'Review & Insights' },
  { id: 'compare', icon: '🤝', title: 'Community of Practice', sub: 'Review & Insights' },
  { id: 'grid', icon: '🧭', title: 'Ways of Working', sub: 'Review & Insights' },
  { id: 'audit', icon: '📜', title: 'Ways of Working History', sub: 'Review & Insights' },
  { id: 'onboarding', icon: '🎓', title: 'Playbooks', sub: 'Review & Insights' },
  { id: 'workitems', icon: '📦', title: 'Delivery Reviews', sub: 'Review & Insights' },
  { id: 'healthcheck', icon: '🩺', title: 'Ways of Working Healthcheck', sub: 'Inspect & Adapt' },
  { id: 'run_review', icon: '✅', title: 'Delivery Healthcheck', sub: 'Inspect & Adapt' },
  { id: 'results_healthcheck', icon: '📊', title: 'Goals Healthcheck', sub: 'Inspect & Adapt' },
  { id: 'org', icon: '🏢', title: 'Organization Structure', sub: 'Configure & Govern' },
  { id: 'som', icon: '🏛️', title: 'Role Blueprint & Roster', sub: 'Configure & Govern' },
  { id: 'kpis', icon: '🎯', title: 'Quarterly Goals & Alignment', sub: 'Configure & Govern' },
  { id: 'config_wow', icon: '⚙️', title: 'Ways of Working & Goals', sub: 'Configure & Govern' },
  { id: 'config_deliverables', icon: '📥', title: 'Deliverables & Jira Import', sub: 'Configure & Govern' },
];

export const QuickJumpModal: React.FC = () => {
  const { state, quickJumpOpen, setQuickJumpOpen, navigateTo, setScope, openDeliveryReviewForItem } = useApp();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const catalog: Array<{ key: string; kind: string; icon: string; title: string; sub: string; search: string; run: () => void }> = [];

    QUICK_JUMP_VIEWS.forEach((v) => {
      catalog.push({
        key: `v_${v.id}`,
        kind: 'View',
        icon: v.icon,
        title: v.title,
        sub: v.sub,
        search: `${v.title} ${v.sub}`.toLowerCase(),
        run: () => navigateTo(v.id),
      });
    });

    (
      [
        ...state.portfolios.map((u) => ({ level: 'portfolio' as const, u })),
        ...state.journeyLabs.map((u) => ({ level: 'lab' as const, u })),
        ...state.domains.map((u) => ({ level: 'domain' as const, u })),
        ...state.squads.map((u) => ({ level: 'squad' as const, u })),
      ]
    ).forEach(({ level, u }) => {
      const lbl = LEVEL_INFO[level].label;
      catalog.push({
        key: `u_${level}_${u.id}`,
        kind: lbl,
        icon: '🧭',
        title: u.name,
        sub: `${lbl} · Open in Ways of Working Improvement`,
        search: `${u.name} ${lbl}`.toLowerCase(),
        run: () => setScope(level, u.id, 'trends'),
      });
    });

    state.workItems.forEach((w) => {
      const jt = LEVEL_INFO[w.level].jiraType;
      catalog.push({
        key: `w_${w.id}`,
        kind: jt,
        icon: '📦',
        title: `${w.key} — ${w.title}`,
        sub: `${jt} · ${w.status} · Delivery Reviews`,
        search: `${w.key} ${w.title} ${jt}`.toLowerCase(),
        run: () => openDeliveryReviewForItem(w.id),
      });
    });

    state.quarterlyKpis
      .filter((r) => r.quarter === state.activeQuarter)
      .forEach((rec) => {
        const u = getUnitsForLevel(state, rec.ownerType).find((x) => x.id === rec.ownerId);
        rec.items.forEach((k) => {
          catalog.push({
            key: `k_${k.id}`,
            kind: 'Goal',
            icon: '🎯',
            title: `${k.code} · ${k.name}`,
            sub: `${u?.name || rec.ownerId} · Quarterly Goals`,
            search: `${k.code} ${k.name} ${u?.name || ''}`.toLowerCase(),
            run: () => setScope(rec.ownerType, rec.ownerId, 'kpis'),
          });
        });
      });

    if (!q) return catalog.slice(0, 14);
    return catalog.filter((c) => c.search.includes(q)).slice(0, 18);
  }, [query, state, navigateTo, setScope, openDeliveryReviewForItem]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query, quickJumpOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setQuickJumpOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      const target = items[activeIdx];
      setQuickJumpOpen(false);
      setQuery('');
      target.run();
    }
  };

  return (
    <div
      className={`qj-backdrop${quickJumpOpen ? ' open' : ''}`}
      data-testid="quick-jump-backdrop"
      hidden={!quickJumpOpen}
      aria-hidden={!quickJumpOpen}
      onClick={(e) => {
        if (e.target === e.currentTarget) setQuickJumpOpen(false);
      }}
    >
      {quickJumpOpen && (
        <div
          className="qj-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Quick Jump"
          onKeyDown={handleKeyDown}
        >
          <div className="qj-head">
            <span aria-hidden="true">🔍</span>
            <input
              type="text"
              autoFocus
              aria-label="Quick Jump search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to view, Portfolio, Lab, Domain, Squad, deliverable key (e.g. PUR-44), or Goal..."
            />
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setQuickJumpOpen(false)}>
              Esc
            </button>
          </div>
          <div className="qj-list">
            {items.length ? (
              items.map((it, idx) => (
                <button
                  key={it.key}
                  type="button"
                  className={`qj-item${idx === activeIdx ? ' active' : ''}`}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    setQuickJumpOpen(false);
                    setQuery('');
                    it.run();
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                    <span>{it.icon}</span>
                    <span>
                      <strong style={{ display: 'block' }}>{it.title}</strong>
                      <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>{it.sub}</span>
                    </span>
                  </span>
                  <span className="badge badge-standard">{it.kind}</span>
                </button>
              ))
            ) : (
              <div style={{ padding: 16, textAlign: 'center', color: 'var(--text-soft)' }}>No matching items.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
