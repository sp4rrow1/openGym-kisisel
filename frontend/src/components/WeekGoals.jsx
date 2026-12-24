import { useNavigate } from 'react-router-dom'
import { useStore } from '../store/useStore.js'
import { t } from '../lib/i18n.js'
import { todayISO } from '../lib/format.ts'
import { weekGoals, goalTap } from '../lib/week-goal.ts'
import { startOrPreview } from './StartSheets.jsx'
import { addRoutineToActive } from '../sheets.jsx'
import Icon from './Icon.jsx'
import { tappable } from '../lib/use-sheet-keyboard.js'
import { glyphOf } from '../lib/glyphs.js'

/* Home: the routines with a weekly goal and no fixed day (lib/week-goal.ts), one row each under today's. */
export default function WeekGoals({ S, todayIds, todayOpen }) {
  const nav = useNavigate()
  const goals = weekGoals(S, todayISO())
  if (!goals.length) return null
  return <>{goals.map(({ routine, done, goal }) => {
    const reached = done >= goal
    const action = goalTap(S, routine.id, todayIds, todayOpen)
    const label = action.do === 'open' ? t('Resume') : action.do === 'append' || action.ids?.length > 1 ? t('Add') : t('Start')
    return <div key={routine.id} className="today-row today-split weekgoal" {...tappable(() => {
      const fresh = useStore.getState().S
      const tap = goalTap(fresh, routine.id, todayIds, todayOpen)
      if (tap.do === 'open') nav('/workout')
      else if (tap.do === 'append') { addRoutineToActive(routine.id); nav('/workout') }
      else startOrPreview(tap.ids)
    })}>
      <div className="row" style={{ gap: 9, minWidth: 0 }}>
        <span className="lrow-i" style={{ background: reached ? 'var(--surface-3)' : 'var(--acc)' }}>
          <Icon name={reached ? 'checkCircle' : glyphOf(routine.emoji)} style={reached ? { color: 'var(--green)' } : undefined} />
        </span>
        <div style={{ minWidth: 0 }}>
          <div className="lbl2">{t('{0} of {1} this week', String(done), String(goal))}</div>
          <div className="ttl">{routine.name}</div>
        </div>
      </div>
      {reached ? <span className="tag today-done-tag">{t('Done')}</span> : <span className="tag acc">{label}</span>}
    </div>
  })}</>
}
