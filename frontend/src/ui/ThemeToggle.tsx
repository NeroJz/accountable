import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { getTheme, toggleTheme } from '../lib/theme'

/** The rail button that switches between light and dark mode. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme)
  const dark = theme === 'dark'
  const Icon = dark ? Sun : Moon
  const name = dark ? 'Light mode' : 'Dark mode'

  return (
    <button
      type="button"
      className="rail-item rail-toggle"
      aria-label={name}
      title={name}
      onClick={() => setTheme(toggleTheme())}
    >
      <span className="icon">
        <Icon size={20} strokeWidth={1.8} />
      </span>
      {dark ? 'Light' : 'Dark'}
    </button>
  )
}
