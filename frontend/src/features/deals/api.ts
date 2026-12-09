import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Activity } from '../activities/api'
import type { Stage } from './stages'

export type Deal = {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  value: number
  probability: number
  close_date: string | null
  position: number
  furthest_stage: Stage
  created_at: string
  created_by: string
  expected_revenue: number
  late: boolean
}

export type DealDetail = Deal & { timeline: Activity[] }

export type DealInput = {
  name: string
  organization_id: number | null
  contact_id: number | null
  stage: Stage
  value: number
  probability: number
  close_date: string | null
}

export function useDeals() {
  return useQuery({ queryKey: ['deals'], queryFn: () => api<Deal[]>('/deals') })
}

export function useDeal(id: number) {
  return useQuery({ queryKey: ['deals', id], queryFn: () => api<DealDetail>(`/deals/${id}`) })
}

/**
 * After any change, refresh everything: one person's data is small and every page shows deals.
 * After a delete, pass the deleted record's key so its own queries are not fetched again.
 */
export function useRefreshAll() {
  const client = useQueryClient()
  return (deleted?: readonly unknown[]) =>
    client.invalidateQueries({
      predicate: (query) => !deleted || deleted.some((part, i) => query.queryKey[i] !== part),
    })
}

export function useSaveDeal() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: Partial<DealInput> }) =>
      id
        ? api<Deal>(`/deals/${id}`, { method: 'PATCH', body })
        : api<Deal>('/deals', { method: 'POST', body }),
    onSuccess: () => refresh(),
  })
}

export function useDeleteDeal() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/deals/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => refresh(['deals', id]),
  })
}

export function moveDeal(id: number, stage: Stage, index: number) {
  return api<Deal>(`/deals/${id}/move`, { method: 'POST', body: { stage, index } })
}
