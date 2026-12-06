import type { LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'
import { ThemeToggle } from './ThemeToggle'

export type RailItem = { to: string; label: string; icon: LucideIcon }

/** The fixed white rail on the left: the mark and one item per section. */
export function IconRail({ items }: { items: RailItem[] }) {
  return (
    <aside className="rail">
      <div className="mark" aria-label="Accountable">
        A
      </div>
      <nav aria-label="Sections">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `rail-item${isActive ? ' active' : ''}`}
          >
            <span className="icon">
              <Icon size={20} strokeWidth={1.8} />
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
      <ThemeToggle />
    </aside>
  )
}
