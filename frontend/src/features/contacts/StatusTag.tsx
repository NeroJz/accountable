import type { Status } from './api'

export const STATUS_LABEL: Record<Status, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  customer: 'Customer',
}

const STYLE: Record<Status, { background: string; color: string }> = {
  lead: { background: 'var(--tag-lead-bg)', color: 'var(--tag-lead-ink)' },
  qualified: { background: 'var(--secondary)', color: 'var(--midnight)' },
  customer: { background: 'var(--primary)', color: 'var(--midnight)' },
}

/** A contact's status as a pill tag. */
export function StatusTag({ status }: { status: Status }) {
  return (
    <span className="tag" style={STYLE[status]}>
      {STATUS_LABEL[status]}
    </span>
  )
}
