import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import { fakeAuth, sessionFor, setSession } from './test-supabase'
import { renderWithApp } from './test-utils'

const me = { email: 'tester@example.com', timezone: 'Asia/Kuala_Lumpur', today: '2026-12-05' }

// /me answers; other data never arrives, so each page shows only its frame.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      url === '/api/me'
        ? Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(me) })
        : new Promise(() => {}),
    ),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('opens on the dashboard with the section rail and top bar', async () => {
  renderWithApp(<App />)
  expect(await screen.findByRole('heading', { level: 1, name: /Dashboard/ })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('banner')).toBeInTheDocument()
})

test.each([
  ['Pipeline', 'Pipeline'],
  ['Deals', 'Deals'],
  ['Contacts', 'Contacts'],
  ['Orgs', 'Organizations'],
])('the %s rail item opens its page', async (item, heading) => {
  renderWithApp(<App />)
  await userEvent.click(await screen.findByRole('link', { name: item }))
  expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: item })).toHaveAttribute('aria-current', 'page')
})

test('signed out, the sign-in screen shows and no rail or top bar (U1)', async () => {
  fakeAuth.session = null
  renderWithApp(<App />)
  expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  expect(fetch).not.toHaveBeenCalled()
})

test('signing in shows the address that was opened (U1)', async () => {
  fakeAuth.session = null
  renderWithApp(<App />, '/deals')
  await screen.findByRole('heading', { level: 1, name: 'Sign in' })
  await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
  await userEvent.type(screen.getByLabelText('Password'), 'secret')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Deals' })).toBeInTheDocument()
})

test('losing the session returns to the sign-in screen', async () => {
  renderWithApp(<App />)
  await screen.findByRole('heading', { level: 1, name: /Dashboard/ })
  setSession(null)
  expect(await screen.findByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
  setSession(sessionFor('ann@example.com'))
  expect(await screen.findByRole('heading', { level: 1, name: /Dashboard/ })).toBeInTheDocument()
})

test('a failure to load the user is shown, not a blank page', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ detail: 'Database down' }),
    }),
  )
  renderWithApp(<App />)
  expect(await screen.findByText('Database down')).toBeInTheDocument()
})
