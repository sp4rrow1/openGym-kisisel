import { measurementValue } from './measurements.js'

const DAY = 86400000
const REGIONS = [
  { id: 'shoulders', keys: ['shoulders'], muscles: ['front-delts', 'side-delts', 'rear-delts'], ranges: [[2, 4], [1, 2], [0, 1]] },
  { id: 'chest', keys: ['chest'], muscles: ['chest'], ranges: [[2, 4], [1, 2], [0, 1]] },
  { id: 'upperArm', keys: ['upperArmLeft', 'upperArmRight'], muscles: ['biceps', 'triceps'], ranges: [[1, 2], [0.5, 1], [0, 0.5]] },
  { id: 'forearm', keys: ['forearmLeft', 'forearmRight'], muscles: ['forearm'], ranges: [[0.3, 1], [0, 0.5], [0, 0.3]] },
  { id: 'thigh', keys: ['thighLeft', 'thighRight'], muscles: ['quadriceps', 'hamstring', 'adductors'], ranges: [[1, 2.5], [0.5, 1], [0, 0.5]] },
  { id: 'calf', keys: ['calfLeft', 'calfRight'], muscles: ['calves'], ranges: [[0.3, 1], [0, 0.5], [0, 0.3]] },
  { id: 'waist', keys: ['waist'], muscles: [] },
]

const TRAIN_LEVELS = ['new', 'mid', 'adv']
export const trainLevelOf = value => TRAIN_LEVELS.includes(value) ? value : 'mid'
export const growthLevel = percent => [0.5, 1.5, 3, 5].filter(min => percent >= min).length

function endpoints(entries, key) {
  let first, last
  for (const { entry, day } of entries) {
    const cm = measurementValue(entry, key)
    if (cm == null || cm <= 0) continue
    if (!first || first.day === day) first = { cm, day }
    last = { cm, day }
  }
  return first && first.day < last.day
    ? { first: first.cm, last: last.cm, days: (last.day - first.day) / DAY }
    : null
}

const average = (pairs, key) => pairs.reduce((sum, pair) => sum + pair[key], 0) / pairs.length
const dayOf = date => Date.parse(date + 'T00:00:00Z')

export function bodyProgress(S, periodDays, today) {
  const end = dayOf(today)
  const start = periodDays ? end - periodDays * DAY : -Infinity
  const entries = (S.measurements || []).map(entry => ({ entry, day: dayOf(entry?.d) }))
    .filter(({ day }) => day >= start && day <= end)
    .sort((a, b) => a.day - b.day || (a.entry.t || 0) - (b.entry.t || 0))
  const trainLevel = trainLevelOf(S.trainLevel)
  const levels = {}
  const regions = REGIONS.map(({ id, keys, muscles, ranges }) => {
    const pairs = keys.map(key => endpoints(entries, key)).filter(Boolean)
    if (!pairs.length) return { id, comparison: null }

    // Calculate in hundredths of a cm to keep exact shade boundaries after averaging two sides.
    const first = Math.round(average(pairs, 'first') * 100)
    const last = Math.round(average(pairs, 'last') * 100)
    const change = (last - first) / 100
    const percent = (last - first) * 100 / first
    const days = average(pairs, 'days')
    const estimate = ranges?.[TRAIN_LEVELS.indexOf(trainLevel)].map(cm => cm * Math.min(days / 84, 1))
    for (const muscle of muscles) levels[muscle] = growthLevel(percent)
    return { id, comparison: { first: first / 100, last: last / 100, change, percent, days, estimate } }
  })
  return { regions, levels }
}
