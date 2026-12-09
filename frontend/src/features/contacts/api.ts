import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import type { Activity } from '../activities/api'
import { useRefreshAll, type Deal } from '../deals/api'

export type Status = 'lead' | 'qualified' | 'customer'

export type Contact = {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: Status
  created_at: string
  created_by: string
}

export type ContactDetail = Contact & {
  organization: { id: number; name: string } | null
  deals: Deal[]
  timeline: Activity[]
}

export type ContactInput = {
  name: string
  email: string
  phone: string
  job_title: string
  organization_id: number | null
  status: Status
}

export type ContactImpact = { deals: number; activities: number }

export function useContacts(status?: Status) {
  return useQuery({
    queryKey: ['contacts', { status }],
    queryFn: () => api<Contact[]>(status ? `/contacts?status=${status}` : '/contacts'),
  })
}

export function useContact(id: number) {
  return useQuery({
    queryKey: ['contacts', id],
    queryFn: () => api<ContactDetail>(`/contacts/${id}`),
  })
}

export function useContactImpact(id: number | null) {
  return useQuery({
    queryKey: ['contacts', id, 'impact'],
    queryFn: () => api<ContactImpact>(`/contacts/${id}/delete-impact`),
    enabled: id !== null,
    gcTime: 0,
  })
}

export function useSaveContact() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: ({ id, body }: { id?: number; body: ContactInput }) =>
      id
        ? api<Contact>(`/contacts/${id}`, { method: 'PATCH', body })
        : api<Contact>('/contacts', { method: 'POST', body }),
    onSuccess: () => refresh(),
  })
}

export function useDeleteContact() {
  const refresh = useRefreshAll()
  return useMutation({
    mutationFn: (id: number) => api<void>(`/contacts/${id}`, { method: 'DELETE' }),
    onSuccess: (_, id) => refresh(['contacts', id]),
  })
}
