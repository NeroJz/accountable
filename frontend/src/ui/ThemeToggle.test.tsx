import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

test('in light it shows the moon, "Dark" and the name "Dark mode"', () => {
  const { container } = render(<ThemeToggle />)
  const button = screen.getByRole('button', { name: 'Dark mode' })
  expect(button).toHaveTextContent('Dark')
  expect(button).toHaveAttribute('title', 'Dark mode')
  expect(container.querySelector('.lucide-moon')).toBeInTheDocument()
})

test('in dark it shows the sun, "Light" and the name "Light mode"', () => {
  localStorage.setItem('accountable-theme', 'dark')
  const { container } = render(<ThemeToggle />)
  const button = screen.getByRole('button', { name: 'Light mode' })
  expect(button).toHaveTextContent('Light')
  expect(container.querySelector('.lucide-sun')).toBeInTheDocument()
})

test('a click flips the page mode, the stored value and the label', async () => {
  render(<ThemeToggle />)
  await userEvent.click(screen.getByRole('button', { name: 'Dark mode' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('accountable-theme')).toBe('dark')
  await userEvent.click(screen.getByRole('button', { name: 'Light mode' }))
  expect(document.documentElement.dataset.theme).toBe('light')
  expect(screen.getByRole('button', { name: 'Dark mode' })).toHaveTextContent('Dark')
})
