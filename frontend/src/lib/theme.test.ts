import { beforeEach, expect, test } from 'vitest'
import html from '../../index.html?raw'
import { getTheme, setTheme, toggleTheme } from './theme'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

test('defaults to light when nothing is stored', () => {
  expect(getTheme()).toBe('light')
})

test('returns the stored mode', () => {
  localStorage.setItem('accountable-theme', 'dark')
  expect(getTheme()).toBe('dark')
  localStorage.setItem('accountable-theme', 'light')
  expect(getTheme()).toBe('light')
})

test('an unknown stored value means light', () => {
  localStorage.setItem('accountable-theme', 'blue')
  expect(getTheme()).toBe('light')
  localStorage.setItem('accountable-theme', '')
  expect(getTheme()).toBe('light')
})

test('setTheme stores the mode and sets it on the page', () => {
  setTheme('dark')
  expect(localStorage.getItem('accountable-theme')).toBe('dark')
  expect(document.documentElement.dataset.theme).toBe('dark')
  setTheme('light')
  expect(localStorage.getItem('accountable-theme')).toBe('light')
  expect(document.documentElement.dataset.theme).toBe('light')
})

test('toggleTheme flips the mode and returns the new one', () => {
  expect(toggleTheme()).toBe('dark')
  expect(getTheme()).toBe('dark')
  expect(toggleTheme()).toBe('light')
  expect(document.documentElement.dataset.theme).toBe('light')
})

function runFirstPaintScript() {
  const script = /<script>([\s\S]*?)<\/script>/.exec(html)?.[1]
  new Function(script!)()
}

test.each(['dark', 'light', 'purple', null])(
  'the first-paint script in index.html agrees with getTheme for %s',
  (stored) => {
    if (stored) localStorage.setItem('accountable-theme', stored)
    runFirstPaintScript()
    expect(document.documentElement.dataset.theme).toBe(getTheme())
  },
)
