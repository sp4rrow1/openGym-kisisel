import { isLoadedEq } from './exercises.ts'
import { storedWeight } from './ex-unit.js'
import { bestWeightForEntry, effortOf, isBw, modeOf } from './history.ts'
import { isPyramid } from './pyramid.js'
import { rirTargetOf } from './rir-target.ts'
import { isTmPolicy } from './training-max.ts'
import type { RoutineSlot, State } from '../types/model.ts'

interface Match { routine: string; slot: RoutineSlot }

export function startingWeights(S: State, ids?: string[]) {
  const rows = new Map<string, Match[]>()
  let hasTarget = false
  for (const routine of S.routines || []) {
    if (ids && !ids.includes(routine.id)) continue
    for (const slot of routine.ex || []) {
      if (rirTargetOf(slot)) hasTarget = true
      if (slot.weight != null && Number(slot.weight) !== 0) continue
      if (modeOf(slot) !== 'reps' || isBw(slot) || !isLoadedEq(slot.id) || isPyramid(slot) || isTmPolicy(slot.prog)) continue
      if (!rows.has(slot.id)) rows.set(slot.id, [])
      rows.get(slot.id)!.push({ routine: routine.name, slot })
    }
  }
  for (const workout of S.workouts || []) {
    if (!rows.size) break
    for (const entry of workout.entries || []) {
      if (entry && rows.has(entry.id) && bestWeightForEntry(entry) > 0) rows.delete(entry.id)
    }
  }
  const offerRir = hasTarget && effortOf(S) === 'none'
  return { rows, offerRir, available: offerRir || rows.size > 0 }
}

export function startingWeight(raw = ''): number | null {
  const s = raw.trim().replace(',', '.')
  if (!s) return null
  const n = Number(s)
  return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) && Number.isFinite(n) && n > 0 ? n : NaN
}

export function fillStartingWeights(S: State, values: Record<string, string>) {
  const { rows, offerRir } = startingWeights(S)
  const weights = new Map<RoutineSlot, number>()
  let count = 0
  for (const [id, matches] of rows) {
    const n = startingWeight(values[id])
    if (!n) continue
    const weight = storedWeight(S, id, n)
    if (!(weight > 0) || !Number.isFinite(weight)) continue
    for (const { slot } of matches) weights.set(slot, weight)
    count++
  }
  const routines = S.routines.map(r => {
    if (!r.ex?.some(slot => weights.has(slot))) return r
    return { ...r, ex: r.ex.map(slot => weights.has(slot) ? { ...slot, weight: weights.get(slot)! } : slot) }
  })
  return { count, routines, offerRir }
}
