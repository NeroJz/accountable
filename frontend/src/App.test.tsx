import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { renderWithApp } from './test-utils'

// Data never arrives, so each page shows only its frame; the pages test their own data.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('opens on the dashboard with the section rail', () => {
  renderWithApp(<App />)
  expect(screen.getByRole('heading', { level: 1, name: /Dashboard/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
})

test.each([
  ['Pipeline', 'Pipeline'],
  ['Deals', 'Deals'],
  ['Contacts', 'Contacts'],
  ['Orgs', 'Organizations'],
])('the %s rail item opens its page', async (item, heading) => {
  renderWithApp(<App />)
  await userEvent.click(screen.getByRole('link', { name: item }))
  expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: item })).toHaveAttribute('aria-current', 'page')
})
