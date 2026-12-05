import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { RevenueChart } from './RevenueChart'
import { sampleDashboard } from './sampleDashboard'

const months = [
  { month: '2026-10', revenue: 4000, won: 1, lost: 0 },
  { month: '2026-11', revenue: 26000, won: 2, lost: 1 },
  { month: '2026-12', revenue: 9000, won: 1, lost: 2 },
]

test('shows the 12-month total and labels the best month', () => {
  render(<RevenueChart data={sampleDashboard({ months, revenue_12_months: 39000 })} />)
  expect(screen.getByText('$39,000')).toBeInTheDocument()
  expect(screen.getByText('$26k', { selector: '.peak-label' })).toBeInTheDocument()
})

test('labels no peak when nothing was won', () => {
  const quiet = months.map((m) => ({ ...m, revenue: 0 }))
  const { container } = render(<RevenueChart data={sampleDashboard({ months: quiet })} />)
  expect(container.querySelector('.peak-label')).toBeNull()
})

test('stepping through months with the keyboard shows each month’s revenue', async () => {
  render(<RevenueChart data={sampleDashboard({ months })} />)
  await userEvent.click(screen.getByRole('application'))
  await userEvent.keyboard('{ArrowRight}')
  const tooltip = await screen.findByText('November 2026')
  expect(within(tooltip.parentElement!).getByText('$26,000')).toBeInTheDocument()
})
