import React from 'react';
import type { ViewId } from '@/types/pdlc';
import { useApp } from '@/state/AppContext';

const REVIEW_ITEMS: Array<{ view: ViewId; icon: string; label: string }> = [
  { view: 'qbr', icon: '📑', label: 'Quarterly Business Review' },
  { view: 'portfolio', icon: '📊', label: 'Delivery Rollup' },
  { view: 'trends', icon: '📈', label: 'Ways of Working Improvement' },
  { view: 'compare', icon: '🤝', label: 'Community of Practice' },
  { view: 'grid', icon: '🧭', label: 'Ways of Working' },
  { view: 'audit', icon: '📜', label: 'Ways of Working History' },
  { view: 'onboarding', icon: '🎓', label: 'Playbooks' },
  { view: 'workitems', icon: '📦', label: 'Delivery Reviews' },
];

const INSPECT_ITEMS: Array<{ view: ViewId; icon: string; label: string }> = [
  { view: 'healthcheck', icon: '🩺', label: 'Ways of Working Healthcheck' },
  { view: 'run_review', icon: '✅', label: 'Delivery Healthcheck' },
  { view: 'results_healthcheck', icon: '📊', label: 'Results Healthcheck' },
];

const CONFIG_ITEMS: Array<{ view: ViewId; icon: string; label: string }> = [
  { view: 'org', icon: '🏢', label: 'Organization Structure' },
  { view: 'som', icon: '🏛️', label: 'Role Blueprint & Roster' },
  { view: 'kpis', icon: '🎯', label: 'Quarterly OKRs & Alignment' },
  { view: 'config_wow', icon: '⚙️', label: 'Ways of Working & Goals' },
];

export const Sidebar: React.FC = () => {
  const {
    state,
    updateState,
    navigateTo,
    setQuickJumpOpen,
    themePref,
    setThemePref,
    resetDemoData,
  } = useApp();

  const toggleSidebar = () => {
    updateState((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  };

  return (
    <aside className={`sidebar${state.sidebarCollapsed ? ' collapsed' : ''}`} id="appSidebar">
      <div className="brand">
        <div className="brand-icon">PC</div>
        <div className="brand-text">
          <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text)' }}>PDLC Compass</div>
          <div style={{ fontSize: 11, color: 'var(--text-soft)' }}>Standard Operating Model</div>
        </div>
        <button
          type="button"
          className="sidebar-toggle"
          id="sidebarToggleBtn"
          aria-label="Toggle sidebar"
          onClick={toggleSidebar}
        >
          {state.sidebarCollapsed ? '»' : '«'}
        </button>
      </div>

      <button
        type="button"
        className="nav-btn"
        style={{ border: '1px solid var(--border)', background: 'var(--surface)', marginBottom: 6 }}
        onClick={() => setQuickJumpOpen(true)}
        title="Quick Jump (Ctrl/Cmd+K)"
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <span>🔍</span>
          <span className="nav-label">Quick Jump...</span>
        </span>
        <span className="nav-label" style={{ fontSize: 10.5, fontFamily: 'var(--mono)' }}>⌘K</span>
      </button>

      <div data-nav-section="review">
        <div className="nav-section">Review &amp; Insights</div>
        {REVIEW_ITEMS.map((item) => (
          <button
            key={item.view}
            type="button"
            data-view={item.view}
            className={`nav-btn${state.view === item.view ? ' active' : ''}`}
            onClick={() => navigateTo(item.view)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </span>
          </button>
        ))}
      </div>

      <div data-nav-section="inspect">
        <div className="nav-section">Inspect &amp; Adapt</div>
        {INSPECT_ITEMS.map((item) => (
          <button
            key={item.view}
            type="button"
            data-view={item.view}
            className={`nav-btn${state.view === item.view ? ' active' : ''}`}
            onClick={() => navigateTo(item.view)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </span>
          </button>
        ))}
      </div>

      <div data-nav-section="configure">
        <div className="nav-section">Configure &amp; Govern</div>
        {CONFIG_ITEMS.map((item) => (
          <button
            key={item.view}
            type="button"
            data-view={item.view}
            className={`nav-btn${state.view === item.view ? ' active' : ''}`}
            onClick={() => navigateTo(item.view)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="sidebar-footer">
        <div style={{ fontSize: 10.5, fontWeight: 700, textTransform: 'uppercase', marginBottom: 5 }}>Appearance</div>
        <div className="theme-switcher" id="themeSwitcher">
          <button
            type="button"
            className={`theme-btn${themePref === 'system' ? ' active' : ''}`}
            onClick={() => setThemePref('system')}
          >
            🖥 System
          </button>
          <button
            type="button"
            className={`theme-btn${themePref === 'light' ? ' active' : ''}`}
            onClick={() => setThemePref('light')}
          >
            ☀ Light
          </button>
          <button
            type="button"
            className={`theme-btn${themePref === 'dark' ? ' active' : ''}`}
            onClick={() => setThemePref('dark')}
          >
            🌙 Dark
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 6 }}>
          <span className="badge badge-approved" style={{ fontSize: 9.5 }}>React + Vite</span>
          <button type="button" className="btn btn-ghost btn-xs" onClick={resetDemoData}>
            ↺ Reset
          </button>
        </div>
      </div>
    </aside>
  );
};
