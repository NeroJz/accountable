import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import { ActivityForm } from './ActivityForm'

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
  expect(body).toMatchObject({ type: 'call', description: 'Discussed pricing', deal_id: 7, contact_id: 3, follow_up_date: null })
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
  expect(sentBody(fetchMock).body).toMatchObject({ contact_id: 3, deal_id: null, follow_up_date: '2026-12-10' })
})
