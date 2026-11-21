import React, { useState } from 'react';
import type { ViewId } from '@/types/pdlc';
import type { MetricPillarKey } from '@/components/ui/MetricPillar';
import { useApp } from '@/state/AppContext';
import { getUserInitials } from '@/domain/userSession';

interface NavItemDef {
  view: ViewId;
  icon: string;
  label: string;
  pillar?: MetricPillarKey;
  pillarTitle?: string;
}

const REVIEW_ITEMS: NavItemDef[] = [
  { view: 'qbr', icon: '📑', label: 'Quarterly Business Review', pillarTitle: 'Goals, Delivery & WoW Metrics' },
  { view: 'portfolio', icon: '📊', label: 'Delivery Rollup', pillarTitle: 'WoW & Delivery Metrics' },
  { view: 'trends', icon: '📈', label: 'Ways of Working Improvement', pillar: 'wow', pillarTitle: 'Primary: WoW Metric' },
  { view: 'compare', icon: '🤝', label: 'Community of Practice', pillar: 'wow', pillarTitle: 'WoW Metric' },
  { view: 'grid', icon: '🧭', label: 'Ways of Working', pillar: 'wow', pillarTitle: 'WoW' },
  { view: 'audit', icon: '📜', label: 'Ways of Working History', pillar: 'wow', pillarTitle: 'WoW' },
  { view: 'onboarding', icon: '🎓', label: 'Playbooks', pillar: 'wow', pillarTitle: 'WoW' },
  { view: 'workitems', icon: '📦', label: 'Delivery Reviews', pillar: 'delivery', pillarTitle: 'Delivery Metric' },
];

const INSPECT_ITEMS: NavItemDef[] = [
  { view: 'healthcheck', icon: '🩺', label: 'Ways of Working Healthcheck', pillar: 'wow', pillarTitle: 'WoW Metric' },
  { view: 'run_review', icon: '✅', label: 'Delivery Healthcheck', pillar: 'delivery', pillarTitle: 'Delivery Metric' },
  { view: 'results_healthcheck', icon: '📊', label: 'Goals Healthcheck', pillar: 'goals', pillarTitle: 'Goals Metric' },
];

const CONFIG_ITEMS: NavItemDef[] = [
  { view: 'org', icon: '🏢', label: 'Organization Structure' },
  { view: 'som', icon: '🏛️', label: 'Role Blueprint & Roster' },
  { view: 'kpis', icon: '🎯', label: 'Quarterly Goals & Alignment', pillar: 'goals', pillarTitle: 'Goals Metric' },
  { view: 'config_wow', icon: '⚙️', label: 'Ways of Working & Goals', pillar: 'wow', pillarTitle: 'WoW' },
  { view: 'config_deliverables', icon: '📥', label: 'Deliverables & Jira Import', pillar: 'delivery', pillarTitle: 'Delivery Metric' },
];

export const Sidebar: React.FC = () => {
  const {
    state,
    updateState,
    navigateTo,
    setQuickJumpOpen,
    activeUser,
    setUserSwitcherOpen,
    themePref,
    setThemePref,
    resetDemoData,
  } = useApp();

  const [forceOpen, setForceOpen] = useState(false);

  const toggleSidebar = () => {
    const nextCollapsed = !state.sidebarCollapsed;
    setForceOpen(!nextCollapsed);
    updateState((prev) => ({ ...prev, sidebarCollapsed: nextCollapsed }));
  };

  return (
    <aside
      className={`sidebar${state.sidebarCollapsed ? ' collapsed' : ''}${forceOpen ? ' force-open' : ''}`}
      id="appSidebar"
    >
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
        id="currentUserBtn"
        data-testid="current-user-btn"
        className="user-session-btn"
        onClick={() => setUserSwitcherOpen(true)}
        title={
          activeUser.kind === 'admin'
            ? 'Logged in as Administrator (All Teams · Unrestricted). Click to switch user.'
            : `Logged in as ${activeUser.name} (${activeUser.roleName} · ${activeUser.unitName}). Click to switch user.`
        }
      >
        <span className={`user-avatar${activeUser.kind === 'admin' ? ' is-admin' : ''}`}>
          {activeUser.kind === 'admin' ? '🛡️' : getUserInitials(activeUser.name)}
        </span>
        <span className="user-meta">
          <span className="user-name">{activeUser.name}</span>
          <span className="user-sub">
            {activeUser.kind === 'admin'
              ? activeUser.unitName
              : `${activeUser.roleName} · ${activeUser.unitName}`}
          </span>
        </span>
        <span className="user-chevron" style={{ fontSize: 11, color: 'var(--text-soft)' }}>
          ⇅
        </span>
      </button>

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
            title={item.label}
            aria-current={state.view === item.view ? 'page' : undefined}
            className={`nav-btn${state.view === item.view ? ' active' : ''}`}
            onClick={() => navigateTo(item.view)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </span>
            {item.pillar ? (
              <span
                className={`pillar-dot pillar-dot-${item.pillar} nav-label`}
                title={item.pillarTitle}
              />
            ) : item.view === 'qbr' ? (
              <span className="nav-label" style={{ display: 'inline-flex', gap: 3 }} title="Goals, Delivery & WoW Metrics">
                <span className="pillar-dot pillar-dot-goals" />
                <span className="pillar-dot pillar-dot-delivery" />
                <span className="pillar-dot pillar-dot-wow" />
              </span>
            ) : item.view === 'portfolio' ? (
              <span className="nav-label" style={{ display: 'inline-flex', gap: 3 }} title="WoW & Delivery Metrics">
                <span className="pillar-dot pillar-dot-wow" />
                <span className="pillar-dot pillar-dot-delivery" />
              </span>
            ) : null}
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
            title={item.label}
            aria-current={state.view === item.view ? 'page' : undefined}
            className={`nav-btn${state.view === item.view ? ' active' : ''}`}
            onClick={() => navigateTo(item.view)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </span>
            {item.pillar && (
              <span
                className={`pillar-dot pillar-dot-${item.pillar} nav-label`}
                title={item.pillarTitle}
              />
            )}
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
            title={item.label}
            aria-current={state.view === item.view ? 'page' : undefined}
            className={`nav-btn${state.view === item.view ? ' active' : ''}`}
            onClick={() => navigateTo(item.view)}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
              <span>{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </span>
            {item.pillar && (
              <span
                className={`pillar-dot pillar-dot-${item.pillar} nav-label`}
                title={item.pillarTitle}
              />
            )}
          </button>
        ))}
      </div>

      <div className="sidebar-footer">
        <div className="sidebar-metric-key" aria-label="Metric Pillars Legend">
          <div style={{ fontSize: 10, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-soft)', marginBottom: 2 }}>
            Metric Pillars
          </div>
          <div className="sidebar-metric-key-row">
            <span className="pillar-dot pillar-dot-wow" />
            <span><strong>WoW</strong> · Practices &amp; Stage RAG</span>
          </div>
          <div className="sidebar-metric-key-row">
            <span className="pillar-dot pillar-dot-delivery" />
            <span><strong>Delivery</strong> · Epics &amp; Flow (TTE/TTM)</span>
          </div>
          <div className="sidebar-metric-key-row">
            <span className="pillar-dot pillar-dot-goals" />
            <span><strong>Goals</strong> · Quarterly Targets</span>
          </div>
        </div>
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
