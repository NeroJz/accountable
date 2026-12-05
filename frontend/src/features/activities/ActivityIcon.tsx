import { ArrowRight, Mail, Phone, StickyNote } from 'lucide-react'
import type { ActivityType } from './api'

const LOOK = {
  note: { icon: StickyNote, background: 'rgba(255, 193, 69, .2)', color: '#B07A00' },
  call: { icon: Phone, background: 'rgba(17, 138, 178, .14)', color: '#0B6E8F' },
  email: { icon: Mail, background: 'rgba(247, 140, 107, .18)', color: '#C2552F' },
  stage_change: { icon: ArrowRight, background: 'rgba(6, 214, 160, .16)', color: '#04A57B' },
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
      style={{ color, backgroundColor: '#fff', boxShadow: `inset 0 0 0 28px ${background}` }}
      title={TYPE_LABEL[type]}
    >
      <Icon size={14} />
    </span>
  )
}
