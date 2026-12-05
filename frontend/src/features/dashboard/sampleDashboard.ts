import type { Dashboard } from './api'

/** A dashboard for tests: a quiet month unless overridden. */
export function sampleDashboard(values: Partial<Dashboard> = {}): Dashboard {
  return {
    today: '2026-12-05',
    headline: {
      open_count: 0,
      open_value: 0,
      expected_revenue: 0,
      revenue_this_month: 0,
      revenue_last_month_to_date: 0,
      won_this_month: 0,
      lost_this_month: 0,
      won_last_month: 0,
    },
    open_stages: [],
    months: [],
    revenue_12_months: 0,
    funnel: [],
    follow_ups: { overdue: [], upcoming: [] },
    recent: [],
    ...values,
  }
}
