import React from 'react';
import { useApp } from '@/state/AppContext';
import { getDomainsForScope, getLabsForPortfolio, getSquadsForScope } from '@/domain/orgHelpers';
import { downloadCsvFile, exportOrgStructureCsv } from '@/domain/configCsvEngine';
import { LevelTag } from '@/components/common/Badges';

export const OrgStructureView: React.FC = () => {
  const { state, updateState, setScope, openTeamHealthcheck, openDrawer, deleteOrgUnit, showToast } = useApp();
  const s = state.scope;
  const visibleLabs = getLabsForPortfolio(state, s.portfolioId);
  const visibleDoms = getDomainsForScope(state, s.portfolioId, s.labId);
  const visibleSqs = getSquadsForScope(state, s.portfolioId, s.labId, s.domainId);

  const openRoster = (level: 'portfolio' | 'lab' | 'domain' | 'squad', id: string) => {
    updateState((prev) => ({ ...prev, somViewMode: 'roster' }));
    setScope(level, id, 'som');
  };

  const confirmAndDelete = (level: 'portfolio' | 'lab' | 'domain' | 'squad', id: string, name: string) => {
    if (typeof window.confirm === 'function' && !window.confirm(`Delete "${name}" and any child teams/checks underneath it?`)) {
      return;
    }
    deleteOrgUnit(level, id);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Organization Hierarchy &amp; Guiding Teams</h1>
          <p className="page-desc">
            4-column cascading configurator driven by the Selected Scope bar. Click a parent card to filter children, or jump directly to Roster or Healthcheck.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              const csv = exportOrgStructureCsv(state);
              downloadCsvFile(csv, 'pdlc-organization-structure.csv');
              showToast('Exported Organization Structure CSV template.');
            }}
          >
            📤 Export CSV
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => openDrawer({ type: 'config_csv_import', section: 'org' })}
          >
            📥 Import CSV
          </button>
        </div>
      </div>

      <div className="hierarchy-grid">
        <div className="hier-col">
          <div className="hier-col-header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <LevelTag level="portfolio" label={`1. Portfolios (${state.portfolios.length})`} />
              <button type="button" className="btn btn-primary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'portfolio', unitId: null })}>+ New</button>
            </div>
          </div>
          <div className="hier-col-body">
            {state.portfolios.map((pf) => (
              <div
                key={pf.id}
                data-testid={`org-card-${pf.id}`}
                className={`hier-item${s.portfolioId === pf.id ? ' selected' : ''}`}
                onClick={() => setScope('portfolio', pf.id)}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{pf.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-soft)', marginBottom: 8 }}>PMO: {pf.blueprintAssignments?.pf_pmo || 'Unassigned'}</div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => openRoster('portfolio', pf.id)}>Roster</button>
                  <button type="button" data-action="healthcheck" className="btn btn-secondary btn-xs" onClick={() => openTeamHealthcheck('portfolio', pf.id)}>Healthcheck</button>
                  <button type="button" className="btn btn-secondary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'portfolio', unitId: pf.id })}>Edit</button>
                  {state.portfolios.length > 1 && (
                    <button type="button" className="btn btn-danger btn-xs" onClick={() => confirmAndDelete('portfolio', pf.id, pf.name)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hier-col">
          <div className="hier-col-header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <LevelTag level="lab" label={`2. Journey Labs (${visibleLabs.length})`} />
              <button type="button" className="btn btn-primary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'lab', unitId: null })}>+ New</button>
            </div>
          </div>
          <div className="hier-col-body">
            {visibleLabs.map((lab) => (
              <div
                key={lab.id}
                data-testid={`org-card-${lab.id}`}
                className={`hier-item${s.labId === lab.id ? ' selected' : ''}`}
                onClick={() => setScope('lab', lab.id)}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{lab.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-soft)', marginBottom: 8 }}>Lead: {lab.blueprintAssignments?.lab_lead || '—'}</div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => openRoster('lab', lab.id)}>Roster</button>
                  <button type="button" data-action="healthcheck" className="btn btn-secondary btn-xs" onClick={() => openTeamHealthcheck('lab', lab.id)}>Healthcheck</button>
                  <button type="button" className="btn btn-secondary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'lab', unitId: lab.id })}>Edit</button>
                  <button type="button" className="btn btn-danger btn-xs" onClick={() => confirmAndDelete('lab', lab.id, lab.name)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hier-col">
          <div className="hier-col-header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <LevelTag level="domain" label={`3. Domains (${visibleDoms.length})`} />
              <button type="button" className="btn btn-primary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'domain', unitId: null })}>+ New</button>
            </div>
          </div>
          <div className="hier-col-body">
            {visibleDoms.map((dom) => (
              <div
                key={dom.id}
                data-testid={`org-card-${dom.id}`}
                className={`hier-item${s.domainId === dom.id ? ' selected' : ''}`}
                onClick={() => setScope('domain', dom.id)}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{dom.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-soft)', marginBottom: 8 }}>Lead: {dom.blueprintAssignments?.dom_lead || '—'}</div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => openRoster('domain', dom.id)}>Roster</button>
                  <button type="button" data-action="healthcheck" className="btn btn-secondary btn-xs" onClick={() => openTeamHealthcheck('domain', dom.id)}>Healthcheck</button>
                  <button type="button" className="btn btn-secondary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'domain', unitId: dom.id })}>Edit</button>
                  <button type="button" className="btn btn-danger btn-xs" onClick={() => confirmAndDelete('domain', dom.id, dom.name)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="hier-col">
          <div className="hier-col-header">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <LevelTag level="squad" label={`4. Squads (${visibleSqs.length})`} />
              <button type="button" className="btn btn-primary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'squad', unitId: null })}>+ New</button>
            </div>
          </div>
          <div className="hier-col-body">
            {visibleSqs.map((sq) => (
              <div
                key={sq.id}
                data-testid={`org-card-${sq.id}`}
                className={`hier-item${s.squadId === sq.id ? ' selected' : ''}`}
                onClick={() => setScope('squad', sq.id)}
              >
                <div style={{ fontWeight: 700, marginBottom: 4 }}>{sq.name}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-soft)', marginBottom: 8 }}>PM: {sq.blueprintAssignments?.sq_pm || '—'} · {sq.size} ppl</div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="btn btn-primary btn-xs" onClick={() => openRoster('squad', sq.id)}>Roster</button>
                  <button type="button" data-action="healthcheck" className="btn btn-secondary btn-xs" onClick={() => openTeamHealthcheck('squad', sq.id)}>Healthcheck</button>
                  <button type="button" className="btn btn-secondary btn-xs" onClick={() => openDrawer({ type: 'org_edit', level: 'squad', unitId: sq.id })}>Edit</button>
                  <button type="button" className="btn btn-danger btn-xs" onClick={() => confirmAndDelete('squad', sq.id, sq.name)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
