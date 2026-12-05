import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { Money } from './Money'

test('shows whole dollars, or the short form when asked', () => {
  render(
    <>
      <Money value={48000} />
      <Money value={2460000} short />
    </>,
  )
  expect(screen.getByText('$48,000')).toBeInTheDocument()
  expect(screen.getByText('$2.46M')).toBeInTheDocument()
})
