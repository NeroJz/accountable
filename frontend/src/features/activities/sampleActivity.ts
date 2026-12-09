import type { Activity } from './api'

/** An activity for tests, a note on Ann Lee unless overridden. */
export function sampleActivity(values: Partial<Activity> = {}): Activity {
  return {
    id: 1,
    type: 'note',
    description: 'Sent the proposal',
    occurred_at: '2026-12-01T10:00:00',
    contact_id: 3,
    contact_name: 'Ann Lee',
    deal_id: null,
    deal_name: null,
    follow_up_date: null,
    done: false,
    from_stage: null,
    to_stage: null,
    created_by: 'jane.doe@example.com',
    ...values,
  }
}
