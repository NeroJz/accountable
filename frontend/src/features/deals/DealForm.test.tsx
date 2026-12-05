import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Deal } from './api'
import { DealForm } from './DealForm'

afterEach(() => vi.unstubAllGlobals())

const deal: Deal = {
  id: 7, name: 'Fleet rollout', organization_id: 2, organization_name: 'Atlas Freight', contact_id: null, contact_name: null,
  stage: 'negotiation', value: 40000, probability: 75, close_date: '2026-01-10', position: 0, furthest_stage: 'negotiation',
  created_at: '2026-11-01T09:00:00', expected_revenue: 30000, late: false,
}

function patchBody(fetchMock: ReturnType<typeof stubFetch>) {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
  return JSON.parse(call[1].body)
}

test('an edit leaves out the probability and close date the user did not set', async () => {
  const fetchMock = stubFetch([])
  renderWithApp(<DealForm open onOpenChange={vi.fn()} deal={deal} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(true))
  const body = patchBody(fetchMock)
  expect(body).toMatchObject({ name: 'Fleet rollout', stage: 'negotiation', value: 40000 })
  expect(body).not.toHaveProperty('probability')
  expect(body).not.toHaveProperty('close_date')
})

test('an edit sends a close date set by hand, even one equal to the stored date', async () => {
  const fetchMock = stubFetch([])
  renderWithApp(<DealForm open onOpenChange={vi.fn()} deal={deal} />)
  const closeDate = screen.getByLabelText('Close date')
  fireEvent.change(closeDate, { target: { value: '2026-12-05' } })
  fireEvent.change(closeDate, { target: { value: '2026-01-10' } })
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(true))
  expect(patchBody(fetchMock)).toMatchObject({ close_date: '2026-01-10' })
})
