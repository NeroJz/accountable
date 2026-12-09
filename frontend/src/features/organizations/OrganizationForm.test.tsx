import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Organization } from './api'
import { OrganizationForm } from './OrganizationForm'

afterEach(() => vi.unstubAllGlobals())

const atlas: Organization = {
  id: 2,
  name: 'Atlas Freight',
  website: 'atlas.test',
  industry: 'Logistics',
  notes: null,
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
}

function sentRequest(fetchMock: ReturnType<typeof stubFetch>) {
  const [url, init] = fetchMock.mock.calls[0]
  return { url, method: init.method, body: JSON.parse(init.body) }
}

test('a name is required', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<OrganizationForm open onOpenChange={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a name')
  expect(fetchMock).not.toHaveBeenCalled()

  await userEvent.type(screen.getByLabelText(/Name/), 'A')
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('adds an organization with what was entered', async () => {
  const fetchMock = stubFetch()
  const onOpenChange = vi.fn()
  renderWithApp(<OrganizationForm open onOpenChange={onOpenChange} />)
  expect(screen.getByRole('heading', { name: 'Add organization' })).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText(/Name/), 'Northwind')
  await userEvent.type(screen.getByLabelText('Website'), 'northwind.test')
  await userEvent.type(screen.getByLabelText('Industry'), 'Retail')
  await userEvent.type(screen.getByLabelText('Notes'), 'Met at expo')
  await userEvent.click(screen.getByRole('button', { name: 'Add organization' }))

  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  expect(sentRequest(fetchMock)).toEqual({
    url: '/api/organizations',
    method: 'POST',
    body: {
      name: 'Northwind',
      website: 'northwind.test',
      industry: 'Retail',
      notes: 'Met at expo',
    },
  })
})

test('an edit starts from the organization and saves changes', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<OrganizationForm open onOpenChange={vi.fn()} organization={atlas} />)
  expect(screen.getByRole('heading', { name: 'Edit organization' })).toBeInTheDocument()
  expect(screen.getByLabelText(/Name/)).toHaveValue('Atlas Freight')
  expect(screen.getByLabelText('Notes')).toHaveValue('')
  await userEvent.clear(screen.getByLabelText('Industry'))
  await userEvent.type(screen.getByLabelText('Industry'), 'Shipping')
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  expect(sentRequest(fetchMock)).toMatchObject({
    url: '/api/organizations/2',
    method: 'PATCH',
    body: { name: 'Atlas Freight', website: 'atlas.test', industry: 'Shipping', notes: '' },
  })
})

test('a failed save shows the reason and keeps the form open', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() =>
      Promise.resolve({
        ok: false,
        status: 409,
        json: () => Promise.resolve({ detail: 'Name already used' }),
      }),
    ),
  )
  const onOpenChange = vi.fn()
  renderWithApp(<OrganizationForm open onOpenChange={onOpenChange} organization={atlas} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  expect(await screen.findByText('Name already used')).toBeInTheDocument()
  expect(onOpenChange).not.toHaveBeenCalled()
})

test('Cancel closes the form', async () => {
  stubFetch()
  const onOpenChange = vi.fn()
  renderWithApp(<OrganizationForm open onOpenChange={onOpenChange} />)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onOpenChange).toHaveBeenCalledWith(false)
})
