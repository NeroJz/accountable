import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import { ActivityForm } from './ActivityForm'
import { sampleActivity } from './sampleActivity'

afterEach(() => vi.unstubAllGlobals())

const dealContext = { kind: 'deal' as const, id: 7, contactId: 3, contactName: 'Ann Lee' }

function sentBody(fetchMock: ReturnType<typeof stubFetch>) {
  const [url, init] = fetchMock.mock.calls[0]
  return { url, body: JSON.parse(init.body) }
}

test('a description is required', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<ActivityForm open onOpenChange={vi.fn()} context={dealContext} />)
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(screen.getByText('Enter a description')).toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('logged from a deal, the main contact is ticked and linked', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<ActivityForm open onOpenChange={vi.fn()} context={dealContext} />)
  expect(screen.getByRole('checkbox', { name: 'Also link to Ann Lee' })).toBeChecked()
  await userEvent.click(screen.getByRole('radio', { name: 'Call' }))
  await userEvent.type(screen.getByLabelText(/Description/), 'Discussed pricing')
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  const { url, body } = sentBody(fetchMock)
  expect(url).toBe('/api/activities')
  expect(body).toMatchObject({
    type: 'call',
    description: 'Discussed pricing',
    deal_id: 7,
    contact_id: 3,
    follow_up_date: null,
  })
})

test('the main contact can be unticked', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<ActivityForm open onOpenChange={vi.fn()} context={dealContext} />)
  await userEvent.click(screen.getByRole('checkbox', { name: 'Also link to Ann Lee' }))
  await userEvent.type(screen.getByLabelText(/Description/), 'Internal note')
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  expect(sentBody(fetchMock).body).toMatchObject({ deal_id: 7, contact_id: null })
})

test('logged from a contact, it links only the contact', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<ActivityForm open onOpenChange={vi.fn()} context={{ kind: 'contact', id: 3 }} />)
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  await userEvent.type(screen.getByLabelText(/Description/), 'Met at expo')
  await userEvent.type(screen.getByLabelText('Follow-up date'), '2026-12-10')
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  expect(sentBody(fetchMock).body).toMatchObject({
    contact_id: 3,
    deal_id: null,
    follow_up_date: '2026-12-10',
  })
})

test('editing saves the changes without relinking', async () => {
  const fetchMock = stubFetch()
  const onOpenChange = vi.fn()
  const activity = sampleActivity({
    id: 12,
    type: 'email',
    description: 'Sent terms',
    follow_up_date: '2026-12-09',
  })
  renderWithApp(
    <ActivityForm open onOpenChange={onOpenChange} context={dealContext} activity={activity} />,
  )
  expect(screen.getByRole('dialog', { name: 'Edit activity' })).toBeInTheDocument()
  expect(screen.getByRole('radio', { name: 'Email' })).toBeChecked()
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  await userEvent.clear(screen.getByLabelText('Follow-up date'))
  fireEvent.change(screen.getByLabelText('When it happened'), {
    target: { value: '2026-12-02T09:30' },
  })
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
  const { url, body } = sentBody(fetchMock)
  expect(url).toBe('/api/activities/12')
  expect(body).toEqual({
    type: 'email',
    description: 'Sent terms',
    occurred_at: '2026-12-02T09:30',
    follow_up_date: null,
  })
})

test('a failed save shows the error and keeps the form open', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.resolve({ detail: 'Description is too long' }),
    }),
  )
  const onOpenChange = vi.fn()
  renderWithApp(<ActivityForm open onOpenChange={onOpenChange} context={dealContext} />)
  await userEvent.type(screen.getByLabelText(/Description/), 'Long note')
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(await screen.findByText('Description is too long')).toBeInTheDocument()
  expect(onOpenChange).not.toHaveBeenCalled()
})

test('Cancel closes without saving', async () => {
  const fetchMock = stubFetch()
  const onOpenChange = vi.fn()
  renderWithApp(<ActivityForm open onOpenChange={onOpenChange} context={dealContext} />)
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(onOpenChange).toHaveBeenCalledWith(false)
  expect(fetchMock).not.toHaveBeenCalled()
})
