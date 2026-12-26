// Supplements on Home (lib/supplements.js): tick what you took today, add, edit or remove one.
import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { DAYN, DAYS, todayISO, uid, weekOrder, weekStartOf } from '../lib/format.ts'
import { t } from '../lib/i18n.js'
import {
  DOSE_MAX, NAME_MAX, SUPPLEMENTS_MAX, SUPPLEMENT_IDEAS, dueOn, removeSupplement, saveSupplement, setTaken, supplementsOf, takenOn,
} from '../lib/supplements.js'
import CardHead from './CardHead.jsx'
import Icon from './Icon.jsx'
import { Button } from './ui.jsx'

// The app stays open overnight on a phone: yesterday's ticks must not show as today's.
function useToday() {
  const [day, setDay] = useState(todayISO)
  useEffect(() => {
    const look = () => { if (!document.hidden) setDay(todayISO()) }
    const timer = setInterval(look, 60e3)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', look) }
  }, [])
  return [day, setDay]
}

function Editor({ row, week, onSave, onRemove, onCancel }) {
  const [name, setName] = useState(row.name || '')
  const [dose, setDose] = useState(row.dose || '')
  const [days, setDays] = useState(row.days || week)
  const valid = !!name.trim() && days.length > 0
  const submit = e => { e.preventDefault(); if (valid) onSave({ name, dose, days }) }
  return <form className="supp-editor" onSubmit={submit}>
    <input className="input" autoFocus aria-label={t('Name')} placeholder={t('Name')} maxLength={NAME_MAX} value={name} onChange={e => setName(e.target.value)} />
    <input className="input" aria-label={t('Dose')} placeholder={t('Dose, e.g. 5 g')} maxLength={DOSE_MAX} value={dose} onChange={e => setDose(e.target.value)} />
    <div className="supp-days" role="group" aria-label={t('Days to take it')}>
      {week.map(d => <button key={d} type="button" className={'chip nocap' + (days.includes(d) ? ' on' : '')} aria-pressed={days.includes(d)} aria-label={t(DAYN[d])}
        onClick={() => setDays(days.includes(d) ? days.filter(x => x !== d) : [...days, d])}>{t(DAYS[d])}</button>)}
    </div>
    <div className="supp-actions">
      <Button type="submit" size="sm" variant="primary" disabled={!valid}>{t('Save')}</Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>
      {onRemove && <Button type="button" size="sm" variant="ghost" icon="trash" className="supp-remove"
        aria-label={t('Remove {0}', row.name)} onClick={onRemove} />}
    </div>
  </form>
}

export function SupplementsCard({ S }) {
  const update = useStore(s => s.update)
  const [editingRow, setEditing] = useState(null)
  const [day, setDay] = useToday()
  const rows = supplementsOf(S)
  // A row removed on another device takes its open editor with it.
  const editing = editingRow?.id && !rows.some(r => r.id === editingRow.id) ? null : editingRow
  const taken = takenOn(S, day)
  const due = rows.filter(r => dueOn(r, day))
  const week = weekOrder(weekStartOf(S))
  const add = values => update(s => { saveSupplement(s, { ...values, id: uid() }) })
  const close = () => setEditing(null)
  const flip = row => {
    // Read at the tap: just after midnight the card may still show yesterday.
    const now = todayISO()
    setDay(now)
    if (dueOn(row, now)) update(s => setTaken(s, now, row.id, !takenOn(s, now).has(row.id)))
  }
  const save = values => {
    if (editing.id) update(s => { if (supplementsOf(s).some(r => r.id === editing.id)) saveSupplement(s, { ...values, id: editing.id }) })
    else add(values)
    close()
  }
  const label = row => <span className="supp-text" dir="auto">{row.name}
    {(row.dose || row.days) && <span className="muted small">
      {[row.dose, row.days && week.filter(d => row.days.includes(d)).map(d => t(DAYS[d])).join(' ')].filter(Boolean).join(' · ')}
    </span>}
  </span>
  return <div className="card supp-card">
    <CardHead icon="checkCircle" tint="var(--teal)" title={t('Supplements')}
      sub={due.length ? t('{0} of {1} taken today', due.filter(r => taken.has(r.id)).length, due.length) : rows.length ? t('Nothing to take today.') : t('Tick off what you take every day.')}
      action={!editing && rows.length < SUPPLEMENTS_MAX && <Button size="sm" icon="plus" onClick={() => setEditing({})}>{t('Add')}</Button>} />
    {[...due, ...rows.filter(r => !due.includes(r))].map(row => editing?.id === row.id
      ? <Editor key={row.id} row={row} week={week} onSave={save} onCancel={close}
        onRemove={() => { update(s => removeSupplement(s, row.id)); close() }} />
      : <div key={row.id} className="supp-row">
        {due.includes(row) ? <button type="button" role="checkbox" aria-checked={taken.has(row.id)} className="supp-tick"
          onClick={() => flip(row)}>
          <span className={'chk' + (taken.has(row.id) ? ' on' : '')} aria-hidden="true"><Icon name="check" /></span>
          {label(row)}
        </button> : <div className="supp-tick supp-off">{label(row)}</div>}
        {!editing && <button type="button" className="iconbtn" aria-label={t('Edit {0}', row.name)} onClick={() => setEditing(row)}><Icon name="pencil" /></button>}
      </div>)}
    {editing && !editing.id && <Editor row={editing} week={week} onSave={save} onCancel={close} />}
    {!rows.length && !editing && <div className="supp-actions">
      {SUPPLEMENT_IDEAS.map(idea => <button key={idea.name} type="button" className="chip nocap ichip"
        onClick={() => add({ name: t(idea.name), dose: t(idea.dose) })}><Icon name="plus" />{t(idea.name)}</button>)}
    </div>}
  </div>
}
