export type Theme = 'light' | 'dark'

const KEY = 'accountable-theme'

/** The saved mode. Anything but "dark", including nothing, means light. */
export function getTheme(): Theme {
  return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'
}

/** Save the mode and apply it to the page at once. */
export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme)
  document.documentElement.dataset.theme = theme
}

/** Flip the mode and return the new one. */
export function toggleTheme(): Theme {
  const next = getTheme() === 'dark' ? 'light' : 'dark'
  setTheme(next)
  return next
}
