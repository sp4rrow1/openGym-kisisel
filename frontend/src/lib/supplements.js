// The daily supplement list on Home: what you take, and a tick per day.
//   S.supplements = [{ id, name, dose?, days? }]  in the order they are listed; `days` are getDay()
//                                                 numbers, missing = every day
//   S.supplementLog = { [iso]: [ids] }           what was ticked that day
// Both are top-level fields the sync merge does not know: each follows the copy that changed it last.
export const SUPPLEMENTS_MAX = 20
export const NAME_MAX = 60
export const DOSE_MAX = 40
export const LOG_DAYS_MAX = 400

const DAY = /^\d{4}-\d{2}-\d{2}$/
const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v)
/** Weekdays cleaned and sorted; none or all seven is every day, stored as nothing. */
const daysOf = v => {
  const days = Array.isArray(v) ? [...new Set(v.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort() : []
  return days.length && days.length < 7 ? days : null
}
const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** One tap in an empty list. Names and doses are English keys, stored translated. */
export const SUPPLEMENT_IDEAS = [
  { name: 'Creatine monohydrate', dose: '5 g' },
  { name: 'Protein powder', dose: '25-30 g protein' },
  { name: 'Vitamin D', dose: '15 µg (600 IU)' },
]

export function supplementsOf(S) {
  if (!Array.isArray(S?.supplements)) return []
  const ids = new Set()
  const rows = []
  for (const row of S.supplements) {
    if (!isMap(row) || typeof row.id !== 'string' || !row.id || ids.has(row.id)) continue
    const name = text(row.name, NAME_MAX), dose = text(row.dose, DOSE_MAX)
    if (!name) continue
    const days = daysOf(row.days)
    ids.add(row.id)
    rows.push({ id: row.id, name, ...(dose ? { dose } : {}), ...(days ? { days } : {}) })
    if (rows.length === SUPPLEMENTS_MAX) break
  }
  return rows
}

/** Whether a cleaned row is due on a day. */
export const dueOn = (row, iso) => !row.days || row.days.includes(new Date(iso + 'T12:00').getDay())

const logOf = S => (isMap(S?.supplementLog) ? S.supplementLog : {})

/** The ids ticked on a day. */
export const takenOn = (S, iso) => {
  const day = logOf(S)[iso]
  return new Set(Array.isArray(day) ? day.filter(id => typeof id === 'string') : [])
}

/** Ticks or clears one supplement on a day. Mutates the draft `s`. */
export function setTaken(s, iso, id, on) {
  const day = takenOn(s, iso)
  if (on) day.add(id); else day.delete(id)
  const log = { ...logOf(s), [iso]: [...day] }
  if (!day.size) delete log[iso]
  const days = Object.keys(log).filter(d => DAY.test(d)).sort().slice(-LOG_DAYS_MAX)
  s.supplementLog = Object.fromEntries(days.map(d => [d, log[d]]))
}

/** Adds a supplement, or replaces the one with its id. Mutates the draft `s`; returns whether it was kept. */
export function saveSupplement(s, row) {
  const rows = supplementsOf(s)
  const at = rows.findIndex(r => r.id === row.id)
  const [clean] = supplementsOf({ supplements: [row] })
  if (!clean || (at < 0 && rows.length >= SUPPLEMENTS_MAX)) return false
  if (at < 0) rows.push(clean); else rows[at] = clean
  s.supplements = rows
  return true
}

/** Takes one off the list; the days it was ticked stay in the log. Mutates the draft `s`. */
export const removeSupplement = (s, id) => { s.supplements = supplementsOf(s).filter(r => r.id !== id) }
