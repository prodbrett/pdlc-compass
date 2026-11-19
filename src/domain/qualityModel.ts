import type {
  ImprovementAction,
  OrgLevel,
  RaciValue,
  RagDistribution,
  RagScore,
  StageId,
} from '@/types/pdlc';
import { STAGES, STANDARD_CHECKS } from '@/data/framework';

export function computeRagDistFromCounts(green: number, amber: number, red: number): RagDistribution {
  const total = green + amber + red;
  if (!total) {
    return { green: 0, amber: 0, red: 0, total: 0, greenPct: 0, amberPct: 0, redPct: 0 };
  }
  const exact = [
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
    green,
    amber,
    red,
    total,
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
  let g = 0;
  let a = 0;
  let r = 0;
  checks.forEach((c) => {
    const v = ratings?.[c.id];
    if (v === 'green') g += 1;
    else if (v === 'amber') a += 1;
    else if (v === 'red') r += 1;
  });
  return computeRagDistFromCounts(g, a, r);
}

export function computeStageRagMap(
  level: OrgLevel,
  ratings: Record<string, RagScore | null | undefined>
): Record<StageId, RagDistribution> {
  const out = {} as Record<StageId, RagDistribution>;
  STAGES.forEach((st) => {
    const checks = STANDARD_CHECKS.filter((c) => c.level === level && c.stageId === st.id);
    let g = 0;
    let a = 0;
    let r = 0;
    checks.forEach((c) => {
      const v = ratings?.[c.id];
      if (v === 'green') g += 1;
      else if (v === 'amber') a += 1;
      else if (v === 'red') r += 1;
    });
    out[st.id] = computeRagDistFromCounts(g, a, r);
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
  let g = 0;
  let a = 0;
  let r = 0;
  checks.forEach((c) => {
    const v = ratings?.[c.id];
    if (v === 'green') g += 1;
    else if (v === 'amber') a += 1;
    else if (v === 'red') r += 1;
  });
  return computeRagDistFromCounts(g, a, r);
}

export function dominantRagFromDist(dist: RagDistribution): RagScore {
  if (dist.red > 0) return 'red';
  if (dist.amber > 0) return 'amber';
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
  if (!m) return { q: 4, year: 2026 };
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
