import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Contact } from './api'
import { ContactForm } from './ContactForm'

afterEach(() => vi.unstubAllGlobals())

const contact: Contact = {
  id: 3,
  name: 'Ann Lee',
  email: 'ann@atlas.test',
  phone: '555-0100',
  job_title: 'Buyer',
  organization_id: null,
  organization_name: null,
  status: 'qualified',
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
}

const organizations = [
  { id: 2, name: 'Atlas Freight', industry: 'Logistics', contact_count: 1, deal_count: 0 },
]

function sentRequest(fetchMock: ReturnType<typeof stubFetch>, method: string) {
  const [url, init] = fetchMock.mock.calls.find(([, init]) => init?.method === method)!
  return { url, body: JSON.parse(init.body) }
}

async function submitted(fetchMock: ReturnType<typeof stubFetch>, method: string) {
  await waitFor(() =>
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === method)).toBe(true),
  )
  return sentRequest(fetchMock, method)
}

test('a name is required', async () => {
  const fetchMock = stubFetch([])
  renderWithApp(<ContactForm open onOpenChange={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false)

  await userEvent.type(screen.getByLabelText(/Name/), 'A')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('a new contact starts as a lead with no organization', async () => {
  const fetchMock = stubFetch(organizations)
  const onOpenChange = vi.fn()
  renderWithApp(<ContactForm open onOpenChange={onOpenChange} />)
  expect(screen.getByRole('heading', { name: 'Add contact' })).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText(/Name/), 'Bo Chen')
  await userEvent.type(screen.getByLabelText('Email'), 'bo@test.dev')
  await userEvent.type(screen.getByLabelText('Phone'), '555-0199')
  await userEvent.type(screen.getByLabelText('Job title'), 'CTO')
  await userEvent.click(screen.getByRole('button', { name: 'Add contact' }))

  const { url, body } = await submitted(fetchMock, 'POST')
  expect(url).toBe('/api/contacts')
  expect(body).toEqual({
    name: 'Bo Chen',
    email: 'bo@test.dev',
    phone: '555-0199',
    job_title: 'CTO',
    organization_id: null,
    status: 'lead',
  })
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
})

test('an edit starts from the contact and saves the chosen organization', async () => {
  const fetchMock = stubFetch(organizations)
  renderWithApp(<ContactForm open onOpenChange={vi.fn()} contact={contact} />)
  expect(screen.getByRole('heading', { name: 'Edit contact' })).toBeInTheDocument()
  expect(screen.getByLabelText(/Name/)).toHaveValue('Ann Lee')
  expect(screen.getByLabelText('Status')).toHaveTextContent('Qualified')

  await userEvent.click(screen.getByRole('combobox', { name: 'Organization' }))
  await userEvent.click(await screen.findByRole('option', { name: /Atlas Freight/ }))
  expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveTextContent('Atlas Freight')
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  const { url, body } = await submitted(fetchMock, 'PATCH')
  expect(url).toBe('/api/contacts/3')
  expect(body).toMatchObject({ name: 'Ann Lee', organization_id: 2, status: 'qualified' })
})

test('the status can be changed', async () => {
  const fetchMock = stubFetch([])
  renderWithApp(<ContactForm open onOpenChange={vi.fn()} contact={contact} />)
  await userEvent.click(screen.getByLabelText('Status'))
  await userEvent.click(await screen.findByRole('option', { name: 'Customer' }))
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  const { body } = await submitted(fetchMock, 'PATCH')
  expect(body).toMatchObject({ status: 'customer' })
})

test('a failed save shows the reason and keeps the form open', async () => {
  const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
    Promise.resolve(
      init?.method === 'PATCH'
        ? { ok: false, status: 409, json: () => Promise.resolve({ detail: 'Email in use' }) }
        : { ok: true, status: 200, json: () => Promise.resolve([]) },
    ),
  )
  vi.stubGlobal('fetch', fetchMock)
  const onOpenChange = vi.fn()
  renderWithApp(<ContactForm open onOpenChange={onOpenChange} contact={contact} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByText('Email in use')).toBeInTheDocument()
  expect(onOpenChange).not.toHaveBeenCalled()
})

test('Cancel closes the form', async () => {
  stubFetch([])
  const onOpenChange = vi.fn()
  renderWithApp(<ContactForm open onOpenChange={onOpenChange} />)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onOpenChange).toHaveBeenCalledWith(false)
})
