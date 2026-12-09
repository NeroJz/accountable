import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { OrganizationRow } from './api'
import { OrganizationsPage } from './OrganizationsPage'

afterEach(() => vi.unstubAllGlobals())

const atlas: OrganizationRow = {
  id: 2,
  name: 'Atlas Freight',
  website: 'atlas.test',
  industry: 'Logistics',
  notes: null,
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
  contact_count: 4,
  deal_count: 1,
}
const northwind: OrganizationRow = { ...atlas, id: 5, name: 'Northwind', industry: 'Retail' }

/** Answer each GET by its path; anything missing gets an empty list. */
function stubApi(responses: Record<string, unknown>) {
  const mock = vi.fn((url: string) =>
    Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(responses[url] ?? []) }),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/organizations']}>
        <Routes>
          <Route path="/organizations" element={<OrganizationsPage />} />
          <Route path="/organizations/:id" element={<p>Organization page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

test('lists organizations with their counts', async () => {
  stubApi({ '/api/organizations': [atlas, northwind] })
  renderPage()
  const row = (await screen.findByText('Atlas Freight')).closest('tr')!
  expect(within(row).getByText('Logistics')).toBeInTheDocument()
  expect(within(row).getByText('atlas.test')).toBeInTheDocument()
  expect(within(row).getByText('4')).toBeInTheDocument()
  expect(within(row).getByText('1')).toBeInTheDocument()
})

test('says when there are no organizations yet', async () => {
  stubApi({})
  renderPage()
  expect(
    await screen.findByText('No organizations yet. Add the companies you work with.'),
  ).toBeInTheDocument()
})

test('shows an error when the organizations cannot load', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({ detail: 'Down' }) }),
    ),
  )
  renderPage()
  expect(await screen.findByText('Down')).toBeInTheDocument()
})

test('searching narrows the list until the search is cleared', async () => {
  stubApi({ '/api/organizations': [atlas, northwind] })
  renderPage()
  await screen.findByText('Atlas Freight')
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search organizations' }), 'zzz')
  expect(screen.queryByText('Atlas Freight')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(screen.getByText('Atlas Freight')).toBeInTheDocument()
  expect(screen.getByText('Northwind')).toBeInTheDocument()
})

test('opening a row goes to the organization', async () => {
  stubApi({ '/api/organizations': [atlas] })
  renderPage()
  await userEvent.click(await screen.findByText('Atlas Freight'))
  expect(screen.getByText('Organization page')).toBeInTheDocument()
})

test('Add organization opens an empty form', async () => {
  stubApi({ '/api/organizations': [atlas] })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))
  const dialog = screen.getByRole('dialog', { name: 'Add organization' })
  expect(within(dialog).getByLabelText(/Name/)).toHaveValue('')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('Edit opens the form with the organization', async () => {
  stubApi({ '/api/organizations': [atlas] })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit Atlas Freight' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit organization' })
  expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Atlas Freight')
})

test('Delete asks before deleting the organization', async () => {
  stubApi({
    '/api/organizations': [atlas],
    '/api/organizations/2/delete-impact': { contacts: 0, deals: 0, activities: 0 },
  })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Atlas Freight' }))
  expect(screen.getByRole('dialog', { name: 'Delete Atlas Freight?' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
