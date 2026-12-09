import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Dashboard } from './api'
import { HeadlineBand } from './HeadlineBand'
import { sampleDashboard } from './sampleDashboard'

function renderHeadline(headline: Partial<Dashboard['headline']>) {
  const data = sampleDashboard({
    open_stages: [
      { stage: 'new', count: 3, value: 10000, expected_revenue: 1000 },
      { stage: 'proposal', count: 1, value: 30000, expected_revenue: 9000 },
    ],
  })
  render(<HeadlineBand data={{ ...data, headline: { ...data.headline, ...headline } }} />)
}

test('shows the open pipeline, expected revenue and deals won', () => {
  renderHeadline({
    open_count: 4,
    open_value: 40000,
    expected_revenue: 10000,
    won_this_month: 3,
    lost_this_month: 1,
    won_last_month: 5,
  })
  expect(screen.getByText('Open pipeline · 4 deals')).toBeInTheDocument()
  expect(screen.getByText('$40,000')).toBeInTheDocument()
  expect(screen.getByText('25% of open value')).toBeInTheDocument()
  expect(screen.getByText('1 lost · 5 won in Nov')).toBeInTheDocument()
})

test('revenue above last month to date', () => {
  renderHeadline({ revenue_this_month: 15000, revenue_last_month_to_date: 10000 })
  expect(screen.getByText('Up 50% on Nov')).toBeInTheDocument()
})

test('revenue below last month to date', () => {
  renderHeadline({ revenue_this_month: 7500, revenue_last_month_to_date: 10000 })
  expect(screen.getByText('Down 25% on Nov')).toBeInTheDocument()
})

test('nothing won by this day last month', () => {
  renderHeadline({ revenue_this_month: 7500, revenue_last_month_to_date: 0 })
  expect(screen.getByText('Nothing won by this day in Nov')).toBeInTheDocument()
})
