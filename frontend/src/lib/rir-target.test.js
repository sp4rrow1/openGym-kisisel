import { describe, expect, it } from 'vitest'
import { cleanRirTarget, rirTargetOf, setTargetOf } from './rir-target.ts'

describe('cleanRirTarget', () => {
  it('cleans and caps targets', () => {
    expect([null, '', true, 'x', -1, 0, 1.4, 2.6, 99, '3'].map(cleanRirTarget)).toEqual([0, 0, 0, 0, 0, 0, 1, 3, 5, 3])
    expect(rirTargetOf({ rirTarget: 4 })).toBe(4)
  })
})

describe('setTargetOf', () => {
  it('keeps failure separate from the target', () => {
    expect(setTargetOf({}, { phase: 'work' }, true)).toEqual({ kind: 'failure' })
    expect(setTargetOf({ rirTarget: 3 }, { phase: 'work' }, true)).toEqual({ kind: 'failure' })
    expect(setTargetOf({ rirTarget: 3 }, { phase: 'work' }, false)).toEqual({ kind: 'rir', n: 3 })
    expect(setTargetOf({}, { phase: 'work' }, false)).toBeNull()
    expect(setTargetOf({ rirTarget: 3 }, { phase: 'warmup' }, false)).toBeNull()
    expect(setTargetOf({ rirTarget: 3 }, { warmup: true }, false)).toBeNull()
    expect(setTargetOf({ rirTarget: 3, mode: 'cardio' }, { phase: 'work' }, true)).toBeNull()
  })
})
