import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark' | 'system'

const KEY = 'accountable-theme'
const DARK_QUERY = '(prefers-color-scheme: dark)'
const listeners = new Set<() => void>()

/** The saved choice. Anything but "dark" or "system", including nothing, means light (M2). */
export function getTheme(): Theme {
  const saved = localStorage.getItem(KEY)
  return saved === 'dark' || saved === 'system' ? saved : 'light'
}

function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && window.matchMedia(DARK_QUERY).matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}

/** Save the choice and apply it to the page at once. */
export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme)
  apply(theme)
  listeners.forEach((listener) => listener())
}

/** Follow the device's setting while the choice is System. Returns a function that stops. */
export function startThemeSync(): () => void {
  const query = window.matchMedia(DARK_QUERY)
  const onChange = () => apply(getTheme())
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The saved choice and a function to change it. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  return [useSyncExternalStore(subscribe, getTheme), setTheme]
}
