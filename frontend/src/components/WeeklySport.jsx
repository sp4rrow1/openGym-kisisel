import { useId, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { ACTIVITY_MIN_MAX, SPORTS, SPORT_ICON, SPORT_LABEL, SPORT_PRESETS } from '../lib/activities.js'
import { uid } from '../lib/format.ts'
import { t } from '../lib/i18n.js'
import { MUSCLE_NAME } from '../lib/muscles.ts'
import { sportMuscleLoad, sportOnDow, weekSportOf, WEEK_SPORT_MAX } from '../lib/weekly-sport.js'
import BodyMap from './BodyMap.jsx'
import Icon from './Icon.jsx'
import { Button, Row, Section, Segmented, Stepper } from './ui.jsx'

export const weeklySportLine = row =>
  [t(SPORT_LABEL[row.sport]), row.at, t('{0} min', row.min)].filter(Boolean).join(' · ')

function SportEditor({ row, body, onSave, onCancel }) {
  const [sport, setSport] = useState(row.sport)
  const [at, setAt] = useState(row.at || '')
  const [min, setMin] = useState(row.min)
  const durationLabel = useId()
  const load = sportMuscleLoad(sport, min)
  const muscles = Object.keys(load)
  const valid = Number.isInteger(min) && min >= 1 && min <= ACTIVITY_MIN_MAX
  return <div className="weekly-sport-editor">
    <div className="chips rec-kinds weekly-sport-actions" role="group" aria-label={t('Sport')}>
      {SPORTS.map(k => <button key={k} type="button" aria-pressed={sport === k}
        className={'chip nocap ichip' + (sport === k ? ' on' : '')} onClick={() => setSport(k)}>
        <Icon name={SPORT_ICON[k]} />{t(SPORT_LABEL[k])}
      </button>)}
    </div>
    <Row title={t('Start time')} subtitle={t('Leave blank for any time')}>
      <input type="time" className="timef" aria-label={t('Start time')} value={at} onChange={e => setAt(e.target.value)} />
    </Row>
    <div className="small muted" id={durationLabel}>{t('Minutes')}</div>
    <Segmented ariaLabelledby={durationLabel} value={min} onChange={setMin}
      className={SPORT_PRESETS.includes(min) ? '' : 'weekly-sport-custom'}
      options={SPORT_PRESETS.map(m => ({ value: m, label: t('{0} min', m) }))} />
    <Stepper value={min} min={1} max={ACTIVITY_MIN_MAX} decimal={false} onChange={setMin} ariaLabel={t('Minutes')} />
    <BodyMap body={body} load={load} hits={muscles} />
    <div className="small">{muscles.map(m => t(MUSCLE_NAME[m])).join(', ')}</div>
    <p className="small muted">{t('An estimate the recovery map uses once the session is logged.')}</p>
    <div className="weekly-sport-actions">
      <Button type="button" size="sm" variant="primary" disabled={!valid} onClick={() => onSave({ sport, at: at.slice(0, 5), min })}>{t('Save')}</Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>{t('Cancel')}</Button>
    </div>
  </div>
}

export default function WeeklySport({ day }) {
  const S = useStore(s => s.S)
  const update = useStore(s => s.update)
  const [editing, setEditing] = useState(null)
  const remove = id => update(s => { s.weekSport = weekSportOf(s).filter(row => row.id !== id) })
  const save = values => {
    update(s => {
      const rows = weekSportOf(s)
      if (editing.id ? !rows.some(row => row.id === editing.id) : rows.length >= WEEK_SPORT_MAX) return
      const row = { ...values, id: editing.id || uid(), dow: day }
      s.weekSport = weekSportOf({ weekSport: [...rows.filter(r => r.id !== row.id), row] })
    })
    setEditing(null)
  }
  return <Section title={t('Weekly sport')}>
    {editing ? <SportEditor row={editing} body={S.body} onSave={save} onCancel={() => setEditing(null)} /> : <>
      {sportOnDow(S, day).map(row => <div key={row.id} className="weekly-sport-actions weekly-sport-entry">
        <Row icon={SPORT_ICON[row.sport]} title={weeklySportLine(row)} subtitle={t('Edit')} onClick={() => setEditing(row)} />
        <Button type="button" size="sm" variant="ghost" icon="trash" aria-label={t('Remove {0}', weeklySportLine(row))}
          onClick={() => remove(row.id)} />
      </div>)}
      <div className="weekly-sport-actions weekly-sport-entry">
        <Button type="button" size="sm" variant="tinted" icon="plus" disabled={weekSportOf(S).length >= WEEK_SPORT_MAX}
          onClick={() => setEditing({ sport: 'football', min: SPORT_PRESETS[1] })}>{t('Add sport')}</Button>
      </div>
    </>}
  </Section>
}
