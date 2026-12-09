import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, test, vi } from 'vitest'
import type { Contact } from './api'
import { ContactsPage } from './ContactsPage'

afterEach(() => vi.unstubAllGlobals())

const ann: Contact = {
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
}
const bo: Contact = {
  ...ann,
  id: 4,
  name: 'Bo Chen',
  organization_id: null,
  organization_name: null,
  status: 'lead',
}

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
      <MemoryRouter initialEntries={['/contacts']}>
        <Routes>
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/contacts/:id" element={<p>Contact page</p>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

test('lists contacts with their organization and status', async () => {
  stubApi({ '/api/contacts': [ann, bo] })
  renderPage()
  const annRow = (await screen.findByText('Ann Lee')).closest('tr')!
  expect(within(annRow).getByText('Atlas Freight')).toBeInTheDocument()
  expect(within(annRow).getByText('Customer')).toBeInTheDocument()
  const boRow = screen.getByText('Bo Chen').closest('tr')!
  expect(within(boRow).getByText('No organization')).toBeInTheDocument()
  expect(within(boRow).getByText('Lead')).toBeInTheDocument()
})

test('says when there are no contacts yet', async () => {
  stubApi({})
  renderPage()
  expect(
    await screen.findByText('No contacts yet. Add the people you deal with.'),
  ).toBeInTheDocument()
})

test('filters by status', async () => {
  const fetchMock = stubApi({ '/api/contacts': [ann, bo] })
  renderPage()
  await screen.findByText('Ann Lee')
  await userEvent.click(screen.getByRole('radio', { name: 'Qualified' }))
  expect(await screen.findByText('No contacts with the qualified status.')).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/contacts?status=qualified', expect.anything())
})

test('shows an error when the contacts cannot load', async () => {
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
  stubApi({ '/api/contacts': [ann, bo] })
  renderPage()
  await screen.findByText('Ann Lee')
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search contacts' }), 'zzz')
  expect(screen.queryByText('Ann Lee')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(screen.getByText('Ann Lee')).toBeInTheDocument()
  expect(screen.getByText('Bo Chen')).toBeInTheDocument()
})

test('opening a row goes to the contact', async () => {
  stubApi({ '/api/contacts': [ann] })
  renderPage()
  await userEvent.click(await screen.findByText('Ann Lee'))
  expect(screen.getByText('Contact page')).toBeInTheDocument()
})

test('Add contact opens an empty form', async () => {
  stubApi({ '/api/contacts': [ann] })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }))
  const dialog = screen.getByRole('dialog', { name: 'Add contact' })
  expect(within(dialog).getByLabelText(/Name/)).toHaveValue('')
  await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('Edit opens the form with the contact', async () => {
  stubApi({ '/api/contacts': [ann] })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Edit Ann Lee' }))
  const dialog = screen.getByRole('dialog', { name: 'Edit contact' })
  expect(within(dialog).getByLabelText(/Name/)).toHaveValue('Ann Lee')
})

test('Delete asks before deleting the contact', async () => {
  stubApi({ '/api/contacts': [ann], '/api/contacts/3/delete-impact': { deals: 0, activities: 0 } })
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Delete Ann Lee' }))
  expect(screen.getByRole('dialog', { name: 'Delete Ann Lee?' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})
