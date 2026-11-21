import React, { useEffect, useMemo, useState } from 'react';
import type {
  AgileEventDefinition,
  OrgLevel,
  RaciValue,
  RagScore,
  StageId,
  StageProcedure,
  ViewId,
  WorkItem,
} from '@/types/pdlc';
import { INTERNAL_VIEW_OPTIONS, LEVEL_INFO, SOPS, STAGES, STANDARD_CHECKS } from '@/data/framework';
import { useApp } from '@/state/AppContext';
import {
  computeStandardRagDist,
  enforceSingleAccountable,
  getStageIndex,
  isImprovementActionOverdue,
  validateNamedVersion,
} from '@/domain/qualityModel';
import {
  getDefaultWowUnit,
  getEffectiveRolesForUnit,
  getParentPortfolioPmo,
  getRetrospectiveEvent,
  getStageProcedure,
  getUnitHealthchecks,
  getUnitsForLevel,
} from '@/domain/orgHelpers';
import { getTeamOkrs, getWorkMixCategories } from '@/domain/workItemEngine';
import {
  applyJiraCsvImport,
  buildJiraImportPreview,
  parseCsv,
  SAMPLE_JIRA_CSV,
  suggestJiraColumnMapping,
  WORK_ITEM_IMPORT_FIELDS,
  type JiraColumnMapping,
  type WorkItemImportField,
} from '@/domain/jiraCsvImport';
import { downloadCsvFile, exportDeliverablesCsv } from '@/domain/configCsvEngine';
import { ConfigCsvDrawerContent } from '@/components/layout/ConfigCsvDrawerContent';
import { LevelTag, RagBadge, RagDistLozenges } from '@/components/common/Badges';

