import { ArrowRight, Mail, Phone, StickyNote } from 'lucide-react'
import type { ActivityType } from './api'

const LOOK = {
  note: { icon: StickyNote, background: 'var(--act-note-bg)', color: 'var(--act-note)' },
  call: { icon: Phone, background: 'var(--act-call-bg)', color: 'var(--act-call)' },
  email: { icon: Mail, background: 'var(--act-email-bg)', color: 'var(--act-email)' },
  stage_change: { icon: ArrowRight, background: 'var(--act-stage-bg)', color: 'var(--act-stage)' },
}

export const TYPE_LABEL: Record<ActivityType, string> = {
  note: 'Note',
  call: 'Call',
  email: 'Email',
  stage_change: 'Stage change',
}

/** An activity's type as a small tinted icon. */
export function ActivityIcon({ type }: { type: ActivityType }) {
  const { icon: Icon, background, color } = LOOK[type]
  return (
    <span
      className="activity-icon"
      style={{
        color,
        backgroundColor: 'var(--panel)',
        boxShadow: `inset 0 0 0 28px ${background}`,
      }}
      title={TYPE_LABEL[type]}
    >
      <Icon size={14} />
    </span>
  )
}
