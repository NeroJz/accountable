import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Deal } from '../deals/api'
import type { ContactDetail } from './api'
import { ContactPage } from './ContactPage'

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

const ann: ContactDetail = {
  id: 3,
  name: 'Ann Lee',
  email: 'ann@atlas.test',
  phone: '555-0100',
  job_title: 'Buyer',
  organization_id: 2,
  organization_name: 'Atlas Freight',
  status: 'customer',
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
  organization: { id: 2, name: 'Atlas Freight' },
  deals: [
    deal,
    { ...deal, id: 8, name: 'Pilot', close_date: '2027-04-08', late: false },
    { ...deal, id: 9, name: 'Renewal', close_date: null, late: false },
  ],
  timeline: [],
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
      <MemoryRouter initialEntries={['/contacts/3']}>
        <Routes>
          <Route path="/contacts/:id" element={<ContactPage />} />
          <Route path="/contacts" element={<p>Contacts list</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function fact(label: string) {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling as HTMLElement
}

test('shows the contact, their organization and their deals', async () => {
  stubApi({ '/api/contacts/3': ann })
  renderPage()
  expect(await screen.findByRole('heading', { name: 'Ann Lee' })).toBeInTheDocument()
  expect(fact('Job title')).toHaveTextContent('Buyer')
  expect(screen.getByText('Added by')).toBeInTheDocument()
  expect(screen.getByText('jane.doe@example.com')).toBeInTheDocument()
  expect(within(fact('Organization')).getByRole('link')).toHaveAttribute('href', '/organizations/2')
  expect(within(fact('Email')).getByRole('link')).toHaveAttribute('href', 'mailto:ann@atlas.test')
  expect(fact('Phone')).toHaveTextContent('555-0100')

  const deals = screen.getByRole('heading', { name: 'Deals' }).closest('section')!
  expect(within(deals).getByRole('link', { name: /Fleet rollout/ })).toHaveTextContent(
    /Late · 10 Jan '26/,
  )
  const pilot = within(deals).getByRole('link', { name: /Pilot/ })
  expect(pilot).toHaveTextContent(/8 Apr '27/)
  expect(pilot).not.toHaveTextContent('Late')
  expect(within(deals).getByRole('link', { name: /Renewal/ })).not.toHaveTextContent('·')
})

test('says when the contact has no organization or deals', async () => {
  stubApi({
    '/api/contacts/3': {
      ...ann,
      email: null,
      phone: null,
      organization_id: null,
      organization: null,
      deals: [],
    },
  })
  renderPage()
  expect(
    await screen.findByText('No organization. Edit the contact to choose one.'),
  ).toBeInTheDocument()
  expect(screen.getByText('Not the main contact on any deal.')).toBeInTheDocument()
  expect(fact('Email')).toHaveTextContent('Not set')
})

test('shows an error when the contact cannot load', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ detail: 'Contact not found' }),
      }),
    ),
  )
  renderPage()
  expect(await screen.findByText('Contact not found')).toBeInTheDocument()
})

test('Edit opens the form with the contact', async () => {
  stubApi({ '/api/contacts/3': ann, '/api/organizations': [] })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit contact' })
  expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Ann Lee')
})

test('deleting the contact goes back to the contacts list', async () => {
  const fetchMock = stubApi({
    '/api/contacts/3': ann,
    '/api/contacts/3/delete-impact': { deals: 0, activities: 0 },
  })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('dialog', { name: 'Delete Ann Lee?' })
  await within(dialog).findByText(/no deals or activities/)
  await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }))

  expect(await screen.findByText('Contacts list')).toBeInTheDocument()
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/contacts/3',
      expect.objectContaining({ method: 'DELETE' }),
    ),
  )
})

test('closing the delete dialog keeps the contact', async () => {
  stubApi({
    '/api/contacts/3': ann,
    '/api/contacts/3/delete-impact': { deals: 0, activities: 0 },
  })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Ann Lee' })).toBeInTheDocument()
})
