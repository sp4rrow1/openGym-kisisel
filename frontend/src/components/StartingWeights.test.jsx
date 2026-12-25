// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { DEF, useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { StartingWeights } from './StartingWeights.jsx'

const slot = { id: '0381', sets: 3, reps: 12, repsMin: 8, rirTarget: 2 }
const host = document.createElement('div')
let root
function mount(weight) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const routines = [{ id: 'a', name: 'A'.repeat(80), ex: [{ ...slot, weight }, { id: '0009', reps: 5 }] }]
  if (weight) routines[0].ex.pop()
  const S = { ...structuredClone(DEF), routines, workouts: [], unit: 'kg', exUnit: { '0381': { unit: 'lb' } },
    effort: 'none', showRir: false, modules: { effort: false, plates: false } }
  useStore.setState({ S, user: null })
  const close = vi.fn()
  document.body.appendChild(host)
  root = createRoot(host)
  act(() => root.render(<StartingWeights close={close} />))
  return close
}
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})
const type = (input, text) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
const save = () => act(() => host.querySelector('button.btn.primary').click())

it('labels the inputs, waits for an invalid weight to be put right and saves in profile units', () => {
  const close = mount()
  const [first, second] = host.querySelectorAll('input')
  expect(first.getAttribute('aria-label')).toContain('lb')
  expect(host.textContent).toContain('8–12')
  type(first, '45,0')
  type(second, '-2')
  expect(host.querySelector('[role="alert"]')).toBeTruthy()
  expect(host.querySelector('button.btn.primary').disabled).toBe(true)
  type(second, '')
  expect(host.querySelector('[role="alert"]')).toBeNull()
  act(() => host.querySelector('[role="switch"]').click())
  save()
  expect(close).toHaveBeenCalledOnce()
  const S = useStore.getState().S
  expect(S.routines[0].ex[0].weight).toBe(20.4117)
  expect(S.routines[0].ex[1].weight).toBeUndefined()
  expect(S.modules.effort).toBe(false)
  expect(useUI.getState().toastMsg).toContain('1 exercise')
})

it('can enable RIR alone when the module is off', () => {
  mount(10)
  expect(host.querySelector('input')).toBeNull()
  expect(host.querySelector('[role="switch"]').getAttribute('aria-checked')).toBe('true')
  save()
  const S = useStore.getState().S
  expect(S.effort).toBe('rir')
  expect(S.showRir).toBeUndefined()
  expect(S.modules).toMatchObject({ effort: true, plates: false })
})

it('keeps edits local until save', () => {
  mount()
  const before = structuredClone(useStore.getState().S)
  type(host.querySelector('input'), '7.5')
  act(() => root.render(null))
  expect(useStore.getState().S).toEqual(before)
})
