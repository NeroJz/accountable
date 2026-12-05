import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { renderWithApp, stubFetch } from '../../test-utils'
import { DashboardPage } from './DashboardPage'
import { sampleDashboard } from './sampleDashboard'

afterEach(() => vi.unstubAllGlobals())

test('shows the date and every panel once the figures load', async () => {
  stubFetch(sampleDashboard())
  renderWithApp(<DashboardPage />)
  expect(await screen.findByText('Saturday 5 Dec 2026')).toBeInTheDocument()
  for (const name of [
    'Revenue won',
    'Open pipeline',
    'Deals won and lost',
    'Sales funnel',
    'Today, 5 Dec',
  ]) {
    expect(screen.getByRole('heading', { name })).toBeInTheDocument()
  }
  expect(screen.getByRole('region', { name: 'Headline figures' })).toBeInTheDocument()
})

test('shows the error when the figures fail to load', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ detail: 'Database unavailable' }),
    }),
  )
  renderWithApp(<DashboardPage />)
  expect(await screen.findByText('Database unavailable')).toBeInTheDocument()
  expect(screen.queryByRole('heading', { name: 'Revenue won' })).not.toBeInTheDocument()
})

test('Add deal opens the deal form', async () => {
  const dashboard = sampleDashboard()
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(url === '/api/dashboard' ? dashboard : []),
      }),
    ),
  )
  renderWithApp(<DashboardPage />)
  await userEvent.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(screen.getByRole('dialog', { name: 'Add deal' })).toBeInTheDocument()
})
