import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Contact } from './api'
import { DeleteContact } from './DeleteContact'

afterEach(() => vi.unstubAllGlobals())

const contact: Contact = {
  id: 3,
  name: 'Ann Lee',
  email: null,
  phone: null,
  job_title: null,
  organization_id: null,
  organization_name: null,
  status: 'lead',
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
}

test('renders nothing without a contact', () => {
  const fetchMock = stubFetch()
  renderWithApp(<DeleteContact contact={null} onClose={vi.fn()} />)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('says what happens to the deals and activities', async () => {
  stubFetch({ deals: 2, activities: 1 })
  renderWithApp(<DeleteContact contact={contact} onClose={vi.fn()} />)
  expect(
    await screen.findByText(
      "Ann Lee is the main contact on 2 deals. They'll be kept, without a main contact. " +
        '1 activity linked only to Ann Lee will be deleted.',
    ),
  ).toBeInTheDocument()
})

test('mentions only the activities when there are no deals', async () => {
  stubFetch({ deals: 0, activities: 3 })
  renderWithApp(<DeleteContact contact={contact} onClose={vi.fn()} />)
  expect(
    await screen.findByText('3 activities linked only to Ann Lee will be deleted.'),
  ).toBeInTheDocument()
})

test('says when nothing else is affected', async () => {
  stubFetch({ deals: 0, activities: 0 })
  renderWithApp(<DeleteContact contact={contact} onClose={vi.fn()} />)
  expect(
    await screen.findByText('Ann Lee has no deals or activities of their own.'),
  ).toBeInTheDocument()
})

test('deleting closes the dialog and reports the deletion', async () => {
  const fetchMock = stubFetch({ deals: 0, activities: 0 })
  const onClose = vi.fn()
  const onDeleted = vi.fn()
  renderWithApp(<DeleteContact contact={contact} onClose={onClose} onDeleted={onDeleted} />)
  await screen.findByText(/no deals or activities/)
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

  await waitFor(() => expect(onDeleted).toHaveBeenCalled())
  expect(onClose).toHaveBeenCalled()
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/contacts/3',
    expect.objectContaining({ method: 'DELETE' }),
  )
})

test('Cancel closes without deleting', async () => {
  const fetchMock = stubFetch({ deals: 0, activities: 0 })
  const onClose = vi.fn()
  renderWithApp(<DeleteContact contact={contact} onClose={onClose} />)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onClose).toHaveBeenCalled()
  expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
})
