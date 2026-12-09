import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import html from '../../index.html?raw'
import { getTheme, setTheme, startThemeSync, useTheme } from './theme'

let deviceIsDark = false
let onDeviceChange: (() => void) | undefined
const removeListener = vi.fn()

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  deviceIsDark = false
  onDeviceChange = undefined
  window.matchMedia = vi.fn(() => ({
    get matches() {
      return deviceIsDark
    },
    addEventListener: (_type: string, listener: () => void) => (onDeviceChange = listener),
    removeEventListener: removeListener,
  })) as unknown as typeof window.matchMedia
})

afterEach(() => removeListener.mockClear())

const shown = () => document.documentElement.dataset.theme

test('defaults to light when nothing is stored (M2)', () => {
  expect(getTheme()).toBe('light')
})

test.each(['light', 'dark', 'system'] as const)('saves and reads %s', (choice) => {
  setTheme(choice)
  expect(localStorage.getItem('accountable-theme')).toBe(choice)
  expect(getTheme()).toBe(choice)
})

test('an unknown stored value means light', () => {
  localStorage.setItem('accountable-theme', 'blue')
  expect(getTheme()).toBe('light')
  localStorage.setItem('accountable-theme', '')
  expect(getTheme()).toBe('light')
})

test('light and dark are applied to the page at once', () => {
  setTheme('dark')
  expect(shown()).toBe('dark')
  setTheme('light')
  expect(shown()).toBe('light')
})

test('system follows the device now and when it changes (M1)', () => {
  deviceIsDark = true
  setTheme('system')
  expect(shown()).toBe('dark')

  startThemeSync()
  deviceIsDark = false
  onDeviceChange?.()
  expect(shown()).toBe('light')
  deviceIsDark = true
  onDeviceChange?.()
  expect(shown()).toBe('dark')
})

test('a device change is ignored unless the choice is system', () => {
  setTheme('light')
  startThemeSync()
  deviceIsDark = true
  onDeviceChange?.()
  expect(shown()).toBe('light')
})

test('stopping the sync removes its listener', () => {
  startThemeSync()()
  expect(removeListener).toHaveBeenCalled()
})

test('useTheme gives the choice and updates when it changes', () => {
  const { result } = renderHook(() => useTheme())
  expect(result.current[0]).toBe('light')
  act(() => result.current[1]('system'))
  expect(result.current[0]).toBe('system')
})

function runFirstPaintScript() {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1]
  new Function(script!)()
}

test.each([
  ['dark', false],
  ['light', true],
  ['system', true],
  ['system', false],
  ['purple', true],
  [null, true],
])(
  'the first-paint script agrees with the helper for %s with a dark device: %s (M3)',
  (stored, dark) => {
    deviceIsDark = dark
    if (stored) localStorage.setItem('accountable-theme', stored)
    runFirstPaintScript()
    const first = shown()
    setTheme(getTheme())
    expect(first).toBe(shown())
  },
)
