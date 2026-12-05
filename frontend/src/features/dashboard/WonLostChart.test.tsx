import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { sampleDashboard } from './sampleDashboard'
import { WonLostChart } from './WonLostChart'

const months = [
  { month: '2026-11', revenue: 26000, won: 4, lost: 1 },
  { month: '2026-12', revenue: 9000, won: 1, lost: 2 },
]

test('stepping through months with the keyboard shows deals won and lost', async () => {
  render(<WonLostChart data={sampleDashboard({ months })} />)
  await userEvent.click(screen.getByRole('application'))
  await userEvent.keyboard('{ArrowRight}')
  const tooltip = (await screen.findByText('December 2026')).parentElement
  expect(tooltip).toHaveTextContent('December 2026Won1Lost2')
})
