import { describe, expect, it } from 'vitest'
import { buildPlanBundle, mergePlan, parsePlan } from './plan-share.js'
import { cleanWeekGoal, goalTap, routineDoneIn, weekGoals } from './week-goal.ts'

describe('week goals', () => {
  it('cleans goals', () => {
    expect([null, '', true, 0, 1.4, 3, 99].map(cleanWeekGoal)).toEqual([0, 0, 0, 0, 1, 3, 7])
  })

  it('counts goals with Monday and Sunday week starts', () => {
    const routines = [{ id: 'a', weekGoal: 2, ex: [{ id: 'x' }] }]
    const workouts = [
      { d: '2026-06-07', routineId: 'a', entries: [{ id: 'x' }] },
      { d: '2026-06-08', routineIds: ['a'], entries: [{ id: 'x', rid: 'a' }] },
    ]
    expect(weekGoals({ routines, workouts, weekStart: 1 }, '2026-06-08')[0].done).toBe(1)
    expect(weekGoals({ routines, workouts, weekStart: 0 }, '2026-06-08')[0].done).toBe(2)
  })

  it('counts combined sessions only for performed routines', () => {
    const a = { id: 'a', ex: [{ id: 'x' }] }, b = { id: 'b', ex: [{ id: 'y' }] }
    const both = { routineIds: ['a', 'b'], entries: [{ id: 'x', rid: 'a' }] }
    expect(routineDoneIn(both, a)).toBe(true)
    expect(routineDoneIn(both, b)).toBe(false)
    // a swapped exercise keeps its routine; one added by hand names none
    expect(routineDoneIn({ routineIds: ['a'], entries: [{ id: 'z', rid: 'a' }] }, a)).toBe(true)
    expect(routineDoneIn({ routineIds: ['a'], entries: [{ id: 'z' }] }, a)).toBe(false)
    expect(routineDoneIn({ routineId: 'a', entries: [{ id: 'x' }] }, a)).toBe(true)
    expect(routineDoneIn({ routineId: 'a', entries: [{ id: 'x' }] }, b)).toBe(false)
  })

  it('handles goal tap branches', () => {
    expect(goalTap({}, 'a', [], false)).toEqual({ do: 'start', ids: ['a'] })
    expect(goalTap({}, 'a', ['b'], true)).toEqual({ do: 'start', ids: ['b', 'a'] })
    expect(goalTap({ active: { routineIds: ['a'] } }, 'a', [], false)).toEqual({ do: 'open' })
    expect(goalTap({ active: { editingWorkoutId: 'w' } }, 'a', [], false)).toEqual({ do: 'open' })
    expect(goalTap({}, 'a', ['b', 'a'], true)).toEqual({ do: 'start', ids: ['b', 'a'] })
    expect(goalTap({ active: { backfill: {} } }, 'a', [], false)).toEqual({ do: 'open' })
    expect(goalTap({ active: { routineId: 'b' } }, 'a', [], false)).toEqual({ do: 'append' })
  })
})

describe('sharing a plan', () => {
  it('keeps the weekly goal and the RIR target through export, parse and merge', () => {
    const S = { unit: 'kg', week: {}, routines: [{ id: 'a', name: 'Core', weekGoal: 2, ex: [
      { id: '0175', sets: 3, reps: 10, rirTarget: 1, lastToFailure: true }, { id: '0605', sets: 3, reps: 10 }] }] }
    const parsed = parsePlan(JSON.stringify(buildPlanBundle(S, 'x')), 'kg')
    const into = { unit: 'kg', week: {}, routines: [], customEx: [] }
    mergePlan(into, parsed)
    expect(into.routines[0]).toMatchObject({ weekGoal: 2, ex: [{ rirTarget: 1, lastToFailure: true }, { id: '0605' }] })
    expect(into.routines[0].ex[1]).not.toHaveProperty('rirTarget')
  })

  it('drops junk from a hand-edited file', () => {
    const bundle = { opengym_plan: 1, unit: 'kg', routines: [{ id: 'a', name: 'Core', weekGoal: 'often', ex: [{ id: '0175', sets: 3, reps: 10, rirTarget: 'x' }] }] }
    const into = { unit: 'kg', week: {}, routines: [], customEx: [] }
    mergePlan(into, parsePlan(bundle, 'kg'))
    expect(into.routines[0]).not.toHaveProperty('weekGoal')
    expect(into.routines[0].ex[0]).not.toHaveProperty('rirTarget')
  })
})
