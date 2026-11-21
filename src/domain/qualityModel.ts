import type {
  AppState,
  BaseOrgUnit,
  GoalRagScore,
  ImprovementAction,
  OrgLevel,
  RaciValue,
  RagDistribution,
  RagScore,
  StageDefinition,
  StageId,
  StageProcedure,
} from '@/types/pdlc';
import { SOPS, STAGES, STANDARD_CHECKS } from '@/data/framework';

export function computeRagDistFromCounts(green: number, amber: number, red: number, blue = 0): RagDistribution {
  const total = blue + green + amber + red;
  if (!total) {
    return { blue: 0, green: 0, amber: 0, red: 0, total: 0, bluePct: 0, greenPct: 0, amberPct: 0, redPct: 0 };
  }
  const exact = [
    { key: 'blue' as const, val: (blue / total) * 100 },
    { key: 'green' as const, val: (green / total) * 100 },
    { key: 'amber' as const, val: (amber / total) * 100 },
    { key: 'red' as const, val: (red / total) * 100 },
  ];
  const floored = exact.map((e) => ({
    key: e.key,
    floor: Math.floor(e.val),
    rem: e.val - Math.floor(e.val),
  }));
  let remSum = 100 - floored.reduce((acc, x) => acc + x.floor, 0);
  floored
    .slice()
    .sort((a, b) => b.rem - a.rem)
    .forEach((item) => {
      if (remSum > 0) {
        item.floor += 1;
        remSum -= 1;
      }
    });
  const map = Object.fromEntries(floored.map((x) => [x.key, x.floor])) as Record<RagScore, number>;
  return {
    blue,
    green,
    amber,
    red,
    total,
    bluePct: map.blue,
    greenPct: map.green,
    amberPct: map.amber,
    redPct: map.red,
  };
}

export function computeStandardRagDist(
  level: OrgLevel,
  ratings: Record<string, RagScore | null | undefined>
): RagDistribution {
  const checks = STANDARD_CHECKS.filter((c) => c.level === level);
  let b = 0;
  let g = 0;
  let a = 0;
  let r = 0;
  checks.forEach((c) => {
    const v = ratings?.[c.id];
    if (v === 'blue') b += 1;
    else if (v === 'green') g += 1;
    else if (v === 'amber') a += 1;
    else if (v === 'red') r += 1;
  });
  return computeRagDistFromCounts(g, a, r, b);
}

export function computeStageRagMap(
  level: OrgLevel,
  ratings: Record<string, RagScore | null | undefined>
): Record<StageId, RagDistribution> {
  const out = {} as Record<StageId, RagDistribution>;
  STAGES.forEach((st) => {
    const checks = STANDARD_CHECKS.filter((c) => c.level === level && c.stageId === st.id);
    let b = 0;
    let g = 0;
    let a = 0;
    let r = 0;
    checks.forEach((c) => {
      const v = ratings?.[c.id];
      if (v === 'blue') b += 1;
      else if (v === 'green') g += 1;
      else if (v === 'amber') a += 1;
      else if (v === 'red') r += 1;
    });
    out[st.id] = computeRagDistFromCounts(g, a, r, b);
  });
  return out;
}

export function getStageIndex(stageId?: StageId | string): number {
  const idx = STAGES.findIndex((s) => s.id === stageId);
  return idx >= 0 ? idx : STAGES.length - 1;
}

export function computeReachedRagDist(
  level: OrgLevel,
  ratings: Record<string, RagScore | null | undefined>,
  currentStage: StageId
): RagDistribution {
  const maxIdx = getStageIndex(currentStage);
  const checks = STANDARD_CHECKS.filter((c) => c.level === level && getStageIndex(c.stageId) <= maxIdx);
  let b = 0;
  let g = 0;
  let a = 0;
  let r = 0;
  checks.forEach((c) => {
    const v = ratings?.[c.id];
    if (v === 'blue') b += 1;
    else if (v === 'green') g += 1;
    else if (v === 'amber') a += 1;
    else if (v === 'red') r += 1;
  });
  return computeRagDistFromCounts(g, a, r, b);
}

