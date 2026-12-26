import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import BodyMap, { BodyMapLegend } from '../components/BodyMap.jsx'
import Icon from '../components/Icon.jsx'
import { Button, Row, Section, Segmented } from '../components/ui.jsx'
import { bodyProgress, trainLevelOf } from '../lib/body-progress.js'
import { fmtNum, todayISO } from '../lib/format.ts'
import { t } from '../lib/i18n.js'
import { lengthUnitOf, toMeasurementDisplay } from '../lib/measurements.js'
import { useStore } from '../store/useStore.js'
import { measurementLogSheet } from './Measurements.jsx'

function signed(value, shown = value) {
  return (value > 0 ? '+' : value < 0 ? '-' : '') + fmtNum(Math.abs(shown))
}

export default function BodyProgress() {
  const S = useStore(s => s.S)
  const nav = useNavigate()
  const [period, setPeriod] = useState(90)
  const { regions, levels } = bodyProgress(S, period, todayISO())
  const unit = lengthUnitOf(S)
  const display = cm => toMeasurementDisplay(cm, unit)
  const labels = {
    shoulders: t('Shoulders'), chest: t('Chest'), upperArm: t('Upper arms'), forearm: t('Forearms'),
    thigh: t('Thighs'), calf: t('Calves'), waist: t('Waist'),
  }

  const regionRow = ({ id, comparison }) => {
    const subtitle = comparison ? <>
      <span>{t('{0} to {1} {2}', fmtNum(display(comparison.first)), fmtNum(display(comparison.last)), unit)}</span>
      <br />
      <span>{t('{0} {1} ({2}%)', signed(comparison.change, display(Math.abs(comparison.change))), unit, signed(comparison.percent))}</span>
      {comparison.estimate && <>
        <br />
        {comparison.days > 84
          ? t('Estimate in the first 12 weeks: {0} to {1} {2}', ...comparison.estimate.map(cm => fmtNum(display(cm))), unit)
          : t('Estimated growth: {0} to {1} {2}', ...comparison.estimate.map(cm => fmtNum(display(cm))), unit)}
      </>}
    </> : t('No comparison yet')
    return <Row key={id} title={labels[id]} subtitle={subtitle} />
  }

  return <div className="narrow">
    <div className="hdr">
      <button className="iconbtn" data-back="/stats" onClick={() => nav('/stats')} aria-label={t('Stats')}><Icon name="chevronLeft" /></button>
      <div style={{ flex: 1, minWidth: 0, marginInlineStart: 12 }}><h1>{t('Body progress')}</h1></div>
    </div>
    <div className="card">
      <Segmented className="seg-range" of={t('Period')} value={period} onChange={setPeriod}
        options={[{ value: 90, label: t('3M') }, { value: 180, label: t('6M') }, { value: 365, label: t('1Y') }, { value: 0, label: t('All') }]} />
      <BodyMap levels={levels} body={S.body} hits={Object.keys(levels).filter(m => levels[m] > 0).sort((a, b) => levels[b] - levels[a])} />
      <BodyMapLegend />
      <p className="muted small">{t('Grey below 0.5% (tape noise). Colour steps start at 0.5%, 1.5%, 3% and 5%.')}</p>
      <p className="muted small">{t('Lats and other muscles without a tape measurement stay grey.')}</p>
    </div>
    {!regions.some(({ id, comparison }) => id !== 'waist' && comparison) && <div className="card">
      <p className="muted small">{t('Log shoulders, chest, upper arms and thighs now and again in 6 to 8 weeks.')}</p>
      <Button onClick={() => measurementLogSheet()}>{t('Log measurements')}</Button>
    </div>}
    <div className="card">
      <p className="small">{t('Training level')}</p>
      <Segmented of={t('Training level')} value={trainLevelOf(S.trainLevel)}
        onChange={value => useStore.getState().update(s => { s.trainLevel = value })}
        options={[{ value: 'new', label: t('New') }, { value: 'mid', label: t('1-3 years') }, { value: 'adv', label: t('3+ years') }]} />
      <p className="muted small">{t('Ranges are rough coaching estimates. Actual growth varies. Tape error alone is about 1 cm.')}</p>
    </div>
    <Section title={t('Measurement changes')}>
      {regions.filter(({ id }) => id !== 'waist').map(regionRow)}
    </Section>
    <Section>
      {regionRow(regions.find(({ id }) => id === 'waist'))}
    </Section>
  </div>
}
