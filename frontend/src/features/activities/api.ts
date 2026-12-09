import { useMutation } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useRefreshAll } from '../deals/api'
import type { Stage } from '../deals/stages'

export type ActivityType = 'note' | 'call' | 'email' | 'stage_change'

export type Activity = {
  id: number
  type: ActivityType
  description: string
  occurred_at: string
  contact_id: number | null
  contact_name: string | null
  deal_id: number | null
  deal_name: string | null
  follow_up_date: string | null
  done: boolean
  from_stage: Stage | null
  to_stage: Stage | null
  created_by: string
}

export type ActivityInput = {
  type: Exclude<ActivityType, 'stage_change'>
  description: string
  occurred_at: string
  contact_id: number | null
  deal_id: number | null
  follow_up_date: string | null
}

export function useSaveActivity() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id?: number
      body: Partial<ActivityInput> & { done?: boolean }
    }) =>
      id
        ? api<Activity>(`/activities/${id}`, { method: 'PATCH', body })
        : api<Activity>('/activities', { method: 'POST', body }),
    onSuccess: () => refresh(),
  })
}

export function useDeleteActivity() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/activities/${id}`, { method: 'DELETE' }),
    onSuccess: () => refresh(),
  })
}
