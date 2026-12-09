import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Activity } from './api'
import { sampleActivity } from './sampleActivity'
import { Timeline } from './Timeline'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const contactContext = { kind: 'contact' as const, id: 3 }
const dealContext = { kind: 'deal' as const, id: 9, contactId: 3, contactName: 'Ann Lee' }

const entry = (values: Partial<Activity>): Activity =>
  sampleActivity({
    type: 'call',
    description: 'Discussed pricing',
    deal_id: 9,
    deal_name: 'Fleet rollout',
    ...values,
  })

function failFetch() {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.resolve({}) }),
  )
}

test('an empty timeline invites logging the first activity', async () => {
  renderWithApp(<Timeline entries={[]} context={contactContext} />)
  expect(screen.getByText(/Nothing logged yet/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(screen.getByRole('dialog', { name: 'Log activity' })).toBeInTheDocument()
})

test('on a contact, an entry links to its deal', () => {
  renderWithApp(<Timeline entries={[entry({})]} context={contactContext} />)
  expect(screen.getByText('Discussed pricing')).toBeInTheDocument()
  expect(screen.getByText('1 Dec 2026, 10:00')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9')
  expect(screen.queryByRole('link', { name: 'Ann Lee' })).not.toBeInTheDocument()
})

test('each entry shows who added it (U11)', () => {
  renderWithApp(
    <Timeline
      entries={[entry({ id: 1 }), entry({ id: 2, created_by: 'Sample data' })]}
      context={contactContext}
    />,
  )
  expect(screen.getByText(/Added by jane.doe@example.com/)).toBeInTheDocument()
  expect(screen.getByText(/Added by Sample data/)).toBeInTheDocument()
})

test('on a deal, an entry links to its contact', () => {
  renderWithApp(<Timeline entries={[entry({})]} context={dealContext} />)
  expect(screen.getByRole('link', { name: 'Ann Lee' })).toHaveAttribute('href', '/contacts/3')
  expect(screen.queryByRole('link', { name: 'Fleet rollout' })).not.toBeInTheDocument()
})

test('a stage change shows both stages and cannot be edited', () => {
  const change = entry({ type: 'stage_change', from_stage: 'proposal', to_stage: 'won' })
  renderWithApp(<Timeline entries={[change]} context={dealContext} />)
  expect(screen.getByText('Proposal')).toBeInTheDocument()
  expect(screen.getByText('Won')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Edit activity/ })).not.toBeInTheDocument()
})

test('a follow-up past its date is overdue until done', () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-05T12:00:00') })
  renderWithApp(
    <Timeline
      entries={[
        entry({ id: 1, follow_up_date: '2026-12-01' }),
        entry({ id: 2, follow_up_date: '2026-12-02', done: true }),
        entry({ id: 3, follow_up_date: '2026-12-10' }),
      ]}
      context={dealContext}
    />,
  )
  const [overdue, done, upcoming] = screen.getAllByRole('checkbox')
  expect(overdue.parentElement).toHaveTextContent('Follow up by 1 Dec 2026 · Overdue')
  expect(done.parentElement).toHaveTextContent('Follow up by 2 Dec 2026 · Done')
  expect(upcoming.parentElement).toHaveTextContent(/^Follow up by 10 Dec 2026$/)
})

test('ticking a follow-up saves it as done', async () => {
  const fetchMock = stubFetch()
  renderWithApp(
    <Timeline entries={[entry({ id: 4, follow_up_date: '2026-12-10' })]} context={dealContext} />,
  )
  await userEvent.click(screen.getByRole('checkbox'))
  expect(screen.getByRole('checkbox')).toBeChecked()
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe('/api/activities/4')
  expect(init).toMatchObject({ method: 'PATCH', body: JSON.stringify({ done: true }) })
})

test('a follow-up goes back if saving fails', async () => {
  failFetch()
  renderWithApp(
    <Timeline
      entries={[entry({ follow_up_date: '2026-12-10', done: true })]}
      context={dealContext}
    />,
  )
  await userEvent.click(screen.getByRole('checkbox'))
  await waitFor(() => expect(screen.getByRole('checkbox')).toBeChecked())
})

test('Edit opens the activity in the form', async () => {
  renderWithApp(<Timeline entries={[entry({})]} context={dealContext} />)
  await userEvent.click(screen.getByRole('button', { name: 'Edit activity: Discussed pricing' }))
  expect(screen.getByRole('dialog', { name: 'Edit activity' })).toBeInTheDocument()
  expect(screen.getByLabelText(/Description/)).toHaveValue('Discussed pricing')
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('Delete asks first, then removes the activity', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<Timeline entries={[entry({ id: 6 })]} context={dealContext} />)
  await userEvent.click(screen.getByRole('button', { name: 'Delete activity: Discussed pricing' }))
  expect(
    screen.getByText('"Discussed pricing" will be removed from every timeline.'),
  ).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/activities/6',
    expect.objectContaining({ method: 'DELETE' }),
  )
})

test('Delete can be cancelled', async () => {
  const fetchMock = stubFetch()
  renderWithApp(<Timeline entries={[entry({})]} context={dealContext} />)
  await userEvent.click(screen.getByRole('button', { name: 'Delete activity: Discussed pricing' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})
