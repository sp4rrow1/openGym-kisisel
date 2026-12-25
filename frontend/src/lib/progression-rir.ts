import { rirOf } from './effort.ts'
import { plannedFailureRows } from './history/build-sets.ts'
import { rirTargetOf } from './rir-target.ts'
import type { SetRow } from '../types/model.ts'
import type { ExerciseCfg, SessionRead } from '../types/training.ts'

// How a session's ratings sit against the RIR it was planned at (lib/rir-target.ts), for double
// progression. Sets planned to failure are left out of the comparison. Their fewest reps travel along
// as `fail`: a set that really ended at failure says more about the weight than a guessed reserve.
export function judgeRir(rows: SetRow[], cfg: ExerciseCfg, complete: boolean): Pick<SessionRead, 'rirVerdict'> {
  const target = rirTargetOf(cfg)
  if (!target) return {}
  const failure = plannedFailureRows(rows, cfg)
  const eligible = rows.filter((row, i) => row.done && !failure.has(i))
  const rated = eligible.map(rirOf).filter(n => n != null)
  if (!rated.length || rated.length * 2 < eligible.length) return {}
  const diffs = rated.map(n => n - target)
  if (complete && Math.min(...diffs) >= 2) {
    const toFailure = rows.filter((_, i) => failure.has(i)).map(row => row.r || 0)
    return { rirVerdict: { kind: 'easy', target, ...(toFailure.length ? { fail: Math.min(...toFailure) } : {}) } }
  }
  if (diffs.reduce((sum, d) => sum + d, 0) <= -diffs.length) return { rirVerdict: { kind: 'hard', target } }
  return {}
}
