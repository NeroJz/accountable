import type { Status } from './api'

export const STATUS_LABEL: Record<Status, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

const STYLE: Record<Status, { background: string; color: string }> = {
  lead: { background: 'rgba(17, 138, 178, .14)', color: '#0B6E8F' },
  qualified: { background: '#FFC145', color: '#073B4C' },
  customer: { background: '#06D6A0', color: '#073B4C' },
}

/** A contact's status as a pill tag. */
export function StatusTag({ status }: { status: Status }) {
  return (
    <span className="tag" style={STYLE[status]}>
      {STATUS_LABEL[status]}
    </span>
  )
}
