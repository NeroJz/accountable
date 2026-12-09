import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { setTeamTimezone } from '../../lib/format'

export type Me = { email: string; timezone: string; today: string }

/** The signed-in user and the team timezone. The timezone is applied before any page sees data. */
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const me = await api<Me>('/me')
      setTeamTimezone(me.timezone)
      return me
    },
    staleTime: Infinity,
  })
}
