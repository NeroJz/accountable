import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { SalesFunnel } from './SalesFunnel'
import { sampleDashboard } from './sampleDashboard'

const funnel = [
  { stage: 'new' as const, value: 80000 },
  { stage: 'qualified' as const, value: 40000 },
  { stage: 'won' as const, value: 10000 },
]

test('shows each stage’s value and its share of the stage before', () => {
  render(<SalesFunnel data={sampleDashboard({ funnel })} />)
  expect(screen.getByText('$80k')).toBeInTheDocument()
  expect(screen.getByText('$10k')).toBeInTheDocument()
  expect(screen.getByText('Every deal starts here')).toBeInTheDocument()
  expect(screen.getByText('50% of New')).toBeInTheDocument()
  expect(screen.getByText('25% of Qualified')).toBeInTheDocument()
})
