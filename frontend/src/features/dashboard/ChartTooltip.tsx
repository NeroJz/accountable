import type { ReactNode } from 'react'

/** The Midnight tooltip used by every chart. */
export function ChartTooltip({
  title,
  rows,
}: {
  title: string
  rows: { label: string; value: ReactNode; color?: string }[]
}) {
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip-title">{title}</p>
      {rows.map((row) => (
        <p key={row.label} className="chart-tooltip-row">
          {row.color && <i style={{ background: row.color }} />}
          <span>{row.label}</span>
          <b className="mono">{row.value}</b>
        </p>
      ))}
    </div>
  )
}
