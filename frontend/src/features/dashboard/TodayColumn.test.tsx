import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import type { Activity } from '../activities/api'
import { sampleActivity } from '../activities/sampleActivity'
import { sampleDashboard } from './sampleDashboard'
import { TodayColumn } from './TodayColumn'

afterEach(() => vi.unstubAllGlobals())

const stageChange = (values: Partial<Activity>): Activity =>
  sampleActivity({
    type: 'stage_change',
    description: 'Moved from Proposal to Won',
    deal_id: 9,
    deal_name: 'Fleet rollout',
    from_stage: 'proposal',
    to_stage: 'won',
    ...values,
  })

const followUp = (values: Partial<Activity>): Activity =>
  sampleActivity({ description: 'Call back', follow_up_date: '2026-12-08', ...values })

test('a stage change links to its deal', () => {
  renderWithApp(<TodayColumn data={sampleDashboard({ recent: [stageChange({})] })} />)
  expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9')
})

test('a stage change of a deleted deal links to its contact', () => {
  renderWithApp(
    <TodayColumn
      data={sampleDashboard({ recent: [stageChange({ deal_id: null, deal_name: null })] })}
    />,
  )
  expect(screen.getByRole('link', { name: 'Ann Lee' })).toHaveAttribute('href', '/contacts/3')
  expect(document.querySelector('a[href="/deals/null"]')).toBeNull()
})

test('a note shows its description, record and time', () => {
  const recent = [
    sampleActivity({ id: 1, description: 'Sent the proposal' }),
    sampleActivity({ id: 2, description: 'Orphan note', contact_id: null, contact_name: null }),
  ]
  renderWithApp(<TodayColumn data={sampleDashboard({ recent })} />)
  expect(screen.getByText('Latest 2')).toBeInTheDocument()
  expect(screen.getByText('Sent the proposal')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ann Lee' })).toHaveAttribute('href', '/contacts/3')
  expect(screen.getByText('Orphan note')).toBeInTheDocument()
  expect(screen.getAllByText('1 Dec 2026, 10:00')).toHaveLength(2)
})

test('follow-ups and recent activity show who added each (U11)', () => {
  const data = sampleDashboard({
    follow_ups: { overdue: [], upcoming: [followUp({ created_by: 'sam@example.com' })] },
    recent: [
      sampleActivity({ created_by: 'Sample data' }),
      stageChange({ created_by: 'jo@example.com' }),
    ],
  })
  renderWithApp(<TodayColumn data={data} />)
  expect(screen.getByText('Added by sam@example.com')).toBeInTheDocument()
  expect(screen.getByText('Added by Sample data')).toBeInTheDocument()
  expect(screen.getByText('Added by jo@example.com')).toBeInTheDocument()
})

test('says when there is nothing to do and nothing logged', () => {
  renderWithApp(<TodayColumn data={sampleDashboard()} />)
  expect(screen.getByText('Nothing overdue.')).toBeInTheDocument()
  expect(screen.getByText('No follow-ups due. Log one from a contact or deal.')).toBeInTheDocument()
  expect(screen.getByText('Nothing logged yet.')).toBeInTheDocument()
})

test('lists overdue and upcoming follow-ups with their dates', () => {
  const follow_ups = {
    overdue: [followUp({ id: 1, description: 'Chase invoice', follow_up_date: '2026-12-01' })],
    upcoming: [followUp({ id: 2, deal_id: 9, deal_name: 'Fleet rollout' })],
  }
  renderWithApp(<TodayColumn data={sampleDashboard({ follow_ups })} />)
  expect(screen.getByText('Chase invoice')).toBeInTheDocument()
  expect(screen.getByText('1 Dec')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9')
  expect(screen.getByText('8 Dec')).toBeInTheDocument()
})

test('ticking a follow-up marks it done', async () => {
  const fetchMock = stubFetch()
  const follow_ups = { overdue: [], upcoming: [followUp({ id: 5 })] }
  renderWithApp(<TodayColumn data={sampleDashboard({ follow_ups })} />)
  const box = screen.getByRole('checkbox', { name: 'Mark done: Call back' })
  await userEvent.click(box)
  expect(box).toBeChecked()
  expect(box).toBeDisabled()
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe('/api/activities/5')
  expect(init).toMatchObject({ method: 'PATCH', body: JSON.stringify({ done: true }) })
})

test('a follow-up is unticked again if saving fails', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.resolve({}) }),
  )
  const follow_ups = { overdue: [followUp({ id: 5 })], upcoming: [] }
  renderWithApp(<TodayColumn data={sampleDashboard({ follow_ups })} />)
  const box = screen.getByRole('checkbox', { name: 'Mark done: Call back' })
  await userEvent.click(box)
  await waitFor(() => expect(box).not.toBeChecked())
  expect(box).toBeEnabled()
})
