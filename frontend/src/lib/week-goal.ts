// A routine with no fixed day but a number of times a week (`weekGoal`, 1 to 7): abs and calves,
// twice, whenever they fit. Home counts it (components/WeekGoals.jsx) from the workouts themselves,
// so nothing is stored but the goal, and deleting a workout takes its count back.
import { weekKey, weekStartOf } from './format.ts'

export const WEEK_GOAL_MAX = 7

export function cleanWeekGoal(raw: unknown): number {
  if (raw == null || raw === '' || typeof raw === 'boolean') return 0
  const n = Math.round(Number(raw))
  if (!Number.isFinite(n) || n <= 0) return 0
  return Math.min(WEEK_GOAL_MAX, n)
}

/** Whether `w` trained the routine. A finished workout lists every routine it was started with, also
 *  one no set was logged for, so it is read from its entries: by their own `rid`, or by the exercise
 *  when an entry names no routine. */
export function routineDoneIn(w: any, routine: any): boolean {
  if (!w || !routine) return false
  const ids = Array.isArray(w.routineIds) ? w.routineIds : [w.routineId]
  if (!ids.includes(routine.id)) return false
  const planned = new Set((Array.isArray(routine.ex) ? routine.ex : []).map((e: any) => e?.id))
  return (Array.isArray(w.entries) ? w.entries : []).some((e: any) => (e?.rid != null ? e.rid === routine.id : planned.has(e?.id)))
}

export function weekGoals(S: any, today: string): Array<{ routine: any; done: number; goal: number }> {
  const ws = weekStartOf(S ?? {})
  const currentWeek = weekKey(today, ws)
  const routines = Array.isArray(S?.routines) ? S.routines : []
  const workouts = Array.isArray(S?.workouts) ? S.workouts : []
  const out = []
  for (const routine of routines) {
    const goal = cleanWeekGoal(routine?.weekGoal)
    if (!goal || !Array.isArray(routine?.ex) || !routine.ex.length) continue
    const done = workouts.filter((w: any) => w && weekKey(w.d, ws) === currentWeek && routineDoneIn(w, routine)).length
    out.push({ routine, done, goal })
  }
  return out
}

/** What a tap on the routine's row does now: open the running workout, add to it, or start one. */
export function goalTap(S: any, id: string, todayIds: string[], todayOpen: boolean): { do: 'open' } | { do: 'append' } | { do: 'start'; ids: string[] } {
  const active = S?.active
  if (active && (active.editingWorkoutId || active.backfill)) return { do: 'open' }
  const activeIds = Array.isArray(active?.routineIds) ? active.routineIds : active?.routineId != null ? [active.routineId] : []
  if (active && activeIds.includes(id)) return { do: 'open' }
  if (active) return { do: 'append' }
  if (todayOpen && todayIds.length) return { do: 'start', ids: [...new Set([...todayIds, id])] }
  return { do: 'start', ids: [id] }
}
