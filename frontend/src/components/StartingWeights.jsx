import { useMemo, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { EXIDX } from '../lib/exercises.ts'
import { exerciseNameText } from '../lib/format.ts'
import { exUnitOf } from '../lib/ex-unit.js'
import { exLine } from '../lib/history.ts'
import { t, tn } from '../lib/i18n.js'
import { isOn, setModule } from '../lib/modules.js'
import { fillStartingWeights, startingWeight, startingWeights } from '../lib/starting-weights.ts'
import { Button, Row, Switch } from './ui.jsx'

export function StartingWeights({ close }) {
  const S = useStore(s => s.S)
  const { rows, offerRir } = useMemo(() => startingWeights(S), [S])
  const [values, setValues] = useState({})
  const [logRir, setLogRir] = useState(true)
  const wrong = [...rows.keys()].some(id => Number.isNaN(startingWeight(values[id])))
  const save = () => {
    const { S: current, update } = useStore.getState()
    const { count, routines, offerRir: stillOffered } = fillStartingWeights(current, values)
    const enable = offerRir && logRir && stillOffered
    if (count || enable) update(s => {
      if (count) s.routines = routines
      if (enable) {
        if (!isOn(s, 'effort')) setModule(s, 'effort', true)
        s.effort = 'rir'
        delete s.showRir
      }
    })
    close()
    if (count) useUI.getState().toast(tn('Saved a starting weight for {0} exercise.', 'Saved starting weights for {0} exercises.', count))
    else if (enable) useUI.getState().toast(t('RIR logging is on.'))
  }
  return <>
    <h3>{t('Starting weights')}</h3>
    {offerRir && <div className="list" style={{ marginBottom: 14 }}>
      <Row icon="gauge" title={t('Log RIR for each set')}
        subtitle={t('Weight suggestions can only use RIR if you log it.')}>
        <Switch checked={logRir} onChange={setLogRir} />
      </Row>
    </div>}
    {rows.size > 0 && <p className="muted small" style={{ marginBottom: 10 }}>{t('Leave a weight blank to set it later.')}</p>}
    <div className="list">
      {Array.from(rows, ([id, matches]) => {
        const name = exerciseNameText(EXIDX[id]) || id
        const unit = exUnitOf(S, id)
        const invalid = Number.isNaN(startingWeight(values[id]))
        return <div key={id} className="item">
          <div className="grow" style={{ overflowWrap: 'anywhere' }}>
            <div className="tt">{name}</div>
            {matches.map(({ routine, slot }, i) => <div key={i} className="ss">{routine} · {exLine(slot, unit)}</div>)}
            {invalid && <div className="small" role="alert" style={{ color: 'var(--red)' }}>{t('Enter a weight above zero.')}</div>}
          </div>
          <input className="input" style={{ width: 85, minWidth: 0, flex: 'none', textAlign: 'center', border: '1px solid ' + (invalid ? 'var(--red)' : 'var(--label-3)') }} placeholder="0" inputMode="decimal"
            aria-label={name + ' (' + unit + ')'} aria-invalid={invalid} value={values[id] ?? ''}
            onChange={e => setValues({ ...values, [id]: e.target.value })} />
          <span className="small">{unit}</span>
        </div>
      })}
    </div>
    <div style={{ height: 14 }} />
    <Button variant="primary" disabled={wrong} onClick={save}>{t('Save')}</Button>
  </>
}

export const startingWeightsSheet = () => useUI.getState().openSheet(close => <StartingWeights close={close} />)