export function dominantRagFromDist(dist: RagDistribution): RagScore {
  if (dist.red > 0) return 'red';
  if (dist.amber > 0) return 'amber';
  if (dist.blue > 0 && dist.green === 0) return 'blue';
  return 'green';
}

export function evaluateKpiStatus(
  val: number,
  target: { direction: 'lower' | 'higher'; goal: number; minExpected: number }
): { rag: RagScore; label: string } {
  if (target.direction === 'lower') {
    if (val <= target.goal) return { rag: 'green', label: 'Goal Met' };
    if (val <= target.minExpected) return { rag: 'amber', label: 'Min Met' };
    return { rag: 'red', label: 'Below Min' };
  }
  if (val >= target.goal) return { rag: 'green', label: 'Goal Met' };
  if (val >= target.minExpected) return { rag: 'amber', label: 'Min Met' };
  return { rag: 'red', label: 'Below Min' };
}

/**
 * 4-Tier Goal Attainment RAG Evaluator:
 * - Blue: Met or exceeded Goal target
 * - Green: Above Minimum Expected (not yet met Goal)
 * - Amber: Below Minimum Expected, with active In-Flight work toward this Goal
 * - Red: Below Minimum Expected, with no active In-Flight work
 */
export function evaluateGoalStatus(
  val: number,
  target: { direction: 'lower' | 'higher'; goal: number; minExpected: number },
  hasActiveWork: boolean
): { rag: GoalRagScore; label: string } {
  const metGoal = target.direction === 'lower' ? val <= target.goal : val >= target.goal;
  if (metGoal) return { rag: 'blue', label: 'Goal Met / Exceeded' };
  const aboveMin = target.direction === 'lower' ? val <= target.minExpected : val >= target.minExpected;
  if (aboveMin) return { rag: 'green', label: 'Above Minimum' };
  if (hasActiveWork) return { rag: 'amber', label: 'Below Min · In Progress' };
  return { rag: 'red', label: 'Below Min · No Active Work' };
}

export function formatKpiVal(val: number | null | undefined, unit: string): string {
  if (val === null || val === undefined || Number.isNaN(val)) return '—';
  if (unit === 'days') return `${val}d`;
  if (unit === '%') return `${val}%`;
  return unit ? `${val} ${unit}` : `${val}`;
}

export function validateNamedVersion(name: string): { valid: boolean; error?: string } {
  const trimmed = (name || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Please provide a descriptive name for this Ways of Working version.' };
  }
  if (/^v?\d+(\.\d+)*$/i.test(trimmed)) {
    return {
      valid: false,
      error: 'Please use a descriptive name (e.g., "Discovery Trio Refresh") rather than a numeric-only version like v1.0.',
    };
  }
  return { valid: true };
}

export function enforceSingleAccountable(
  raci: Record<string, RaciValue>,
  targetRoleId: string,
  nextVal: RaciValue
): Record<string, RaciValue> {
  const copy = { ...raci };
  if (nextVal === 'A') {
    Object.keys(copy).forEach((rid) => {
      if (rid !== targetRoleId && copy[rid] === 'A') {
        copy[rid] = 'R';
      }
    });
  }
  copy[targetRoleId] = nextVal;
  return copy;
}

export function isImprovementActionOverdue(a: ImprovementAction, todayIso = '2026-11-19'): boolean {
  return a.status !== 'done' && !!a.targetDate && a.targetDate < todayIso;
}

export function parseQuarterLabel(qStr: string): { q: number; year: number } {
  const m = String(qStr || '').match(/^Q([1-4])\s+(\d{4})$/);
  if (!m) {
    const now = new Date();
    return { q: Math.floor(now.getMonth() / 3) + 1, year: now.getFullYear() };
  }
  return { q: parseInt(m[1], 10), year: parseInt(m[2], 10) };
}

