import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Deal } from '../deals/api'
import type { OrganizationDetail } from './api'
import { OrganizationPage } from './OrganizationPage'

afterEach(() => vi.unstubAllGlobals())

const deal: Deal = {
  id: 7,
  name: 'Fleet rollout',
  organization_id: 2,
  organization_name: 'Atlas Freight',
  contact_id: 3,
  contact_name: 'Ann Lee',
  stage: 'negotiation',
  value: 40000,
  probability: 75,
  close_date: '2026-01-10',
  position: 0,
  furthest_stage: 'negotiation',
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
  expected_revenue: 30000,
  late: true,
}

const atlas: OrganizationDetail = {
  id: 2,
  name: 'Atlas Freight',
  website: 'atlas.test',
  industry: 'Logistics',
  notes: null,
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
  contacts: [
    { id: 3, name: 'Ann Lee', job_title: 'Buyer', email: 'ann@atlas.test', status: 'customer' },
    { id: 4, name: 'Bo Chen', job_title: null, email: null, status: 'lead' },
  ],
  deals: [
    deal,
    { ...deal, id: 8, name: 'Pilot', close_date: '2027-04-08', late: false },
    { ...deal, id: 9, name: 'Renewal', close_date: null, late: false },
  ],
}

/** Answer each request by its path; anything missing gets an empty object. */
function stubApi(responses: Record<string, unknown>) {
  const mock = vi.fn((url: string) =>
    Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(responses[url] ?? {}) }),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/organizations/2']}>
        <Routes>
          <Route path="/organizations/:id" element={<OrganizationPage />} />
          <Route path="/organizations" element={<p>Organizations list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function panel(title: string) {
  return screen.getByRole('heading', { name: title }).closest('section')!
}

test('shows the organization with its contacts and deals', async () => {
  stubApi({ '/api/organizations/2': atlas })
  renderPage()
  expect(await screen.findByRole('heading', { name: 'Atlas Freight' })).toBeInTheDocument()
  expect(screen.getByText('Logistics')).toBeInTheDocument()
  expect(screen.getByText('Added by')).toBeInTheDocument()
  expect(screen.getByText('jane.doe@example.com')).toBeInTheDocument()
  expect(screen.getByText('atlas.test')).toBeInTheDocument()

  const contacts = panel('Contacts')
  const ann = within(contacts).getByRole('link', { name: /Ann Lee/ })
  expect(ann).toHaveAttribute('href', '/contacts/3')
  expect(ann).toHaveTextContent('Buyer · ann@atlas.test')
  expect(ann).toHaveTextContent('Customer')

  const deals = panel('Deals')
  expect(within(deals).getByRole('link', { name: /Fleet rollout/ })).toHaveTextContent(
    /Late · 10 Jan '26/,
  )
  const pilot = within(deals).getByRole('link', { name: /Pilot/ })
  expect(pilot).toHaveTextContent(/8 Apr '27/)
  expect(pilot).not.toHaveTextContent('Late')
  expect(within(deals).getByRole('link', { name: /Renewal/ })).not.toHaveTextContent('·')
})

test('says when there are no contacts or deals', async () => {
  stubApi({ '/api/organizations/2': { ...atlas, contacts: [], deals: [] } })
  renderPage()
  expect(
    await screen.findByText('No contacts yet. Add one from Contacts and choose this organization.'),
  ).toBeInTheDocument()
  expect(screen.getByText('No deals yet. Add one from Deals or the Pipeline.')).toBeInTheDocument()
})

test('shows an error when the organization cannot load', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: 'Organization not found' }),
      }),
    ),
  )
  renderPage()
  expect(await screen.findByText('Organization not found')).toBeInTheDocument()
})

test('Edit opens the form with the organization', async () => {
  stubApi({ '/api/organizations/2': atlas })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit organization' })
  expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Atlas Freight')
})

test('deleting the organization goes back to the list', async () => {
  const fetchMock = stubApi({
    '/api/organizations/2': atlas,
    '/api/organizations/2/delete-impact': { contacts: 2, deals: 3, activities: 0 },
  })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('dialog', { name: 'Delete Atlas Freight?' })
  await within(dialog).findByText(/has 2 contacts and 3 deals/)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))

  expect(await screen.findByText('Organizations list')).toBeInTheDocument()
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/organizations/2',
      expect.objectContaining({ method: 'DELETE' }),
    ),
  )
})

test('closing the delete dialog keeps the organization', async () => {
  stubApi({
    '/api/organizations/2': atlas,
    '/api/organizations/2/delete-impact': { contacts: 0, deals: 0, activities: 0 },
  })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Atlas Freight' })).toBeInTheDocument()
})
