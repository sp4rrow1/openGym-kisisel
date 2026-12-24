// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./StartSheets.jsx', () => ({ startOrPreview: vi.fn() }))
vi.mock('../sheets.jsx', () => ({ addRoutineToActive: vi.fn() }))

import WeekGoals from './WeekGoals.jsx'
import { todayISO } from '../lib/format.ts'
import { useStore } from '../store/useStore.js'
import { startOrPreview } from './StartSheets.jsx'
import { addRoutineToActive } from '../sheets.jsx'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

describe('WeekGoals', () => {
  let root
  let el
  const S = { routines: [{ id: 'core', name: 'Core', emoji: 'body', ex: [{ id: 'x' }], weekGoal: 2 }], workouts: [] }

  beforeEach(() => {
    el = document.createElement('div')
    document.body.appendChild(el)
    root = createRoot(el)
    useStore.setState({ S })
    vi.clearAllMocks()
  })

  afterEach(() => {
    act(() => root.unmount())
    el.remove()
  })

  function render(props = {}) {
    act(() => root.render(<MemoryRouter><WeekGoals S={S} todayIds={[]} todayOpen={false} {...props} /></MemoryRouter>))
  }

  function tap() {
    act(() => el.querySelector('.weekgoal').dispatchEvent(new MouseEvent('click', { bubbles: true })))
  }

  it('renders nothing without goals', () => {
    render({ S: { routines: [{ id: 'core', ex: [{}] }] } })
    expect(el.textContent).toBe('')
  })

  it('shows the count and starts on a rest day', () => {
    render()
    expect(el.textContent).toContain('0 of 2 this week')
    tap()
    expect(startOrPreview).toHaveBeenCalledWith(['core'])
  })

  it('starts both routines from an open plan', () => {
    render({ todayIds: ['other'], todayOpen: true })
    tap()
    expect(startOrPreview).toHaveBeenCalledWith(['other', 'core'])
  })

  it('appends during a running session', () => {
    const running = { ...S, active: { routineIds: ['other'] } }
    useStore.setState({ S: running })
    render({ S: running })
    tap()
    expect(addRoutineToActive).toHaveBeenCalledWith('core')
  })

  it('shows Done when reached', () => {
    const w = { d: todayISO(), routineId: 'core', entries: [{ id: 'x' }] }
    render({ S: { ...S, workouts: [w, w] } })
    expect(el.textContent).toContain('2 of 2 this week')
    expect(el.textContent).toContain('Done')
  })
})
