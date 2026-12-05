import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { PipelineDonut } from './PipelineDonut'
import { sampleDashboard } from './sampleDashboard'

const data = sampleDashboard({
  headline: { ...sampleDashboard().headline, open_value: 40000, expected_revenue: 8500 },
  open_stages: [
    { stage: 'new', count: 2, value: 10000, expected_revenue: 1000 },
    { stage: 'proposal', count: 1, value: 30000, expected_revenue: 15000 },
  ],
})

test('the centre shows open value and expected revenue', () => {
  render(<PipelineDonut data={data} />)
  expect(screen.getByText('$40k')).toBeInTheDocument()
  expect(screen.getByText('$8.5k exp.')).toBeInTheDocument()
})

test('the legend lists each stage with count, value and expected revenue', () => {
  render(<PipelineDonut data={data} />)
  const items = screen.getAllByRole('listitem')
  expect(items).toHaveLength(2)
  expect(items[1]).toHaveTextContent('Proposal 1$30,000Expected $15,000')
})

test('hovering a slice names its stage and value', async () => {
  const { container } = render(<PipelineDonut data={data} />)
  await userEvent.hover(container.querySelector('.recharts-pie-sector path')!)
  const tooltip = container.querySelector('.chart-tooltip') as HTMLElement
  expect(within(tooltip).getByText('New')).toBeInTheDocument()
  expect(within(tooltip).getByText('$10,000')).toBeInTheDocument()
})
