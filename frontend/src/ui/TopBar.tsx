import type { ReactNode } from 'react'

/** The bar above every page: search at the left, the user menu at the right. It only lays out what it is given. */
export function TopBar({ search, menu }: { search?: ReactNode; menu?: ReactNode }) {
  return (
    <header className="topbar">
      <div className="topbar-search">{search}</div>
      <div className="topbar-menu">{menu}</div>
    </header>
  )
}
