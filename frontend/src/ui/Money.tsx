import { money, moneyShort } from '../lib/format'

/** A money figure in Mono with tabular digits. */
export function Money({
  value,
  short = false,
  className = '',
}: {
  value: number
  short?: boolean
  className?: string
}) {
  return <span className={`mono ${className}`}>{short ? moneyShort(value) : money(value)}</span>
}
