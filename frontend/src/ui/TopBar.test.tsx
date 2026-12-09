import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { TopBar } from './TopBar'

test('lays out search at the left and the menu at the right', () => {
  render(<TopBar search={<input aria-label="search" />} menu={<button type="button">JD</button>} />)
  const bar = screen.getByRole('banner')
  const [left, right] = Array.from(bar.children)
  expect(left).toContainElement(screen.getByLabelText('search'))
  expect(right).toContainElement(screen.getByRole('button', { name: 'JD' }))
})

test('is empty when given nothing', () => {
  render(<TopBar />)
  expect(screen.getByRole('banner')).toHaveTextContent('')
})
