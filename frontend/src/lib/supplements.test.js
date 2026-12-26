import { describe, expect, it } from 'vitest'
import { LOG_DAYS_MAX, SUPPLEMENTS_MAX, dueOn, removeSupplement, saveSupplement, setTaken, supplementsOf, takenOn } from './supplements.js'
import { mergeStates, stampEdits } from './sync-merge.ts'

describe('supplements', () => {
  it('cleans the list', () => {
    expect(supplementsOf()).toEqual([])
    expect(supplementsOf({ supplements: [null, { id: 'a', name: ' Creatine ', dose: ' 5 g ' }, { id: 'a', name: 'twice' }, { id: 'b', name: ' ' }, { id: '', name: 'x' }, { id: 'c', name: 'D', dose: 5 }] }))
      .toEqual([{ id: 'a', name: 'Creatine', dose: '5 g' }, { id: 'c', name: 'D' }])
  })

  it('cleans the days: none or all is every day', () => {
    const days = v => supplementsOf({ supplements: [{ id: 'a', name: 'x', days: v }] })[0].days
    expect(days([3, 1, 1, 9, '2', null])).toEqual([1, 3])
    for (const v of [undefined, 'x', [], [0, 1, 2, 3, 4, 5, 6]]) expect(days(v)).toBeUndefined()
    expect(dueOn({ days: [4] }, '2026-12-24')).toBe(true)
    expect(dueOn({ days: [4] }, '2026-12-25')).toBe(false)
    expect(dueOn({}, '2026-12-25')).toBe(true)
  })

  it('adds, edits in place, removes, and stops at the limit', () => {
    const s = {}
    expect(saveSupplement(s, { id: 'a', name: 'Creatine', dose: '5 g' })).toBe(true)
    saveSupplement(s, { id: 'b', name: 'Vitamin D' })
    saveSupplement(s, { id: 'a', name: 'Creatine', dose: '3 g' })
    expect(s.supplements).toEqual([{ id: 'a', name: 'Creatine', dose: '3 g' }, { id: 'b', name: 'Vitamin D' }])
    expect(saveSupplement(s, { id: 'c', name: '  ' })).toBe(false)
    removeSupplement(s, 'a')
    expect(s.supplements.map(r => r.id)).toEqual(['b'])
    for (let i = 0; i < 30; i++) saveSupplement(s, { id: 'n' + i, name: 'x' })
    expect(s.supplements).toHaveLength(SUPPLEMENTS_MAX)
  })

  it('ticks per day, clears, and keeps a bounded log', () => {
    const s = {}
    setTaken(s, '2026-12-25', 'a', true)
    setTaken(s, '2026-12-26', 'a', true)
    setTaken(s, '2026-12-26', 'b', true)
    setTaken(s, '2026-12-25', 'a', false)
    expect(s.supplementLog).toEqual({ '2026-12-26': ['a', 'b'] })
    expect(takenOn(s, '2026-12-27').size).toBe(0)
    for (let i = 0; i < LOG_DAYS_MAX + 5; i++) setTaken(s, new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), 'a', true)
    expect(Object.keys(s.supplementLog)).toHaveLength(LOG_DAYS_MAX)
    expect(s.supplementLog['2026-12-26']).toBeUndefined()
  })

  it('keeps the later change when two copies meet', () => {
    const base = { workouts: [], _ts: 100, supplements: [{ id: 'a', name: 'Creatine' }] }
    const next = JSON.parse(JSON.stringify({ ...base, _ts: 200 }))
    setTaken(next, '2026-12-26', 'a', true)
    const b = stampEdits(base, next, 200)
    const other = { ...base, _ts: 300 }
    for (const m of [mergeStates(b, other), mergeStates(other, b)]) {
      expect(takenOn(m, '2026-12-26').has('a')).toBe(true)
      expect(supplementsOf(m)).toHaveLength(1)
    }
  })
})
