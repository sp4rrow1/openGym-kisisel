import { expect, it } from 'vitest'
import { fillStartingWeights, startingWeight, startingWeights } from './starting-weights.ts'

const id = '0381'
const slot = { id, reps: 12, repsMin: 8, sets: 3 }
const S = {
  routines: [
    { id: 'a', name: 'A', ex: [slot, { id: '0009' }, { ...slot, weight: 15 }] },
    { id: 'b', name: 'B', ex: [{ ...slot, reps: 10, weight: 0, note: 'slow' }] }
  ],
  unit: 'kg', exUnit: { [id]: { unit: 'lb' } }, workouts: []
}

it('groups slots in order and stores only the missing loads in profile units', () => {
  const { rows } = startingWeights(S)
  expect([...rows.keys()]).toEqual([id, '0009'])
  expect(rows.get(id).map(x => x.routine)).toEqual(['A', 'B'])
  const { routines, count } = fillStartingWeights(S, { [id]: '45', '0009': '-1' })
  expect(count).toBe(1)
  expect(routines[0].ex).toEqual([{ ...slot, weight: 20.4117 }, { id: '0009' }, { ...slot, weight: 15 }])
  expect(routines[1].ex[0]).toEqual({ ...S.routines[1].ex[0], weight: 20.4117 })
  expect(S.routines[1].ex[0].weight).toBe(0)
  expect(fillStartingWeights({ ...S, routines }, { [id]: '50' }).count).toBe(0)
})

it('ignores ineligible slots and offers RIR even without a weight to fill', () => {
  const ex = [{ ...slot, weight: 1, rirTarget: 2 }, { id: '0857' }, { ...slot, bodyweight: true },
    { ...slot, mode: 'time' }, { ...slot, mode: 'cardio' }, { ...slot, mode: 'distance' },
    { ...slot, pyramid: [10, 8] }, { ...slot, prog: 'wendler' }, { ...slot, prog: 'accumulation' }]
  const state = { routines: [{ id: 'c', ex }], effort: 'none' }
  expect(startingWeights(state).rows.size).toBe(0)
  expect(startingWeights(state).offerRir).toBe(true)
  expect(startingWeights({ ...state, effort: 'rpe' }).available).toBe(false)
  expect(startingWeights({ ...S, routines: [...S.routines, ...state.routines], effort: 'rir' }, ['c']).available).toBe(false)
})

it('checks all logged entries and ignores zero loads and unfinished sets', () => {
  const logged = (w, done) => ({ id, sets: [{ w, done, r: 8 }] })
  const workouts = [{ entries: [logged(0, true), logged(10, false)] }]
  expect(startingWeights({ ...S, workouts }).rows.has(id)).toBe(true)
  workouts[0].entries.push(logged(1, true))
  expect(startingWeights({ ...S, workouts }).rows.has(id)).toBe(false)
})

it('accepts either decimal separator and skips empty or invalid input', () => {
  expect(startingWeight(' 2,5 ')).toBe(2.5)
  expect(startingWeight('2.5')).toBe(2.5)
  expect(startingWeight('')).toBe(null)
  for (const v of ['0', '-1', '2,3.4', '5kg', 'Infinity']) expect(startingWeight(v)).toBeNaN()
})
