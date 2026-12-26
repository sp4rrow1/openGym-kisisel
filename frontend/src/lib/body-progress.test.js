import { describe, expect, it } from 'vitest'
import { bodyProgress, growthLevel, trainLevelOf } from './body-progress.js'

const today = '2026-06-30'
const comparisonOf = (result, id) => result.regions.find(region => region.id === id).comparison

describe('body progress', () => {
  it('uses the earliest and latest readings within the period without changing the input', () => {
    const measurements = Object.freeze([
      { d: '2026-06-30', chest: 105, waist: 79 },
      { d: '2026-04-01', chest: 100, waist: 80 },
      { d: '2026-05-01', chest: 103 },
      { d: '2026-03-31', chest: 95 },
      { d: '2026-07-01', chest: 110 },
    ])
    const S = { measurements, measureUnit: 'in' }
    const result = bodyProgress(S, 90, today)
    expect(comparisonOf(result, 'chest')).toMatchObject({ first: 100, last: 105, change: 5, percent: 5, days: 90 })
    expect(comparisonOf(bodyProgress(S, 0, today), 'chest').first).toBe(95)
    expect(comparisonOf(result, 'waist')).toMatchObject({ change: -1, percent: -1.25, estimate: undefined })
    expect(result.levels).toEqual({ chest: 4 })
    expect(measurements[0].d).toBe(today)
  })

  it('requires two dates on the same side and averages only sides with a comparison', () => {
    const measurements = [
      { d: '2026-05-01', upperArmLeft: 30, forearmLeft: 26, thighLeft: 50 },
      { d: '2026-05-01', upperArmLeft: 31 },
      { d: '2026-05-22', upperArmRight: 33, thighRight: 56 },
      { d: '2026-06-12', upperArmLeft: 32, forearmRight: 28, thighLeft: 52, thighRight: 57 },
    ]
    const result = bodyProgress({ measurements }, 90, today)
    expect(comparisonOf(result, 'upperArm')).toMatchObject({ first: 31, last: 32, days: 42, estimate: [0.25, 0.5] })
    expect(comparisonOf(result, 'thigh')).toMatchObject({ first: 53, last: 54.5, change: 1.5, days: 31.5 })
    expect(comparisonOf(result, 'forearm')).toBeNull()
    expect(comparisonOf(bodyProgress({ measurements: measurements.slice(0, 2) }, 90, today), 'upperArm')).toBeNull()
  })

  it('keeps losses grey and colours the requested muscle groups at the threshold', () => {
    const result = bodyProgress({ measurements: [
      { d: '2026-04-01', shoulders: 100, calfRight: 40, chest: 100, waist: 80 },
      { d: today, shoulders: 100.5, calfRight: 39, chest: 100.4, waist: 85 },
    ] }, 90, today)
    expect(result.levels).toEqual({ 'front-delts': 1, 'side-delts': 1, 'rear-delts': 1, calves: 0, chest: 0 })
    expect(comparisonOf(result, 'calf').percent).toBe(-2.5)
    expect([-3, 0.49, 0.5, 1.49, 1.5, 2.99, 3, 4.99, 5].map(growthLevel)).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4])
  })

  it('scales estimates to the elapsed days, caps them at 84, and defaults to mid', () => {
    const measurements = [{ d: '2026-04-01', shoulders: 100 }, { d: today, shoulders: 102 }]
    const estimate = (trainLevel, entries = measurements) =>
      comparisonOf(bodyProgress({ measurements: entries, trainLevel }, 0, today), 'shoulders').estimate
    expect(estimate('new')).toEqual([2, 4])
    expect(estimate('adv')).toEqual([0, 1])
    expect(estimate('unexpected')).toEqual([1, 2])
    expect(trainLevelOf(undefined)).toBe('mid')
    expect(estimate('new', [{ d: '2026-05-19', shoulders: 100 }, measurements[1]])).toEqual([1, 2])
  })
})
