import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { renderWithApp } from '../../test-utils'
import type { Activity } from '../activities/api'
import type { Dashboard } from './api'
import { TodayColumn } from './TodayColumn'

const stageChange = (values: Partial<Activity>): Activity => ({
  id: 1, type: 'stage_change', description: 'Moved from Proposal to Won', occurred_at: '2026-12-01T10:00:00',
  contact_id: 3, contact_name: 'Ann Lee', deal_id: 9, deal_name: 'Fleet rollout', follow_up_date: null, done: false,
  from_stage: 'proposal', to_stage: 'won', ...values,
})

function dashboard(recent: Activity[]): Dashboard {
  return {
    today: '2026-12-05',
    headline: { open_count: 0, open_value: 0, expected_revenue: 0, revenue_this_month: 0, revenue_last_month_to_date: 0, won_this_month: 0, lost_this_month: 0, won_last_month: 0 },
    open_stages: [], months: [], revenue_12_months: 0, funnel: [],
    follow_ups: { overdue: [], upcoming: [] },
    recent,
  }
}

test('a stage change links to its deal', () => {
  renderWithApp(<TodayColumn data={dashboard([stageChange({})])} />)
  expect(screen.getByRole('link', { name: 'Fleet rollout' })).toHaveAttribute('href', '/deals/9')
})

test('a stage change of a deleted deal links to its contact', () => {
  renderWithApp(<TodayColumn data={dashboard([stageChange({ deal_id: null, deal_name: null })])} />)
  expect(screen.getByRole('link', { name: 'Ann Lee' })).toHaveAttribute('href', '/contacts/3')
  expect(document.querySelector('a[href="/deals/null"]')).toBeNull()
})
