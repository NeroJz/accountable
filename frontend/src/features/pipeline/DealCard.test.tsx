import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import type { Deal } from '../deals/api'
import { DealCard } from './DealCard'

const deal: Deal = {
  id: 1,
  name: 'Patient portal',
  organization_id: 2,
  organization_name: 'Meridian Health',
  contact_id: null,
  contact_name: null,
  stage: 'qualified',
  value: 46000,
  probability: 25,
  close_date: '2027-04-08',
  position: 0,
  furthest_stage: 'qualified',
  created_at: '2026-11-01T09:00:00',
  created_by: 'jane.doe@example.com',
  expected_revenue: 11500,
  late: false,
}

test('a card shows name, organization, value, card date and probability', () => {
  const { container } = render(<DealCard deal={deal} />)
  expect(screen.getByRole('heading', { name: 'Patient portal' })).toBeInTheDocument()
  expect(screen.getByText('Meridian Health')).toBeInTheDocument()
  expect(screen.getByText('$46,000')).toBeInTheDocument()
  expect(screen.getByText("8 Apr '27")).toBeInTheDocument()
  expect(screen.getByRole('img', { name: '25% probability' })).toBeInTheDocument()
  expect(container.firstChild).not.toHaveClass('late')
})

test('a late card shows "Late · date" and the late style', () => {
  const { container } = render(
    <DealCard deal={{ ...deal, close_date: '2026-11-28', late: true }} />,
  )
  expect(screen.getByText('Late · 28 Nov')).toBeInTheDocument()
  expect(container.firstChild).toHaveClass('late')
})

test('a deal with no organization says so', () => {
  render(<DealCard deal={{ ...deal, organization_id: null, organization_name: null }} />)
  expect(screen.getByText('No organization')).toBeInTheDocument()
})