export function shiftQuarter(qStr: string, delta: number): string {
  const { q, year } = parseQuarterLabel(qStr);
  const total = q - 1 + delta;
  const yrOffset = Math.floor(total / 4);
  const newQ = (((total % 4) + 4) % 4) + 1;
  return `Q${newQ} ${year + yrOffset}`;
}

export function getQuarterForIsoDate(isoDate?: string | null): string | null {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.split('-');
  if (parts.length < 2) return null;
  const yr = parseInt(parts[0], 10);
  const mo = parseInt(parts[1], 10);
  if (!yr || !mo) return null;
  return `Q${Math.floor((mo - 1) / 3) + 1} ${yr}`;
}

export const ACTION_WIP_LIMIT = 3;

export interface StageProcessWeight {
  stageId: StageId;
  aCount: number;
  rCount: number;
  cCount: number;
  iCount: number;
  activeCount: number;
  sopStepCount: number;
  hasConsultationBloat: boolean;
  isHeavyProcess: boolean;
  warnings: string[];
  levelRag: RagScore;
}

export interface UnitProcessWeightSummary {
  stages: Array<StageProcessWeight & { stage: StageDefinition }>;
  bloatedStages: Array<StageProcessWeight & { stage: StageDefinition }>;
  heavyStages: Array<StageProcessWeight & { stage: StageDefinition }>;
  flaggedStages: Array<StageProcessWeight & { stage: StageDefinition }>;
  avgActiveRoles: number;
}

export function analyzeStageProcessWeight(
  stageId: StageId,
  proc: StageProcedure
): StageProcessWeight {
  const sop = SOPS[proc.sopId] || SOPS.sop_intake_pm;
  const values = Object.values(proc.raci || {});
  const aCount = values.filter((v) => v === 'A').length;
  const rCount = values.filter((v) => v === 'R').length;
  const cCount = values.filter((v) => v === 'C').length;
  const iCount = values.filter((v) => v === 'I').length;
  const activeCount = aCount + rCount + cCount;
  const sopStepCount = (sop?.steps?.length || 0) + (sop?.checklist?.length || 0);
  const hasConsultationBloat = cCount >= 3 || rCount + cCount >= 5;
  const isHeavyProcess = sopStepCount >= 7 || activeCount >= 5;
  const warnings: string[] = [];
  if (cCount >= 3) warnings.push(`Consultation bloat (${cCount} C roles)`);
  if (rCount + cCount >= 5) warnings.push(`High handoff load (${rCount} R + ${cCount} C)`);
  if (sopStepCount >= 7) warnings.push(`Heavy SOP (${sopStepCount} steps/checks)`);
  const levelRag: RagScore = warnings.length >= 2 ? 'red' : warnings.length === 1 ? 'amber' : 'green';
  return {
    stageId,
    aCount,
    rCount,
    cCount,
    iCount,
    activeCount,
    sopStepCount,
    hasConsultationBloat,
    isHeavyProcess,
    warnings,
    levelRag,
  };
}

export function computeUnitProcessWeightSummary(
  state: AppState,
  level: OrgLevel,
  unit: BaseOrgUnit,
  resolveProcedure: (state: AppState, level: OrgLevel, unit: BaseOrgUnit, stageId: StageId) => StageProcedure
): UnitProcessWeightSummary {
  const stages = STAGES.map((st) => ({
    stage: st,
    ...analyzeStageProcessWeight(st.id, resolveProcedure(state, level, unit, st.id)),
  }));
  const bloatedStages = stages.filter((s) => s.hasConsultationBloat);
  const heavyStages = stages.filter((s) => s.isHeavyProcess);
  const flaggedStages = stages.filter((s) => s.warnings.length > 0);
  const avgActiveRoles = +(
    stages.reduce((acc, s) => acc + s.activeCount, 0) / Math.max(1, stages.length)
  ).toFixed(1);
  return { stages, bloatedStages, heavyStages, flaggedStages, avgActiveRoles };
}
