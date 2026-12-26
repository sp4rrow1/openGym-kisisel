import { describe, expect, it } from 'vitest'
import { activityStimuli, withActivity } from './activities.js'
import { pendingSport, sportMuscleLoad, sportOnDow, weekSportOf } from './weekly-sport.js'

const football = { id: 'f', dow: 4, sport: 'football', min: 60, at: '19:00' }
const run = { id: 'r', dow: 4, sport: 'run', min: 30 }
const swim = { id: 's', dow: 0, sport: 'swim', min: 1440, at: '00:00' }
const thursday = (hour, minute = 0) => new Date(2026, 11, 24, hour, minute)

describe('weekly sport', () => {
  it('cleans and orders the week, with untimed sports last for each day', () => {
    const S = { weekSport: [
      run, null, { ...football, id: '' }, { ...football, id: 'day', dow: 7 },
      { ...football, id: 'sport', sport: 'strength' }, { ...football, id: 'time', at: '24:00' },
      { ...football, id: 'zero', min: 0 }, { ...football, id: 'long', min: 1441 },
      { ...football, id: 'fraction', min: 1.5 }, { ...football, extra: true }, football, swim,
    ] }
    expect(weekSportOf()).toEqual([])
    expect(weekSportOf(S)).toEqual([swim, football, run])
    expect(sportOnDow(S, 4)).toEqual([football, run])
    expect(sportOnDow(S, 1)).toEqual([])
    expect(weekSportOf({ weekSport: Array.from({ length: 15 }, (_, id) => ({ ...run, id: String(id) })) })).toHaveLength(14)
  })

  it('prompts today and the day after, from the scheduled end or any time if untimed', () => {
    const S = { weekSport: [football, run, swim] }
    const on = row => ({ ...row, d: '2026-12-24' })
    expect(pendingSport(S, thursday(0))).toEqual([on(run)])
    expect(pendingSport(S, thursday(19, 59))).toEqual([on(run)])
    expect(pendingSport(S, thursday(20))).toEqual([on(football), on(run)])
    // A late match is still asked about the next day, then dropped.
    expect(pendingSport(S, new Date(2026, 11, 25, 9))).toEqual([on(football), on(run)])
    expect(pendingSport(S, new Date(2026, 11, 26, 9))).toEqual([])
    expect(S.activities).toBeUndefined()
  })

  it('suppresses a sport logged today and ignores earlier days and removed entries', () => {
    const earlier = withActivity({}, 'old', { d: '2026-12-23', sport: 'football', min: 60 })
    const activities = withActivity(earlier, 'today', { d: '2026-12-24', sport: 'football', min: 45, src: 'hc' })
    const now = thursday(20)
    expect(pendingSport({ weekSport: [football, run], activities }, now)).toMatchObject([run])
    expect(pendingSport({ weekSport: [football, run], activities: withActivity(activities, 'today', null) }, now)).toMatchObject([football, run])
  })

  it('one logged session answers one of two planned the same day', () => {
    const S = { weekSport: [football, { ...football, id: 'early', at: '07:00' }] }
    const activities = withActivity({}, 'x', { d: '2026-12-24', sport: 'football', min: 60 })
    expect(pendingSport({ ...S, activities }, thursday(21)).map(r => r.id)).toEqual(['f'])
  })

  it('uses the same muscle load as a logged activity', () => {
    const at = +thursday(19)
    const activities = withActivity({}, 'logged', { d: '2026-12-24', sport: 'football', min: 60, at })
    const sets = sportMuscleLoad('football', 60)
    expect(sets.quadriceps).toBeCloseTo(4.2)
    expect(sets.gluteal).toBe(3)
    expect(activityStimuli({ activities }, +thursday(20))).toEqual([{ timestamp: +thursday(20), sets }])
  })
})