export const SlideOverDrawer: React.FC = () => {
  const {
    state,
    updateState,
    drawer,
    closeDrawer,
    showToast,
    toggleImprovementAction,
    openTeamHealthcheck,
  } = useApp();

  // Procedure editor state
  const [procName, setProcName] = useState('');
  const [procSopId, setProcSopId] = useState('sop_intake_pm');
  const [procDocUrl, setProcDocUrl] = useState('');
  const [procEventName, setProcEventName] = useState('');
  const [procEventCadence, setProcEventCadence] = useState('');
  const [procEventDocUrl, setProcEventDocUrl] = useState('');
  const [procEventLinkType, setProcEventLinkType] = useState<'none' | 'internal' | 'external'>('none');
  const [procEventViewId, setProcEventViewId] = useState<ViewId>('workitems');
  const [procEventUrl, setProcEventUrl] = useState('');
  const [procEventLinkLabel, setProcEventLinkLabel] = useState('');
  const [procRaci, setProcRaci] = useState<Record<string, RaciValue>>({});
  const [procNotes, setProcNotes] = useState<Record<string, string>>({});
  const [versionName, setVersionName] = useState('');
  const [versionSummary, setVersionSummary] = useState('');
  const [versionError, setVersionError] = useState<string | null>(null);

  // Retrospective event editor state
  const [retroName, setRetroName] = useState('');
  const [retroCadence, setRetroCadence] = useState('');
  const [retroPurpose, setRetroPurpose] = useState('');
  const [retroDocUrl, setRetroDocUrl] = useState('');
  const [retroLinkType, setRetroLinkType] = useState<'none' | 'internal' | 'external'>('internal');
  const [retroViewId, setRetroViewId] = useState<ViewId>('healthcheck');
  const [retroUrl, setRetroUrl] = useState('');
  const [retroLinkLabel, setRetroLinkLabel] = useState('');

  // Deviation form state
  const [devRoleName, setDevRoleName] = useState('');
  const [devHolder, setDevHolder] = useState('');
  const [devJust, setDevJust] = useState('');

  // Custom check form state
  const [ccName, setCcName] = useState('');
  const [ccGreen, setCcGreen] = useState('');
  const [ccRed, setCcRed] = useState('');

  // Add OKR / Edit Doc URL state
  const [okrCode, setOkrCode] = useState('');
  const [okrName, setOkrName] = useState('');
  const [okrUnit, setOkrUnit] = useState('%');
  const [okrDir, setOkrDir] = useState<'higher' | 'lower'>('higher');
  const [okrGoal, setOkrGoal] = useState('80');
  const [okrMin, setOkrMin] = useState('65');
  const [okrDocUrl, setOkrDocUrl] = useState('');
  const [okrWorkMixId, setOkrWorkMixId] = useState('');

  // Org edit state
  const [orgName, setOrgName] = useState('');

  // Work Item Create/Edit state
  const [wiLevel, setWiLevel] = useState<OrgLevel>('lab');
  const [wiUnitId, setWiUnitId] = useState('');
  const [wiParentId, setWiParentId] = useState('');
  const [wiKey, setWiKey] = useState('');
  const [wiTitle, setWiTitle] = useState('');
  const [wiWorkMix, setWiWorkMix] = useState<string>('');
  const [wiStage, setWiStage] = useState<StageId>('in_progress');
  const [wiTargetStart, setWiTargetStart] = useState('');
  const [wiTargetEnd, setWiTargetEnd] = useState('');
  const [wiDueDate, setWiDueDate] = useState('');
  const [wiResDate, setWiResDate] = useState('');
  const [wiPrimaryKpiId, setWiPrimaryKpiId] = useState('');
  const [wiOutcome, setWiOutcome] = useState('');
  const [wiLessons, setWiLessons] = useState('');
  const [wiError, setWiError] = useState<string | null>(null);

  // Jira CSV Import state
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState('');
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [csvMapping, setCsvMapping] = useState<JiraColumnMapping>(() => suggestJiraColumnMapping([]));
  const [csvDefaultLevel, setCsvDefaultLevel] = useState<OrgLevel>('lab');
  const [csvMode, setCsvMode] = useState<'upsert' | 'append'>('upsert');

  const loadCsvContent = (raw: string, fileName = '') => {
    setCsvText(raw);
    if (fileName) setCsvFileName(fileName);
    const parsed = parseCsv(raw);
    setCsvHeaders(parsed.headers);
    setCsvRows(parsed.rows);
    setCsvMapping(suggestJiraColumnMapping(parsed.headers));
  };

  useEffect(() => {
    setVersionError(null);
    setWiError(null);
    if (!drawer) return;
    if (drawer.type === 'edit_procedure') {
      const unit = drawer.isDefault
        ? getDefaultWowUnit(state, drawer.level)
        : getUnitsForLevel(state, drawer.level).find((u) => u.id === drawer.unitId);
      if (unit) {
        const proc = getStageProcedure(state, drawer.level, unit, drawer.stageId);
        setProcName(proc.name);
        setProcSopId(proc.sopId);
        setProcDocUrl(proc.docUrl || '');
        setProcEventName(proc.agileEvent?.name || '');
        setProcEventCadence(proc.agileEvent?.cadence || '');
        setProcEventDocUrl(proc.agileEvent?.docUrl || '');
        setProcEventLinkType(proc.agileEvent?.link?.type || 'none');
        setProcEventViewId(proc.agileEvent?.link?.viewId || 'workitems');
        setProcEventUrl(proc.agileEvent?.link?.url || '');
        setProcEventLinkLabel(proc.agileEvent?.link?.label || '');
        setProcRaci({ ...proc.raci });
        setProcNotes({ ...proc.notes });
        setVersionName(`${drawer.stageId.toUpperCase()} Procedure Refresh`);
        setVersionSummary('Updated stage procedure and RACI responsibilities.');
      }
    } else if (drawer.type === 'edit_retrospective') {
      const unit = drawer.isDefault
        ? getDefaultWowUnit(state, drawer.level)
        : getUnitsForLevel(state, drawer.level).find((u) => u.id === drawer.unitId);
      if (unit) {
        const retro = getRetrospectiveEvent(state, drawer.level, unit);
        setRetroName(retro.name || '');
        setRetroCadence(retro.cadence || '');
        setRetroPurpose(retro.purpose || '');
        setRetroDocUrl(retro.docUrl || '');
        setRetroLinkType(retro.link?.type || 'none');
        setRetroViewId(retro.link?.viewId || 'healthcheck');
        setRetroUrl(retro.link?.url || '');
        setRetroLinkLabel(retro.link?.label || '');
      }
    } else if (drawer.type === 'edit_okr_doc') {
      const rec = state.quarterlyKpis.find((k) => k.id === drawer.recId);
      setOkrDocUrl(rec?.items[drawer.idx]?.docUrl || '');
    } else if (drawer.type === 'org_edit') {
      if (drawer.unitId) {
        const u = getUnitsForLevel(state, drawer.level).find((x) => x.id === drawer.unitId);
        setOrgName(u?.name || '');
      } else {
        setOrgName('');
      }
    } else if (drawer.type === 'add_deviation') {
      setDevRoleName('');
      setDevHolder('');
      setDevJust('');
    } else if (drawer.type === 'add_custom_check') {
      setCcName('');
      setCcGreen('');
      setCcRed('');
    } else if (drawer.type === 'add_okr') {
      setOkrCode('');
      setOkrName('');
      setOkrDocUrl('');
      setOkrWorkMixId('');
    } else if (drawer.type === 'work_item_edit') {
      const existing = drawer.itemId ? state.workItems.find((w) => w.id === drawer.itemId) : null;
      if (existing) {
        setWiLevel(existing.level);
        setWiUnitId(existing.unitId);
        setWiParentId(existing.parentWorkItemId || '');
        setWiKey(existing.key);
        setWiTitle(existing.title);
        setWiWorkMix(existing.workMix || '');
        setWiStage(existing.currentStage);
        setWiTargetStart(existing.targetStart || '');
        setWiTargetEnd(existing.targetEnd || '');
        setWiDueDate(existing.dueDate || '');
        setWiResDate(existing.resolutionDate || '');
        setWiPrimaryKpiId(existing.primaryKpiId || '');
        setWiOutcome(existing.outcome || '');
        setWiLessons(existing.lessons || '');
      } else {
        const defaultLv: OrgLevel = 'lab';
        const defaultUnits = getUnitsForLevel(state, defaultLv);
        const scopedUnit =
          state.scope.labId !== 'all' && defaultUnits.some((u) => u.id === state.scope.labId)
            ? state.scope.labId
            : defaultUnits[0]?.id || '';
        setWiLevel(defaultLv);
        setWiUnitId(scopedUnit);
        setWiParentId('');
        setWiKey('');
        setWiTitle('');
        setWiWorkMix('');
        setWiStage('in_progress');
        setWiTargetStart('2026-11-01');
        setWiTargetEnd('2026-12-15');
        setWiDueDate('2026-12-15');
        setWiResDate('');
        setWiPrimaryKpiId('');
        setWiOutcome('');
        setWiLessons('');
      }
    } else if (drawer.type === 'jira_csv_import') {
      setCsvText('');
      setCsvFileName('');
      setCsvHeaders([]);
      setCsvRows([]);
      setCsvMapping(suggestJiraColumnMapping([]));
      setCsvDefaultLevel('lab');
      setCsvMode('upsert');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawer]);

  const csvPreviewRows = useMemo(() => {
    if (drawer?.type !== 'jira_csv_import' || !csvRows.length) return [];
    return buildJiraImportPreview(state, csvRows, csvMapping, csvDefaultLevel);
  }, [drawer?.type, state, csvRows, csvMapping, csvDefaultLevel]);

  let kicker = '';
  let title = '';
  let body: React.ReactNode = null;
  let footer: React.ReactNode = (
    <button type="button" className="btn btn-primary" onClick={closeDrawer}>
      Done
    </button>
  );

  if (drawer?.type === 'sop') {
    const sop = SOPS[drawer.sopId] || SOPS.sop_intake_pm;
    kicker = `STANDARD OPERATING PROCEDURE · ${drawer.stageCode}`;
    title = `📄 ${sop.title}`;
    body = (
      <div className="stack">
        <div className="sop-box">
          <h4>Procedure Steps</h4>
          <ol style={{ margin: 0, paddingLeft: 18 }}>
            {sop.steps.map((s) => (
              <li key={s} style={{ marginBottom: 4 }}>{s}</li>
            ))}
          </ol>
        </div>
        <div className="sop-box">
          <h4>Quality Checklist</h4>
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {sop.checklist.map((c) => (
              <li key={c} style={{ marginBottom: 4 }}>{c}</li>
            ))}
          </ul>
        </div>
        {(drawer.docUrl || sop.docUrl) && (
          <a className="btn btn-secondary btn-sm" href={drawer.docUrl || sop.docUrl} target="_blank" rel="noopener noreferrer">
            🔗 Open Full Documentation
          </a>
        )}
      </div>
    );
  } else if (drawer?.type === 'version') {
    const v = state.approachVersions.find((x) => x.id === drawer.versionId);
    if (v) {
      const unit =
        v.unitId === '__default__'
          ? getDefaultWowUnit(state, v.level)
          : getUnitsForLevel(state, v.level).find((u) => u.id === v.unitId);
      const hcs = v.unitId === '__default__' ? [] : getUnitHealthchecks(state, v.level, v.unitId);
      const beforeHc = [...hcs].reverse().find((h) => h.recordedAt <= v.effectiveDate) || null;
      const afterHc = hcs.find((h) => h.recordedAt > v.effectiveDate) || null;
      kicker = `WAYS OF WORKING VERSION · ${unit?.name || ''}`;
      title = `🏷️ ${v.name}`;
      body = (
        <div className="stack">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <LevelTag level={v.level} />
            <span className="badge badge-standard">Effective: {v.effectiveDate}</span>
            <span className="badge badge-standard">Author: {v.author}</span>
            <span className="badge badge-custom">{v.area}</span>
          </div>
          <div className="sop-box">
            <h4>Change Summary</h4>
            <p style={{ margin: 0 }}>{v.summary}</p>
          </div>
          {beforeHc && afterHc && (
            <div className="two-col">
              <div className="sop-box">
                <h4>Before ({beforeHc.recordedAt})</h4>
                <RagDistLozenges dist={computeStandardRagDist(v.level, beforeHc.ratings)} />
                <div style={{ fontSize: 12, marginTop: 6 }}>TTE {beforeHc.tteDays}d · TTM {beforeHc.ttmDays}d</div>
              </div>
              <div className="sop-box">
                <h4>After ({afterHc.recordedAt})</h4>
                <RagDistLozenges dist={computeStandardRagDist(v.level, afterHc.ratings)} />
                <div style={{ fontSize: 12, marginTop: 6 }}>TTE {afterHc.tteDays}d · TTM {afterHc.ttmDays}d</div>
              </div>
            </div>
          )}
        </div>
      );
    }
  } else if (drawer?.type === 'team_actions') {
    const unit = getUnitsForLevel(state, drawer.level).find((u) => u.id === drawer.unitId);
    const actions = state.improvementActions.filter((a) => a.level === drawer.level && a.unitId === drawer.unitId);
    kicker = `IMPROVEMENT ACTIONS · ${LEVEL_INFO[drawer.level].label.toUpperCase()}`;
    title = `🎯 ${unit?.name || drawer.unitId} — Improvement Actions`;
    body = (
      <div className="stack">
        {actions.length ? (
          actions.map((a) => {
            const overdue = isImprovementActionOverdue(a);
            return (
              <label
                key={a.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '9px 11px',
                  border: `1px solid ${overdue ? 'var(--red)' : 'var(--border)'}`,
                  borderRadius: 'var(--radius)',
                  background: 'var(--bg-canvas)',
                  cursor: 'pointer',
                }}
              >
                <span style={{ display: 'flex', gap: 8, textDecoration: a.status === 'done' ? 'line-through' : 'none' }}>
                  <input
                    type="checkbox"
                    checked={a.status === 'done'}
                    onChange={(e) => toggleImprovementAction(a.id, e.target.checked)}
                  />
                  <span>
                    <span className="badge badge-standard">{a.stageId.toUpperCase().replace('_', ' ')}</span>
                    <strong style={{ display: 'block', marginTop: 3 }}>{a.text}</strong>
                    <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>
                      Owner: {a.owner} · Target: {a.targetDate}
                    </span>
                  </span>
                </span>
                {a.status === 'done' ? (
                  <RagBadge rag="green" label="Done" />
                ) : overdue ? (
                  <RagBadge rag="red" label="Overdue" />
                ) : (
                  <RagBadge rag="amber" label="Open" />
                )}
              </label>
            );
          })
        ) : (
          <div style={{ color: 'var(--text-soft)' }}>No improvement actions logged yet.</div>
        )}
      </div>
    );
    footer = (
      <>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            closeDrawer();
            openTeamHealthcheck(drawer.level, drawer.unitId);
          }}
        >
          🩺 Open in Healthcheck →
        </button>
        <button type="button" className="btn btn-primary" onClick={closeDrawer}>
          Done
        </button>
      </>
    );
  } else if (drawer?.type === 'edit_procedure') {
    const unit = drawer.isDefault
      ? getDefaultWowUnit(state, drawer.level)
      : getUnitsForLevel(state, drawer.level).find((u) => u.id === drawer.unitId);
    const roles = unit ? getEffectiveRolesForUnit(state, drawer.level, unit) : [];
    kicker = `EDIT PROCEDURE · ${drawer.stageId.toUpperCase()}`;
    title = `${unit?.name || ''} — ${drawer.stageId.toUpperCase()}`;
    const handleSaveProc = () => {
      const check = validateNamedVersion(versionName);
      if (!check.valid) {
        setVersionError(check.error || 'Invalid version name.');
        return;
      }
      const accCount = Object.values(procRaci).filter((v) => v === 'A').length;
      if (accCount !== 1) {
        setVersionError('Exactly one role must be Accountable (A) per stage procedure.');
        return;
      }
      const agileEvent: AgileEventDefinition | undefined = procEventName.trim()
        ? {
            name: procEventName.trim(),
            cadence: procEventCadence.trim() || undefined,
            docUrl: procEventDocUrl.trim() || undefined,
            link:
              procEventLinkType === 'internal'
                ? {
                    type: 'internal',
                    viewId: procEventViewId,
                    label: procEventLinkLabel.trim() || undefined,
                  }
                : procEventLinkType === 'external' && procEventUrl.trim()
                  ? {
                      type: 'external',
                      url: procEventUrl.trim(),
                      label: procEventLinkLabel.trim() || undefined,
                    }
                  : null,
          }
        : undefined;
      const updatedProc: StageProcedure = {
        name: procName.trim() || 'Updated Procedure',
        sopId: procSopId,
        docUrl: procDocUrl.trim() || undefined,
        agileEvent,
        isCustom: !drawer.isDefault,
        raci: { ...procRaci },
        notes: { ...procNotes },
      };
      updateState((prev) => {
        const nextVersions = [
          {
            id: `ver_${Date.now()}`,
            level: drawer.level,
            unitId: drawer.isDefault ? '__default__' : drawer.unitId,
            name: versionName.trim(),
            effectiveDate: '2026-11-19',
            author: 'Ways of Working Lead',
            area: drawer.stageId.toUpperCase(),
            summary: versionSummary.trim() || 'Updated stage procedure.',
          },
          ...prev.approachVersions,
        ];
        if (drawer.isDefault) {
          return {
            ...prev,
            defaultStageProcedures: {
              ...prev.defaultStageProcedures,
              [drawer.level]: {
                ...prev.defaultStageProcedures[drawer.level],
                [drawer.stageId]: updatedProc,
              },
            },
            defaultWowVersionNames: {
              ...prev.defaultWowVersionNames,
              [drawer.level]: versionName.trim(),
            },
            approachVersions: nextVersions,
          };
        }
        const updateList = <T extends { id: string; stageProcedures?: Partial<Record<StageId, StageProcedure>>; activeVersionName?: string }>(
          arr: T[]
        ): T[] =>
          arr.map((u) =>
            u.id === drawer.unitId
              ? {
                  ...u,
                  activeVersionName: versionName.trim(),
                  stageProcedures: { ...(u.stageProcedures || {}), [drawer.stageId]: updatedProc },
                }
              : u
          );
        return {
          ...prev,
          portfolios: drawer.level === 'portfolio' ? updateList(prev.portfolios) : prev.portfolios,
          journeyLabs: drawer.level === 'lab' ? updateList(prev.journeyLabs) : prev.journeyLabs,
          domains: drawer.level === 'domain' ? updateList(prev.domains) : prev.domains,
          squads: drawer.level === 'squad' ? updateList(prev.squads) : prev.squads,
          approachVersions: nextVersions,
        };
      });
      closeDrawer();
      showToast(`Published Named Version "${versionName.trim()}".`);
    };

    body = (
      <div className="stack">
        {versionError && (
          <div style={{ padding: '8px 10px', borderRadius: 'var(--radius)', background: 'var(--red-bg)', color: 'var(--red-text)', fontSize: 12, fontWeight: 600 }}>
            {versionError}
          </div>
        )}
        <div className="form-field">
          <label htmlFor="procNameInput">Procedure Name</label>
          <input id="procNameInput" type="text" value={procName} onChange={(e) => setProcName(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="procSopSelect">Linked In-App SOP</label>
          <select id="procSopSelect" value={procSopId} onChange={(e) => setProcSopId(e.target.value)}>
            {Object.values(SOPS).map((s) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="procDocUrlInput">External Documentation URL</label>
          <input id="procDocUrlInput" type="url" value={procDocUrl} onChange={(e) => setProcDocUrl(e.target.value)} />
        </div>
        <div className="sop-box">
          <h4>🗓️ Key Agile Event for Stage</h4>
          <div className="two-col" style={{ marginBottom: 8 }}>
            <div className="form-field">
              <label htmlFor="procEventName">Agile Event Name</label>
              <input
                id="procEventName"
                type="text"
                value={procEventName}
                onChange={(e) => setProcEventName(e.target.value)}
                placeholder="e.g., Three Amigos Refinement"
              />
            </div>
            <div className="form-field">
              <label htmlFor="procEventCadence">Cadence</label>
              <input
                id="procEventCadence"
                type="text"
                value={procEventCadence}
                onChange={(e) => setProcEventCadence(e.target.value)}
                placeholder="e.g., Weekly, Bi-Weekly"
              />
            </div>
          </div>
          <div className="form-field" style={{ marginBottom: 8 }}>
            <label htmlFor="procEventDocUrl">Event Documentation URL (Optional)</label>
            <input
              id="procEventDocUrl"
              type="url"
              value={procEventDocUrl}
              onChange={(e) => setProcEventDocUrl(e.target.value)}
              placeholder="https://docs.pdlc-compass.org/events/..."
            />
          </div>
          <div className="two-col" style={{ marginBottom: 8 }}>
            <div className="form-field">
              <label htmlFor="procEventLinkType">Supporting Event Page Link</label>
              <select
                id="procEventLinkType"
                value={procEventLinkType}
                onChange={(e) => setProcEventLinkType(e.target.value as 'none' | 'internal' | 'external')}
              >
                <option value="none">None</option>
                <option value="internal">In-App PDLC Compass Page</option>
                <option value="external">External URL</option>
              </select>
            </div>
            {procEventLinkType === 'internal' && (
              <div className="form-field">
                <label htmlFor="procEventViewId">In-App Page</label>
                <select
                  id="procEventViewId"
                  value={procEventViewId}
                  onChange={(e) => setProcEventViewId(e.target.value as ViewId)}
                >
                  {INTERNAL_VIEW_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.section}: {v.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {procEventLinkType === 'external' && (
              <div className="form-field">
                <label htmlFor="procEventUrl">External URL</label>
                <input
                  id="procEventUrl"
                  type="url"
                  value={procEventUrl}
                  onChange={(e) => setProcEventUrl(e.target.value)}
                  placeholder="https://miro.com/..."
                />
              </div>
            )}
          </div>
          {procEventLinkType !== 'none' && (
            <div className="form-field">
              <label htmlFor="procEventLinkLabel">Link Button Label (Optional)</label>
              <input
                id="procEventLinkLabel"
                type="text"
                value={procEventLinkLabel}
                onChange={(e) => setProcEventLinkLabel(e.target.value)}
                placeholder="e.g., Open Refinement Board"
              />
            </div>
          )}
        </div>
        <div className="form-field">
          <label htmlFor="procVersionName">Named Version (Never Numbered)</label>
          <input id="procVersionName" type="text" value={versionName} onChange={(e) => setVersionName(e.target.value)} placeholder="e.g., Discovery Trio Refresh" />
        </div>
        <div className="form-field">
          <label htmlFor="procVersionSummary">Change Summary</label>
          <textarea id="procVersionSummary" rows={2} value={versionSummary} onChange={(e) => setVersionSummary(e.target.value)} />
        </div>
        <div className="sop-box">
          <h4>RACI Assignment (Strictly 1 Accountable &apos;A&apos;)</h4>
          {roles.map((r) => (
            <div key={r.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span style={{ fontSize: 12.5, fontWeight: 600 }}>{r.name}</span>
              <select
                aria-label={`RACI for ${r.name}`}
                value={procRaci[r.id] || ''}
                onChange={(e) => setProcRaci((prev) => enforceSingleAccountable(prev, r.id, e.target.value as RaciValue))}
              >
                <option value="">—</option>
                <option value="A">A (Accountable)</option>
                <option value="R">R (Responsible)</option>
                <option value="C">C (Consulted)</option>
                <option value="I">I (Informed)</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={handleSaveProc}>Save Named Version</button>
      </>
    );
  } else if (drawer?.type === 'edit_retrospective') {
    const unit = drawer.isDefault
      ? getDefaultWowUnit(state, drawer.level)
      : getUnitsForLevel(state, drawer.level).find((u) => u.id === drawer.unitId);
    kicker = 'WAYS OF WORKING · ALL-STAGES RETROSPECTIVE EVENT';
    title = `🔄 ${unit?.name || ''} — Retrospective Event`;
    const handleSaveRetro = () => {
      if (!retroName.trim()) return;
      const updatedRetro: AgileEventDefinition = {
        name: retroName.trim(),
        cadence: retroCadence.trim() || undefined,
        purpose: retroPurpose.trim() || undefined,
        docUrl: retroDocUrl.trim() || undefined,
        link:
          retroLinkType === 'internal'
            ? {
                type: 'internal',
                viewId: retroViewId,
                label: retroLinkLabel.trim() || undefined,
              }
            : retroLinkType === 'external' && retroUrl.trim()
              ? {
                  type: 'external',
                  url: retroUrl.trim(),
                  label: retroLinkLabel.trim() || undefined,
                }
              : null,
      };
      updateState((prev) => {
        if (drawer.isDefault) {
          return {
            ...prev,
            defaultRetrospectiveEvents: {
              ...prev.defaultRetrospectiveEvents,
              [drawer.level]: updatedRetro,
            },
          };
        }
        const patch = <T extends { id: string; retrospectiveEvent?: AgileEventDefinition }>(arr: T[]): T[] =>
          arr.map((u) => (u.id === drawer.unitId ? { ...u, retrospectiveEvent: updatedRetro } : u));
        return {
          ...prev,
          portfolios: drawer.level === 'portfolio' ? patch(prev.portfolios) : prev.portfolios,
          journeyLabs: drawer.level === 'lab' ? patch(prev.journeyLabs) : prev.journeyLabs,
          domains: drawer.level === 'domain' ? patch(prev.domains) : prev.domains,
          squads: drawer.level === 'squad' ? patch(prev.squads) : prev.squads,
        };
      });
      closeDrawer();
      showToast(`Saved Retrospective Event "${updatedRetro.name}".`);
    };
    body = (
      <div className="stack">
        <div className="form-field">
          <label htmlFor="retroNameInput">Retrospective Event Name</label>
          <input
            id="retroNameInput"
            type="text"
            value={retroName}
            onChange={(e) => setRetroName(e.target.value)}
            placeholder="e.g., Squad Ways of Working Retrospective"
          />
        </div>
        <div className="form-field">
          <label htmlFor="retroCadenceInput">Cadence</label>
          <input
            id="retroCadenceInput"
            type="text"
            value={retroCadence}
            onChange={(e) => setRetroCadence(e.target.value)}
            placeholder="e.g., Bi-Weekly, Monthly, Quarterly"
          />
        </div>
        <div className="form-field">
          <label htmlFor="retroPurposeInput">Purpose / Scope (All 7 Stages)</label>
          <textarea
            id="retroPurposeInput"
            rows={2}
            value={retroPurpose}
            onChange={(e) => setRetroPurpose(e.target.value)}
          />
        </div>
        <div className="form-field">
          <label htmlFor="retroDocUrlInput">Retrospective Documentation URL (Optional)</label>
          <input
            id="retroDocUrlInput"
            type="url"
            value={retroDocUrl}
            onChange={(e) => setRetroDocUrl(e.target.value)}
            placeholder="https://docs.pdlc-compass.org/events/retrospective"
          />
        </div>
        <div className="two-col">
          <div className="form-field">
            <label htmlFor="retroLinkType">Supporting Retrospective Link</label>
            <select
              id="retroLinkType"
              value={retroLinkType}
              onChange={(e) => setRetroLinkType(e.target.value as 'none' | 'internal' | 'external')}
            >
              <option value="none">None</option>
              <option value="internal">In-App PDLC Compass Page</option>
              <option value="external">External URL</option>
            </select>
          </div>
          {retroLinkType === 'internal' && (
            <div className="form-field">
              <label htmlFor="retroViewId">In-App Page</label>
              <select
                id="retroViewId"
                value={retroViewId}
                onChange={(e) => setRetroViewId(e.target.value as ViewId)}
              >
                {INTERNAL_VIEW_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.section}: {v.label}
                  </option>
                ))}
              </select>
            </div>
          )}
          {retroLinkType === 'external' && (
            <div className="form-field">
              <label htmlFor="retroUrl">External URL</label>
              <input
                id="retroUrl"
                type="url"
                value={retroUrl}
                onChange={(e) => setRetroUrl(e.target.value)}
                placeholder="https://miro.com/..."
              />
            </div>
          )}
        </div>
        {retroLinkType !== 'none' && (
          <div className="form-field">
            <label htmlFor="retroLinkLabel">Link Button Label (Optional)</label>
            <input
              id="retroLinkLabel"
              type="text"
              value={retroLinkLabel}
              onChange={(e) => setRetroLinkLabel(e.target.value)}
              placeholder="e.g., Open Retro Board"
            />
          </div>
        )}
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={handleSaveRetro}>Save Retrospective Event</button>
      </>
    );
  } else if (drawer?.type === 'add_deviation') {
    const unit = getUnitsForLevel(state, drawer.level).find((u) => u.id === drawer.unitId);
    kicker = 'STANDARD OPERATING MODEL · DEVIATION';
    title = `Request Non-Blueprint Role (${unit?.name || ''})`;
    const saveDev = () => {
      if (!devRoleName.trim() || !unit) return;
      const newDev = {
        id: `nbr_${Date.now()}`,
        roleName: devRoleName.trim(),
        holder: devHolder.trim() || 'TBD',
        justification: devJust.trim() || 'Team need.',
        status: 'pending_pmo' as const,
        pmoNote: `Submitted to ${getParentPortfolioPmo(state, drawer.level, unit)} on 2026-11-19`,
        cooDecisionDate: null,
      };
      updateState((prev) => {
        const patch = <T extends { id: string; nonBlueprintRoles: typeof unit.nonBlueprintRoles }>(arr: T[]) =>
          arr.map((u) => (u.id === drawer.unitId ? { ...u, nonBlueprintRoles: [...u.nonBlueprintRoles, newDev] } : u));
        return {
          ...prev,
          portfolios: drawer.level === 'portfolio' ? patch(prev.portfolios) : prev.portfolios,
          journeyLabs: drawer.level === 'lab' ? patch(prev.journeyLabs) : prev.journeyLabs,
          domains: drawer.level === 'domain' ? patch(prev.domains) : prev.domains,
          squads: drawer.level === 'squad' ? patch(prev.squads) : prev.squads,
        };
      });
      closeDrawer();
      showToast(`Submitted "${devRoleName.trim()}" to Portfolio PMO.`);
    };
    body = (
      <div className="stack">
        <div className="form-field"><label htmlFor="devRoleName">Role Title</label><input id="devRoleName" type="text" value={devRoleName} onChange={(e) => setDevRoleName(e.target.value)} /></div>
        <div className="form-field"><label htmlFor="devHolder">Assigned Person</label><input id="devHolder" type="text" value={devHolder} onChange={(e) => setDevHolder(e.target.value)} /></div>
        <div className="form-field"><label htmlFor="devJust">Justification</label><textarea id="devJust" rows={3} value={devJust} onChange={(e) => setDevJust(e.target.value)} /></div>
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={saveDev}>Submit to PMO</button>
      </>
    );
  } else if (drawer?.type === 'add_custom_check') {
    kicker = 'CUSTOM SELF-IMPROVEMENT CHECK (EXCLUDED FROM CHARTS)';
    title = `Add Custom Check — ${drawer.stageId.toUpperCase()}`;
    const saveCc = () => {
      if (!ccName.trim()) return;
      updateState((prev) => ({
        ...prev,
        customChecks: [
          ...prev.customChecks,
          {
            id: `cust_${Date.now()}`,
            level: drawer.level,
            unitId: drawer.unitId,
            stageId: drawer.stageId,
            name: ccName.trim(),
            green: ccGreen.trim() || 'High quality',
            red: ccRed.trim() || 'Needs focus',
            latestRag: 'amber',
          },
        ],
      }));
      closeDrawer();
      showToast('Added custom self-improvement check (excluded from charts).');
    };
    body = (
      <div className="stack">
        <div className="form-field"><label htmlFor="ccName">Check Name</label><input id="ccName" type="text" value={ccName} onChange={(e) => setCcName(e.target.value)} /></div>
        <div className="form-field"><label htmlFor="ccGreen">Green Criteria</label><input id="ccGreen" type="text" value={ccGreen} onChange={(e) => setCcGreen(e.target.value)} /></div>
        <div className="form-field"><label htmlFor="ccRed">Red Criteria</label><input id="ccRed" type="text" value={ccRed} onChange={(e) => setCcRed(e.target.value)} /></div>
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={saveCc}>Add Check</button>
      </>
    );
  } else if (drawer?.type === 'add_okr') {
    kicker = `NEW QUARTERLY GOAL · ${drawer.quarter}`;
    title = 'Add Goal';
    const saveOkr = () => {
      if (!okrCode.trim() || !okrName.trim()) return;
      const qSlug = drawer.quarter.replace(/\s+/g, '');
      const recId = `kset_${drawer.ownerType}_${drawer.ownerId}_${qSlug}`;
      const newItem = {
        id: `k_${drawer.ownerType}_${drawer.ownerId}_${qSlug}_${okrCode.trim().toUpperCase()}`,
        code: okrCode.trim().toUpperCase(),
        name: okrName.trim(),
        unit: okrUnit,
        direction: okrDir,
        goal: parseFloat(okrGoal) || 80,
        minExpected: parseFloat(okrMin) || 65,
        docUrl: okrDocUrl.trim() || null,
        workMixId: okrWorkMixId || null,
        parentKpiRef: null,
        actual: null,
      };
      updateState((prev) => {
        const exists = prev.quarterlyKpis.some((r) => r.id === recId);
        const nextKpis = exists
          ? prev.quarterlyKpis.map((r) => (r.id === recId ? { ...r, items: [...r.items, newItem] } : r))
          : [...prev.quarterlyKpis, { id: recId, ownerType: drawer.ownerType, ownerId: drawer.ownerId, quarter: drawer.quarter, items: [newItem] }];
        return { ...prev, quarterlyKpis: nextKpis };
      });
      closeDrawer();
      showToast(`Added Goal ${newItem.code}.`);
    };
    body = (
      <div className="stack">
        <div className="form-field"><label htmlFor="okrCode">Goal Code</label><input id="okrCode" type="text" value={okrCode} onChange={(e) => setOkrCode(e.target.value)} placeholder="e.g., NPS-Q4" /></div>
        <div className="form-field"><label htmlFor="okrName">Goal Name</label><input id="okrName" type="text" value={okrName} onChange={(e) => setOkrName(e.target.value)} /></div>
        <div className="two-col">
          <div className="form-field"><label htmlFor="okrGoal">Goal</label><input id="okrGoal" type="number" value={okrGoal} onChange={(e) => setOkrGoal(e.target.value)} /></div>
          <div className="form-field"><label htmlFor="okrMin">Min Expected</label><input id="okrMin" type="number" value={okrMin} onChange={(e) => setOkrMin(e.target.value)} /></div>
        </div>
        <div className="two-col">
          <div className="form-field"><label htmlFor="okrUnit">Unit</label><input id="okrUnit" type="text" value={okrUnit} onChange={(e) => setOkrUnit(e.target.value)} /></div>
          <div className="form-field">
            <label htmlFor="okrDir">Direction</label>
            <select id="okrDir" value={okrDir} onChange={(e) => setOkrDir(e.target.value as 'higher' | 'lower')}>
              <option value="higher">Higher is better</option>
              <option value="lower">Lower is better</option>
            </select>
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="okrWorkMixSelect">Work Mix Category</label>
          <select id="okrWorkMixSelect" value={okrWorkMixId} onChange={(e) => setOkrWorkMixId(e.target.value)}>
            <option value="">
              {drawer.ownerType === 'portfolio' ? '— Unassigned —' : '✨ Auto — Inherit from Parent Goal'}
            </option>
            {getWorkMixCategories(state).map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field"><label htmlFor="okrDocUrl">Measurement Methodology &amp; Documentation URL (Optional)</label><input id="okrDocUrl" type="url" value={okrDocUrl} onChange={(e) => setOkrDocUrl(e.target.value)} placeholder="https://..." /></div>
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={saveOkr}>Add Goal</button>
      </>
    );
  } else if (drawer?.type === 'edit_okr_doc') {
    kicker = 'GOAL METHODOLOGY DOCUMENTATION';
    title = 'Edit Methodology Documentation URL';
    const saveDoc = () => {
      updateState((prev) => ({
        ...prev,
        quarterlyKpis: prev.quarterlyKpis.map((r) =>
          r.id === drawer.recId
            ? { ...r, items: r.items.map((it, i) => (i === drawer.idx ? { ...it, docUrl: okrDocUrl.trim() || null } : it)) }
            : r
        ),
      }));
      closeDrawer();
      showToast('Updated Goal methodology documentation link.');
    };
    body = (
      <div className="form-field">
        <label htmlFor="editOkrDocUrl">Documentation URL</label>
        <input id="editOkrDocUrl" type="url" value={okrDocUrl} onChange={(e) => setOkrDocUrl(e.target.value)} placeholder="https://docs.pdlc-compass.org/..." />
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={saveDoc}>Save Link</button>
      </>
    );
  } else if (drawer?.type === 'org_edit') {
    kicker = `ORGANIZATION · ${LEVEL_INFO[drawer.level].label.toUpperCase()}`;
    title = drawer.unitId ? `Edit ${LEVEL_INFO[drawer.level].label}` : `Add ${LEVEL_INFO[drawer.level].label}`;
    const saveOrg = () => {
      if (!orgName.trim()) return;
      const lv: OrgLevel = drawer.level;
      updateState((prev) => {
        if (drawer.unitId) {
          const patch = <T extends { id: string; name: string }>(arr: T[]) =>
            arr.map((u) => (u.id === drawer.unitId ? { ...u, name: orgName.trim() } : u));
          return {
            ...prev,
            portfolios: lv === 'portfolio' ? patch(prev.portfolios) : prev.portfolios,
            journeyLabs: lv === 'lab' ? patch(prev.journeyLabs) : prev.journeyLabs,
            domains: lv === 'domain' ? patch(prev.domains) : prev.domains,
            squads: lv === 'squad' ? patch(prev.squads) : prev.squads,
          };
        }
        const id = `${lv}_${Date.now()}`;
        if (lv === 'portfolio') {
          return { ...prev, portfolios: [...prev.portfolios, { id, name: orgName.trim(), blueprintAssignments: {}, nonBlueprintRoles: [] }] };
        }
        if (lv === 'lab') {
          const pfId = prev.scope.portfolioId !== 'all' ? prev.scope.portfolioId : prev.portfolios[0].id;
          return { ...prev, journeyLabs: [...prev.journeyLabs, { id, portfolioId: pfId, name: orgName.trim(), blueprintAssignments: {}, nonBlueprintRoles: [] }] };
        }
        if (lv === 'domain') {
          const labId = prev.scope.labId !== 'all' ? prev.scope.labId : prev.journeyLabs[0].id;
          return { ...prev, domains: [...prev.domains, { id, labId, name: orgName.trim(), blueprintAssignments: {}, nonBlueprintRoles: [] }] };
        }
        const domId = prev.scope.domainId !== 'all' ? prev.scope.domainId : prev.domains[0].id;
        return { ...prev, squads: [...prev.squads, { id, domainId: domId, size: 7, name: orgName.trim(), blueprintAssignments: {}, nonBlueprintRoles: [] }] };
      });
      closeDrawer();
      showToast(`Saved ${orgName.trim()}.`);
    };
    body = (
      <div className="form-field">
        <label htmlFor="orgNameInput">{LEVEL_INFO[drawer.level].label} Name</label>
        <input id="orgNameInput" type="text" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>Cancel</button>
        <button type="button" className="btn btn-primary" onClick={saveOrg}>Save</button>
      </>
    );
  } else if (drawer?.type === 'work_item_edit') {
    const isEdit = !!drawer.itemId;
    const unitsForLevel = getUnitsForLevel(state, wiLevel);
    const activeUnitId = unitsForLevel.some((u) => u.id === wiUnitId) ? wiUnitId : unitsForLevel[0]?.id || '';
    const parentLevelMap: Record<OrgLevel, OrgLevel | null> = {
      portfolio: null,
      lab: 'portfolio',
      domain: 'lab',
      squad: 'domain',
    };
    const expectedParentLevel = parentLevelMap[wiLevel];
    const parentCandidates = expectedParentLevel
      ? state.workItems.filter((w) => w.level === expectedParentLevel && w.id !== drawer.itemId)
      : [];
    const teamOkrs = activeUnitId ? getTeamOkrs(state, wiLevel, activeUnitId) : [];

    kicker = isEdit ? 'EDIT WORK ITEM DELIVERABLE' : 'NEW WORK ITEM DELIVERABLE';
    title = isEdit ? `Edit Deliverable — ${wiKey || 'Work Item'}` : 'Create New Deliverable';

    const saveWorkItem = () => {
      const cleanKey = wiKey.trim().toUpperCase();
      const cleanTitle = wiTitle.trim();
      if (!cleanKey) {
        setWiError('Jira Key is required (e.g., PUR-900).');
        return;
      }
      if (!cleanTitle) {
        setWiError('Deliverable Title is required.');
        return;
      }
      if (!activeUnitId) {
        setWiError(`No ${LEVEL_INFO[wiLevel].label} team exists for this level.`);
        return;
      }
      const duplicate = state.workItems.find(
        (w) => w.key.toUpperCase() === cleanKey && w.id !== drawer.itemId
      );
      if (duplicate) {
        setWiError(`A work item with Jira Key "${cleanKey}" already exists.`);
        return;
      }

      const maxIdx = getStageIndex(wiStage);
      const isReleased = wiStage === 'released' || !!wiResDate.trim();
      const resolvedStage: StageId = isReleased ? 'released' : wiStage;
      const finalMaxIdx = getStageIndex(resolvedStage);

      updateState((prev) => {
        if (drawer.itemId) {
          return {
            ...prev,
            workItems: prev.workItems.map((w) => {
              if (w.id !== drawer.itemId) return w;
              const nextStageRag = { ...w.stageRag };
              STAGES.forEach((st, idx) => {
                if (idx > finalMaxIdx) nextStageRag[st.id] = null;
                else if (!nextStageRag[st.id]) nextStageRag[st.id] = 'green';
              });
              return {
                ...w,
                key: cleanKey,
                title: cleanTitle,
                workMix: wiWorkMix || null,
                level: wiLevel,
                unitId: activeUnitId,
                parentWorkItemId: wiParentId || null,
                currentStage: resolvedStage,
                status: resolvedStage === 'released' ? 'Completed' : 'In Flight',
                targetStart: wiTargetStart,
                targetEnd: wiTargetEnd,
                dueDate: wiDueDate,
                resolutionDate: resolvedStage === 'released' ? wiResDate || w.resolutionDate || '2026-11-19' : '',
                primaryKpiId: wiPrimaryKpiId || null,
                outcome: wiOutcome,
                lessons: wiLessons,
                stageRag: nextStageRag,
              };
            }),
          };
        }

        const unit = getUnitsForLevel(prev, wiLevel).find((u) => u.id === activeUnitId);
        const stageRag = {} as Record<StageId, RagScore | null>;
        STAGES.forEach((st, idx) => {
          stageRag[st.id] = idx <= finalMaxIdx ? (idx < 2 ? 'green' : 'amber') : null;
        });
        const checkRatings: Record<string, RagScore> = {};
        STANDARD_CHECKS.filter((c) => c.level === wiLevel).forEach((c) => {
          checkRatings[c.id] = stageRag[c.stageId] || 'amber';
        });

        const newItem: WorkItem = {
          id: `wi_manual_${Date.now()}`,
          level: wiLevel,
          unitId: activeUnitId,
          parentWorkItemId: wiParentId || null,
          key: cleanKey,
          title: cleanTitle,
          workMix: wiWorkMix || null,
          versionName: unit?.activeVersionName || 'Baseline Ways of Working',
          currentStage: resolvedStage,
          status: resolvedStage === 'released' ? 'Completed' : 'In Flight',
          outcomeRating: resolvedStage === 'released' ? 'met' : 'on_track',
          targetStart: wiTargetStart,
          targetEnd: wiTargetEnd,
          dueDate: wiDueDate,
          resolutionDate: resolvedStage === 'released' ? wiResDate || '2026-11-19' : '',
          primaryKpiId: wiPrimaryKpiId || null,
          secondaryKpiIds: [],
          durations: {
            intake: 2,
            backlog: 3,
            ideate: maxIdx >= 2 ? 4 : 0,
            ready: maxIdx >= 3 ? 3 : 0,
            in_progress: maxIdx >= 4 ? 8 : 0,
            done: maxIdx >= 5 ? 1.5 : 0,
            released: finalMaxIdx >= 6 ? 1 : 0,
          },
          checkRatings,
          stageRag,
          outcome: wiOutcome,
          lessons: wiLessons,
          recommendedApproachChange: '',
          checksHistory: [],
        };
        return {
          ...prev,
          workItems: [newItem, ...prev.workItems],
        };
      });

      closeDrawer();
      showToast(isEdit ? `Updated deliverable ${cleanKey}.` : `Created deliverable ${cleanKey}.`);
    };

    body = (
      <div className="stack">
        {wiError && (
          <div style={{ padding: '8px 10px', borderRadius: 'var(--radius)', background: 'var(--red-bg)', color: 'var(--red-text)', fontSize: 12, fontWeight: 600 }}>
            {wiError}
          </div>
        )}
        <div className="two-col">
          <div className="form-field">
            <label htmlFor="wiKeyInput">Jira Key</label>
            <input
              id="wiKeyInput"
              type="text"
              value={wiKey}
              onChange={(e) => setWiKey(e.target.value)}
              placeholder="e.g., PUR-900"
            />
          </div>
          <div className="form-field">
            <label htmlFor="wiLevelSelect">Work Item Tier / Level</label>
            <select
              id="wiLevelSelect"
              value={wiLevel}
              onChange={(e) => {
                const nextLv = e.target.value as OrgLevel;
                setWiLevel(nextLv);
                const nextUnits = getUnitsForLevel(state, nextLv);
                setWiUnitId(nextUnits[0]?.id || '');
                setWiParentId('');
                setWiPrimaryKpiId('');
              }}
            >
              <option value="portfolio">Portfolio Epic (Portfolio)</option>
              <option value="lab">Business Epic (Journey Lab)</option>
              <option value="domain">Capability (Domain)</option>
              <option value="squad">Feature (Squad)</option>
            </select>
          </div>
        </div>
        <div className="two-col">
          <div className="form-field">
            <label htmlFor="wiTitleInput">Deliverable Title</label>
            <input
              id="wiTitleInput"
              type="text"
              value={wiTitle}
              onChange={(e) => setWiTitle(e.target.value)}
              placeholder="e.g., New Biometric Refund Flow"
            />
          </div>
          <div className="form-field">
            <label htmlFor="wiWorkMixSelect">Work Mix Category</label>
            <select
              id="wiWorkMixSelect"
              value={wiWorkMix}
              onChange={(e) => setWiWorkMix(e.target.value)}
            >
              <option value="">
                {wiLevel === 'portfolio'
                  ? '— Unassigned —'
                  : '✨ Auto — Inherit from Primary Goal / Portfolio Epic'}
              </option>
              {getWorkMixCategories(state).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="two-col">
          <div className="form-field">
            <label htmlFor="wiUnitSelect">Owning {LEVEL_INFO[wiLevel].label}</label>
            <select
              id="wiUnitSelect"
              value={activeUnitId}
              onChange={(e) => {
                setWiUnitId(e.target.value);
                setWiPrimaryKpiId('');
              }}
            >
              {unitsForLevel.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-field">
            <label htmlFor="wiStageSelect">Current PDLC Stage</label>
            <select
              id="wiStageSelect"
              value={wiStage}
              onChange={(e) => setWiStage(e.target.value as StageId)}
            >
              {STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.code}
                </option>
              ))}
            </select>
          </div>
        </div>
        {expectedParentLevel && (
          <div className="form-field">
            <label htmlFor="wiParentSelect">
              Parent {LEVEL_INFO[expectedParentLevel].jiraType} (1-N Rollup Link)
            </label>
            <select
              id="wiParentSelect"
              value={wiParentId}
              onChange={(e) => setWiParentId(e.target.value)}
            >
              <option value="">— None (Standalone) —</option>
              {parentCandidates.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} · {p.title}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="two-col">
          <div className="form-field">
            <label htmlFor="wiTargetStart">Target Start</label>
            <input id="wiTargetStart" type="date" value={wiTargetStart} onChange={(e) => setWiTargetStart(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="wiTargetEnd">Target End</label>
            <input id="wiTargetEnd" type="date" value={wiTargetEnd} onChange={(e) => setWiTargetEnd(e.target.value)} />
          </div>
        </div>
        <div className="two-col">
          <div className="form-field">
            <label htmlFor="wiDueDate">Due Date</label>
            <input id="wiDueDate" type="date" value={wiDueDate} onChange={(e) => setWiDueDate(e.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="wiResDate">Resolution Date (if Released)</label>
            <input id="wiResDate" type="date" value={wiResDate} onChange={(e) => setWiResDate(e.target.value)} />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="wiPrimaryKpiSelect">Primary Goal (Owning Team Only)</label>
          <select
            id="wiPrimaryKpiSelect"
            value={wiPrimaryKpiId}
            onChange={(e) => setWiPrimaryKpiId(e.target.value)}
          >
            <option value="">— Unassigned —</option>
            {teamOkrs.map((k) => (
              <option key={k.id} value={k.id}>
                {k.code} · {k.name}
              </option>
            ))}
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="wiOutcome">Measured Outcome</label>
          <textarea id="wiOutcome" rows={2} value={wiOutcome} onChange={(e) => setWiOutcome(e.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="wiLessons">Lessons Learnt</label>
          <textarea id="wiLessons" rows={2} value={wiLessons} onChange={(e) => setWiLessons(e.target.value)} />
        </div>
      </div>
    );
    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>
          Cancel
        </button>
        <button type="button" className="btn btn-primary" onClick={saveWorkItem}>
          {isEdit ? 'Save Changes' : 'Create Deliverable'}
        </button>
      </>
    );
  } else if (drawer?.type === 'jira_csv_import') {
    kicker = 'JIRA CSV IMPORT · COLUMN MAPPING';
    title = '📥 Import Work Items from Jira CSV';

    const importableRows = csvPreviewRows.filter(
      (r) => !r.error && !(csvMode === 'append' && r.existingItemId)
    );
    const errorCount = csvPreviewRows.filter((r) => !!r.error).length;
    const createCount = importableRows.filter((r) => !r.existingItemId).length;
    const updateCount = importableRows.filter((r) => !!r.existingItemId).length;

    const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        loadCsvContent(text, file.name);
      };
      reader.readAsText(file);
    };

    const handleMappingChange = (field: WorkItemImportField, col: string) => {
      setCsvMapping((prev) => ({ ...prev, [field]: col }));
    };

    const runImport = () => {
      if (!importableRows.length) return;
      const { nextWorkItems, created, updated, skipped } = applyJiraCsvImport(
        state,
        csvPreviewRows,
        csvMode
      );
      updateState((prev) => ({
        ...prev,
        workItems: nextWorkItems,
      }));
      closeDrawer();
      showToast(
        `Imported ${created} created, ${updated} updated${skipped ? `, ${skipped} skipped` : ''} from Jira CSV.`
      );
    };

    body = (
      <div className="stack">
        <div className="sop-box">
          <h4>1. Upload Jira CSV File or Paste CSV</h4>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 10 }}>
            <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer', marginBottom: 0 }}>
              📄 Choose .csv File
              <input
                id="jiraCsvFileInput"
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileChange}
                style={{ display: 'none' }}
              />
            </label>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                const csv = exportDeliverablesCsv(state, true);
                downloadCsvFile(csv, 'pdlc-deliverables-template.csv');
                showToast('Exported current deliverables as CSV template: pdlc-deliverables-template.csv');
              }}
            >
              📤 Download Current as CSV Template
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadCsvContent(exportDeliverablesCsv(state, true), 'pdlc-deliverables-template.csv')}
            >
              📋 Load Current Data into Editor
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadCsvContent(SAMPLE_JIRA_CSV, 'sample-jira-export.csv')}
            >
              Load Sample Jira CSV
            </button>
            {csvFileName && (
              <span className="badge badge-standard">{csvFileName}</span>
            )}
            {csvText && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setCsvText('');
                  setCsvFileName('');
                  setCsvHeaders([]);
                  setCsvRows([]);
                  setCsvMapping(suggestJiraColumnMapping([]));
                }}
              >
                Clear
              </button>
            )}
          </div>
          <div className="form-field" style={{ marginBottom: 0 }}>
            <label htmlFor="jiraCsvTextarea">Raw CSV Content (Header row required)</label>
            <textarea
              id="jiraCsvTextarea"
              rows={4}
              value={csvText}
              onChange={(e) => loadCsvContent(e.target.value)}
              placeholder="Paste Jira CSV export here or click 'Load Sample Jira CSV'..."
              style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5 }}
            />
          </div>
        </div>

        {csvHeaders.length > 0 && (
          <div className="sop-box">
            <h4>2. Map CSV Columns to PDLC Compass Work Item Fields</h4>
            <div className="two-col" style={{ marginBottom: 12 }}>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label htmlFor="csvImportMode">Import Mode</label>
                <select
                  id="csvImportMode"
                  value={csvMode}
                  onChange={(e) => setCsvMode(e.target.value as 'upsert' | 'append')}
                >
                  <option value="upsert">Upsert by Jira Key (Update existing)</option>
                  <option value="append">Append New Only (Skip existing keys)</option>
                </select>
              </div>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label htmlFor="csvDefaultLevel">Fallback Hierarchy Tier</label>
                <select
                  id="csvDefaultLevel"
                  value={csvDefaultLevel}
                  onChange={(e) => setCsvDefaultLevel(e.target.value as OrgLevel)}
                >
                  <option value="portfolio">Portfolio Epic (Portfolio)</option>
                  <option value="lab">Business Epic (Journey Lab)</option>
                  <option value="domain">Capability (Domain)</option>
                  <option value="squad">Feature (Squad)</option>
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
              {WORK_ITEM_IMPORT_FIELDS.map((f) => (
                <div key={f.field} className="form-field" style={{ marginBottom: 0 }}>
                  <label htmlFor={`csvMap_${f.field}`}>
                    {f.label}
                    {f.required ? ' *' : ''}
                  </label>
                  <select
                    id={`csvMap_${f.field}`}
                    aria-label={`Map ${f.label}`}
                    value={csvMapping[f.field] || ''}
                    onChange={(e) => handleMappingChange(f.field, e.target.value)}
                  >
                    <option value="">— Do Not Map —</option>
                    {csvHeaders.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                  <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{f.hint}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {csvPreviewRows.length > 0 && (
          <div className="sop-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
              <h4 style={{ margin: 0 }}>3. Import Preview ({csvPreviewRows.length} rows)</h4>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <RagBadge rag="green" label={`${createCount} New`} />
                {updateCount > 0 && <RagBadge rag="amber" label={`${updateCount} Update`} />}
                {errorCount > 0 && <RagBadge rag="red" label={`${errorCount} Error`} />}
              </div>
            </div>
            <div className="table-wrap" style={{ maxHeight: 240, overflowY: 'auto' }}>
              <table data-testid="csv-preview-table">
                <thead>
                  <tr>
                    <th>Row</th>
                    <th>Key</th>
                    <th>Title</th>
                    <th>Tier</th>
                    <th>Owning Team</th>
                    <th>Stage</th>
                    <th>Parent</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {csvPreviewRows.map((r) => {
                    const isSkippedExisting = !r.error && csvMode === 'append' && !!r.existingItemId;
                    return (
                      <tr key={r.rowNumber}>
                        <td className="mono">{r.rowNumber}</td>
                        <td className="mono" style={{ fontWeight: 700 }}>{r.key || '—'}</td>
                        <td>{r.title || '—'}</td>
                        <td><LevelTag level={r.level} /></td>
                        <td style={{ fontSize: 11.5 }}>{r.unitName}</td>
                        <td><span className="badge badge-standard">{r.currentStage.toUpperCase()}</span></td>
                        <td className="mono">{r.parentKey || '—'}</td>
                        <td>
                          {r.error ? (
                            <RagBadge rag="red" label={r.error} />
                          ) : isSkippedExisting ? (
                            <span className="badge badge-standard">Skip</span>
                          ) : r.existingItemId ? (
                            <RagBadge rag="amber" label="Update" />
                          ) : (
                            <RagBadge rag="green" label="Create" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );

    footer = (
      <>
        <button type="button" className="btn btn-secondary" onClick={closeDrawer}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-primary"
          disabled={importableRows.length === 0}
          onClick={runImport}
        >
          Import {importableRows.length} Work Item{importableRows.length === 1 ? '' : 's'}
        </button>
      </>
    );
  } else if (drawer?.type === 'qbr_preview') {
    return (
      <div
        className="drawer-backdrop open"
        data-testid="drawer-backdrop"
        style={{ padding: 0, background: 'var(--bg)' }}
      >
        <div
          role="dialog"
          aria-label="6-Slide QBR Executive Deck"
          style={{ width: '100vw', height: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
            <strong data-testid="drawer-title" style={{ fontSize: 13.5 }}>🖥️ 6-Slide QBR Executive Presentation</strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={closeDrawer}>
              ✕ Exit Presentation
            </button>
          </div>
          <iframe
            title="QBR Presentation Preview"
            srcDoc={drawer.html}
            style={{ width: '100%', flex: 1, border: 'none' }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`drawer-backdrop${drawer ? ' open' : ''}`}
      data-testid="drawer-backdrop"
      hidden={!drawer}
      aria-hidden={!drawer}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDrawer();
      }}
    >
      {drawer &&
        (drawer.type === 'config_csv_import' ? (
          <ConfigCsvDrawerContent
            key={`${drawer.section}_${drawer.context?.quarter || ''}_${drawer.context?.selectedWowTarget?.unit?.id || ''}`}
            initialSection={drawer.section}
            context={drawer.context}
          />
        ) : (
          <div
            className="drawer"
            role="dialog"
            aria-label={title || 'Drawer'}
            style={drawer.type === 'jira_csv_import' ? { width: 'min(780px, 100vw)' } : undefined}
          >
            <div className="drawer-header">
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)' }}>{kicker}</div>
                <h3 data-testid="drawer-title" style={{ margin: '3px 0 0', fontSize: 17 }}>{title}</h3>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={closeDrawer}>
                ✕ Close
              </button>
            </div>
            <div className="drawer-body">{body}</div>
            <div className="drawer-footer">{footer}</div>
          </div>
        ))}
    </div>
  );
};
