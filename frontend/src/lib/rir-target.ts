// The effort a set is planned at: `rirTarget` on a routine slot, whole reps (1 to 5) to leave in the
// tank on every work set not planned to failure. Failure stays where it was
// (lib/failure-selection.ts), so the two never disagree. It is the plan only: what you log is `rir` on
// the row, and nothing here writes it. Absent means no target, and the slot keeps its shape.
import { isWarmupRow } from './workout-model.ts'

export const RIR_TARGET_MAX = 5

export function cleanRirTarget(raw: unknown): number {
  if (raw == null || raw === '' || typeof raw === 'boolean') return 0
  const n = Math.round(Number(raw))
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.min(RIR_TARGET_MAX, n)
}

interface RirCfg { rirTarget?: unknown; mode?: unknown; [key: string]: unknown }

export function rirTargetOf(cfg: RirCfg | null | undefined): number {
  return cleanRirTarget(cfg?.rirTarget)
}

/** What a row is aimed at: failure when the plan says so (history/build-sets.ts plannedFailureRows,
 *  never the row's own mark, which is what was logged), else the slot's RIR, else null. */
export function setTargetOf(cfg: RirCfg | null | undefined, row: unknown, failure: boolean): { kind: 'failure' } | { kind: 'rir'; n: number } | null {
  if (isWarmupRow(row)) return null
  if (cfg?.mode === 'cardio') return null
  if (failure) return { kind: 'failure' }
  const n = rirTargetOf(cfg)
  return n ? { kind: 'rir', n } : null
}
