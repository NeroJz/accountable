import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useRefreshAll, type Deal } from '../deals/api'

export type Organization = {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  created_at: string
  created_by: string
}

export type OrganizationRow = Organization & { contact_count: number; deal_count: number }

export type OrganizationContact = {
  id: number
  name: string
  job_title: string | null
  email: string | null
  status: string
}

export type OrganizationDetail = Organization & { contacts: OrganizationContact[]; deals: Deal[] }

export type OrganizationInput = { name: string; website: string; industry: string; notes: string }

export type OrganizationImpact = { contacts: number; deals: number; activities: number }

export function useOrganizations() {
  return useQuery({
    queryKey: ['organizations'],
    queryFn: () => api<OrganizationRow[]>('/organizations'),
  })
}

export function useOrganization(id: number) {
  return useQuery({
    queryKey: ['organizations', id],
    queryFn: () => api<OrganizationDetail>(`/organizations/${id}`),
  })
}

export function useOrganizationImpact(id: number | null) {
  return useQuery({
    queryKey: ['organizations', id, 'impact'],
    queryFn: () => api<OrganizationImpact>(`/organizations/${id}/delete-impact`),
    enabled: id !== null,
    gcTime: 0,
  })
}

export function useSaveOrganization() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: OrganizationInput }) =>
      id
        ? api<Organization>(`/organizations/${id}`, { method: 'PATCH', body })
        : api<Organization>('/organizations', { method: 'POST', body }),
    onSuccess: () => refresh(),
  })
}

export function useDeleteOrganization() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/organizations/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => refresh(['organizations', id]),
  })
}
