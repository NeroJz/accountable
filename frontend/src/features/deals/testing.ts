import { vi } from 'vitest'
import type { Deal } from './api'

/** A deal for tests, open in Proposal unless overridden. */
export function sampleDeal(overrides: Partial<Deal> = {}): Deal {
  return {
    id: 1,
    name: 'Patient portal',
    organization_id: 2,
    organization_name: 'Meridian Health',
    contact_id: null,
    contact_name: null,
    stage: 'proposal',
    value: 40000,
    probability: 50,
    close_date: '2027-04-08',
    position: 0,
    furthest_stage: 'proposal',
    created_at: '2026-11-01T09:00:00',
    created_by: 'jane.doe@example.com',
    expected_revenue: 20000,
    late: false,
    ...overrides,
  }
}

/** A failed API response, with the message the backend gives. */
export class ApiFailure {
  detail: string

  constructor(detail: string) {
    this.detail = detail
  }
}

/**
 * Stub fetch so each call gets the body answer gives for its path and method.
 * An undefined answer becomes an empty list; an ApiFailure becomes a 500.
 */
export function stubApi(answer: (path: string, method: string) => unknown) {
  const mock = vi.fn((url: string, init?: RequestInit) => {
    const body = answer(url.replace(/^\/api/, ''), init?.method ?? 'GET')
    const failed = body instanceof ApiFailure
    return Promise.resolve({
      ok: !failed,
      status: failed ? 500 : 200,
      json: () => Promise.resolve(failed ? { detail: body.detail } : (body ?? [])),
    })
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

/** The parsed JSON bodies sent with this method, in order. */
export function sentBodies(fetchMock: ReturnType<typeof stubApi>, method: string) {
  return fetchMock.mock.calls
    .filter(([, init]) => init?.method === method)
    .map(([url, init]) => ({ url, body: JSON.parse(String(init!.body)) }))
}
