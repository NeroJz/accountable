import type { ReactNode } from 'react'
import { Link } from 'react-router'

export type LinkItem = {
  key: number
  to: string
  title: string
  meta?: ReactNode
  aside?: ReactNode
}

/** A compact panel listing linked records. */
export function LinkList({
  title,
  items,
  emptyText,
}: {
  title: string
  items: LinkItem[]
  emptyText: string
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>{title}</h2>
        <span className="mono small muted">{items.length}</span>
      </div>
      {items.length === 0 && <p className="muted small">{emptyText}</p>}
      <ul className="link-list">
        {items.map((item) => (
          <li key={item.key}>
            <Link to={item.to}>
              <span>
                <span className="link-title">{item.title}</span>
                {item.meta && <span className="small muted link-meta">{item.meta}</span>}
              </span>
              {item.aside}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
