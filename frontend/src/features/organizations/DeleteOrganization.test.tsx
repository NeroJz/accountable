import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Organization } from './api'
import { DeleteOrganization } from './DeleteOrganization'

afterEach(() => vi.unstubAllGlobals())

const atlas: Organization = {
  id: 2,
  name: 'Atlas Freight',
  website: null,
  industry: null,
  notes: null,
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
}

test('renders nothing without an organization', () => {
  const fetchMock = stubFetch()
  renderWithApp(<DeleteOrganization organization={null} onClose={vi.fn()} />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('says the linked contacts and deals will be kept', async () => {
  stubFetch({ contacts: 4, deals: 1, activities: 0 })
  renderWithApp(<DeleteOrganization organization={atlas} onClose={vi.fn()} />)
  expect(
    await screen.findByText(
      "Atlas Freight has 4 contacts and 1 deal. They'll be kept, without an organization.",
    ),
  ).toBeInTheDocument()
})

test('leaves out what is not linked', async () => {
  stubFetch({ contacts: 0, deals: 2, activities: 0 })
  renderWithApp(<DeleteOrganization organization={atlas} onClose={vi.fn()} />)
  expect(
    await screen.findByText("Atlas Freight has 2 deals. They'll be kept, without an organization."),
  ).toBeInTheDocument()
})

test('says when nothing is linked', async () => {
  stubFetch({ contacts: 0, deals: 0, activities: 0 })
  renderWithApp(<DeleteOrganization organization={atlas} onClose={vi.fn()} />)
  expect(await screen.findByText('Atlas Freight has no contacts or deals.')).toBeInTheDocument()
})

test('deleting closes the dialog and reports the deletion', async () => {
  const fetchMock = stubFetch({ contacts: 0, deals: 0, activities: 0 })
  const onClose = vi.fn()
  const onDeleted = vi.fn()
  renderWithApp(<DeleteOrganization organization={atlas} onClose={onClose} onDeleted={onDeleted} />)
  await screen.findByText(/no contacts or deals/)
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(onDeleted).toHaveBeenCalled())
  expect(onClose).toHaveBeenCalled()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/organizations/2',
    expect.objectContaining({ method: 'DELETE' }),
  )
})

test('Cancel closes without deleting', async () => {
  const fetchMock = stubFetch({ contacts: 0, deals: 0, activities: 0 })
  const onClose = vi.fn()
  renderWithApp(<DeleteOrganization organization={atlas} onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onClose).toHaveBeenCalled()
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
})
