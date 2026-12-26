import { ACTIVITY_MIN_MAX, SPORTS, activitiesOn } from './activities.js'
import { isoOf } from './format.ts'

export { sportMuscleLoad } from './activities.js'

export const WEEK_SPORT_MAX = 14
const TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/

export function weekSportOf(S) {
  if (!Array.isArray(S?.weekSport)) return []
  const rows = []
  const ids = new Set()
  for (const row of S.weekSport) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue
    const { id, dow, sport, min, at } = row
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) continue
    if (!Number.isInteger(dow) || dow < 0 || dow > 6 || !SPORTS.includes(sport)) continue
    if (!Number.isInteger(min) || min < 1 || min > ACTIVITY_MIN_MAX) continue
    if (at != null && at !== '' && (typeof at !== 'string' || !TIME.test(at))) continue
    ids.add(id)
    rows.push({ id, dow, sport, min, ...(at ? { at } : {}) })
    if (rows.length === WEEK_SPORT_MAX) break
  }
  return rows.sort((a, b) => a.dow - b.dow || (a.at || '24:00').localeCompare(b.at || '24:00'))
}

export const sportOnDow = (S, dow) => weekSportOf(S).filter(row => row.dow === dow)

export const sportStart = (day, at) => at ? new Date(day + 'T' + at).getTime() : undefined

/** Planned sports of today and yesterday that are over and not logged, as rows with their day `d`. */
export function pendingSport(S, now = Date.now()) {
  const t = new Date(now)
  return [1, 0].flatMap(back => {
    const date = new Date(t.getFullYear(), t.getMonth(), t.getDate() - back, 12)
    const rows = sportOnDow(S, date.getDay())
    if (!rows.length) return []
    const d = isoOf(date)
    // One logged session answers one planned session of its sport, the earliest first.
    const logged = activitiesOn(S, d).map(a => a.sport)
    const done = row => { const i = logged.indexOf(row.sport); if (i >= 0) logged.splice(i, 1); return i >= 0 }
    return rows.filter(row => !done(row) && (!row.at || sportStart(d, row.at) + row.min * 60e3 <= +t))
      .map(row => ({ ...row, d }))
  })
}
