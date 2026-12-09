import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'

/** Render inside a fresh query client and router. */
export function renderWithApp(ui: ReactNode, path = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Stub fetch with one JSON response for every call, and return the mock. */
export function stubFetch(body: unknown = {}) {
  const mock = vi
    .fn()
    .mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(body) })
  vi.stubGlobal('fetch', mock)
  return mock
}
