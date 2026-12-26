// @vitest-environment happy-dom
import React, { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createRoot } from 'react-dom/client'
import { DEF, useStore } from '../store/useStore.js'
import { SupplementsCard } from './SupplementsCard.jsx'

const Host = () => <SupplementsCard S={useStore(s => s.S)} />
let host, root
beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers({ now: new Date(2026, 11, 26, 23, 50) })
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  useStore.setState({ S: JSON.parse(JSON.stringify(DEF)), user: null })
  act(() => root.render(<Host />))
})
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers() })

const press = el => act(() => el.click())
const button = text => [...host.querySelectorAll('button')].find(b => b.textContent === text || b.getAttribute('aria-label') === text)
const type = (el, value) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
})
const S = () => useStore.getState().S

it('adds an idea with one tap, ticks it, and starts the next day unticked', () => {
  press(button('Creatine monohydrate'))
  expect(S().supplements).toMatchObject([{ name: 'Creatine monohydrate', dose: '5 g' }])
  const tick = () => host.querySelector('[role="checkbox"]')
  expect(tick().getAttribute('aria-checked')).toBe('false')
  press(tick())
  expect(tick().getAttribute('aria-checked')).toBe('true')
  expect(host.textContent).toContain('1 of 1 taken today')
  act(() => vi.advanceTimersByTime(15 * 60e3))
  expect(tick().getAttribute('aria-checked')).toBe('false')
  expect(S().supplementLog['2026-12-26']).toHaveLength(1)
})

it('adds, edits and removes one of your own', () => {
  press(button('Add'))
  const [name, dose] = host.querySelectorAll('input')
  type(name, 'Omega 3'); type(dose, '1 g')
  press(button('Save'))
  expect(S().supplements).toMatchObject([{ name: 'Omega 3', dose: '1 g' }])
  press(button('Edit Omega 3'))
  type(host.querySelectorAll('input')[1], '2 g')
  press(button('Save'))
  expect(S().supplements).toMatchObject([{ name: 'Omega 3', dose: '2 g' }])
  press(button('Edit Omega 3'))
  press(button('Remove Omega 3'))
  expect(S().supplements).toEqual([])
})

it('ticks the new day just after midnight and drops an editor whose row is gone', () => {
  press(button('Creatine monohydrate'))
  vi.setSystemTime(new Date(2026, 11, 27, 0, 0, 5))
  press(host.querySelector('[role="checkbox"]'))
  expect(Object.keys(S().supplementLog)).toEqual(['2026-12-27'])
  press(button('Edit Creatine monohydrate'))
  act(() => useStore.getState().update(s => { s.supplements = [] }))
  expect(button('Add')).toBeTruthy()
})

it('asks only on the chosen days and keeps the others editable', () => {
  press(button('Add'))
  type(host.querySelectorAll('input')[0], 'Caffeine')
  for (const d of ['Thursday', 'Friday', 'Saturday', 'Sunday']) press(button(d))
  press(button('Save'))
  expect(S().supplements[0].days).toEqual([1, 2, 3])
  // 26 December 2026 is a Saturday.
  expect(host.querySelector('[role="checkbox"]')).toBeNull()
  expect(host.textContent).toContain('Nothing to take today.')
  press(button('Edit Caffeine'))
  press(button('Saturday'))
  press(button('Save'))
  expect(host.querySelector('[role="checkbox"]')).toBeTruthy()
  expect(host.textContent).toContain('0 of 1 taken today')
  press(button('Edit Caffeine'))
  for (const d of ['Monday', 'Tuesday', 'Wednesday', 'Saturday']) press(button(d))
  expect(button('Save').disabled).toBe(true)
})
