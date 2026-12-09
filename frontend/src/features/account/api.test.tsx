import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { teamToday } from '../../lib/format'
import { stubFetch } from '../../test-utils'
import { useMe } from './api'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

test('loads the user and applies the team timezone before the data is returned', async () => {
  vi.useFakeTimers({ now: new Date('2026-12-05T23:30:00Z'), toFake: ['Date'] })
  stubFetch({ email: 'ann@example.com', timezone: 'Asia/Kuala_Lumpur', today: '2026-12-06' })
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useMe(), { wrapper })
  await waitFor(() => expect(result.current.data?.email).toBe('ann@example.com'))
  expect(teamToday()).toBe('2026-12-06')
})
