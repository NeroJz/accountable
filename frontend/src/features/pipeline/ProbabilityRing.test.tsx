import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ProbabilityRing } from './ProbabilityRing'

test('the ring shows the probability, filled to match', () => {
  const { container } = render(<ProbabilityRing probability={25} color="#FFC145" />)
  expect(screen.getByRole('img', { name: '25% probability' })).toHaveTextContent('25')
  const arc = container.querySelectorAll('circle')[1]
  const [filled, total] = arc.getAttribute('stroke-dasharray')!.split(' ').map(Number)
  expect(filled / total).toBeCloseTo(0.25)
  expect(arc).toHaveAttribute('stroke', '#FFC145')
})
