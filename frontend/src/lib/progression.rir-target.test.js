import { expect, it } from 'vitest'
import { nextPrescription } from './progression.ts'
import { progressionGuidance } from './progression-copy.js'

const cfg = { id: '0381', sets: 2, reps: 12, repsMin: 8, prog: 'double', inc: 2, rirTarget: 2 }
const row = (r, rir, w = 20) => ({ r, rir, w, done: true })
const log = (sets, target = cfg) => ({ id: target?.id ?? cfg.id, target, sets })
const next = (entries, slot = cfg, extra = {}, routine) =>
  nextPrescription({ workouts: entries.map(e => ({ entries: [e] })), ...extra }, slot, routine)
const easy = log([row(8, 4), row(9, 5)])
const hard = log([row(12, 2), { ...row(12), failure: true }])

it('uses planned rows and half coverage before checking stalls', () => {
  const e = log([{ ...row(1, 0), warmup: true }, { ...row(8), rpe: 6 }, row(9), row(1, 0)])
  const p = next([easy, easy, e])
  expect(p).toMatchObject({ weight: 22, kind: 'up', reps: 8 })
  expect(progressionGuidance(p).why).toEqual(p.why)
  const miss = log([row(8), row(9)])
  expect(next([miss, miss, miss]).kind).toBe('deload')
})

it('excludes planned failure even when unmarked, but counts a live failure as zero', () => {
  const e = log([row(8, 4), row(12, 0)], { ...cfg, lastToFailure: true })
  expect(next([e]).kind).toBe('up')
  // Failure below the top of the range: the weight was heavy enough, whatever the first set was rated.
  expect(next([log([row(8, 4), row(11, 0)], { ...cfg, lastToFailure: true })])).toMatchObject({ kind: 'hold', weight: 20, reps: 9 })
  expect(next([log(e.sets, { ...cfg, failureSets: 'all' })]).kind).toBe('hold')
  expect(next([hard])).toMatchObject({ kind: 'hold', reps: 12, weight: 20 })
})

it('holds a hard top once at that load, and has no opinion once the target changed', () => {
  expect(next([hard]).why[1]).toBe(2)
  expect(next([hard], { ...cfg, rirTarget: 1 }).kind).toBe('up')
  expect(next([easy], { ...cfg, rirTarget: 4 }).kind).toBe('hold')
  expect(next([hard, hard])).toMatchObject({ kind: 'up', weight: 22, reps: 8 })
  expect(next([log([row(12, 0, 18), row(12, 0, 18)]), hard])).toEqual(next([hard]))
  expect(next([log([row(11, 0), row(11, 0)]), hard])).toEqual(next([hard]))
  expect(next([log([row(12, 1.5), row(12, 1)])]).kind).toBe('up')
  const miss = log([row(8), row(8)])
  expect(next([hard, miss, miss]).kind).toBe('hold')
})

it('requires every set, the bottom, sufficient ratings and the minimum margin', () => {
  for (const e of [
    log([row(8, 5)]), log([row(8, 5), { ...row(8, 5), done: false }]),
    log([row(7, 5), row(8, 5)]), log([row(8, 5), row(8, 3)]),
    log([row(8, 5), row(8), row(8)], { ...cfg, sets: 3 }),
  ]) expect(next([e]).kind).toBe('hold')
})

it('does not raise when a back-off set was taken too light', () => {
  const slot = { ...cfg, backoff: true, backoffPct: 80 }
  const session = w => ({ ...log([row(8, 5, 100), row(8, 5, w)], slot) })
  expect(next([session(80)], slot).kind).toBe('up')
  expect(next([session(40)], slot).kind).toBe('hold')
})

it('respects the rack and assistance direction', () => {
  const rack = weights => ({ dumbbells: { kg: { weights } } })
  expect(next([easy], cfg, rack([20, 25])).weight).toBe(25)
  expect(next([easy, easy, easy], cfg, rack([15, 20]))).toMatchObject({ weight: 20, reps: 9, kind: 'hold' })
  const assisted = { ...cfg, id: '0009' }
  expect(next([log(easy.sets, assisted)], assisted)).toMatchObject({ weight: 18, kind: 'up' })
})

it('preserves the original prescription without both targets or outside double', () => {
  const plain = log([row(8), row(9)])
  for (const slot of [{ ...cfg, rirTarget: undefined }, { ...cfg, prog: 'linear' }, { ...cfg, prog: 'steady' }]) {
    expect(next([easy], slot)).toEqual(next([plain], slot))
  }
  expect(next([log(easy.sets, null)])).toEqual(next([plain]))
  expect(next([log(easy.sets, { ...cfg, rirTarget: undefined })])).toEqual(next([plain]))
  expect(next([easy], cfg, {}, { id: 'new' }).kind).toBe('hold')
  expect(next([{ ...easy, planned: { reps: 15 } }]).kind).toBe('hold')
  for (const bodyweight of [true, false]) {
    const zero = e => log(e.sets.map(s => ({ ...s, w: 0 })))
    expect(next([zero(easy)], { ...cfg, bodyweight })).toEqual(next([zero(plain)], { ...cfg, bodyweight }))
  }
})
