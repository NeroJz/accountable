import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Activity } from '../activities/api'
import type { Stage } from '../deals/stages'

export type StageTotal = { stage: Stage; count: number; value: number; expected_revenue: number }
export type Month = { month: string; revenue: number; won: number; lost: number }

export type Dashboard = {
  today: string
  headline: {
    open_count: number
    open_value: number
    expected_revenue: number
    revenue_this_month: number
    revenue_last_month_to_date: number
    won_this_month: number
    lost_this_month: number
    won_last_month: number
  }
  open_stages: StageTotal[]
  months: Month[]
  revenue_12_months: number
  funnel: { stage: Stage; value: number }[]
  follow_ups: { overdue: Activity[]; upcoming: Activity[] }
  recent: Activity[]
}

/** Every dashboard figure, computed by the backend on each visit (D8). */
export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api<Dashboard>('/dashboard'),
    refetchOnMount: 'always',
  })
}
