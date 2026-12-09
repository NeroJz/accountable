import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { fakeAuth } from '../../test-supabase'
import { UserMenu } from './UserMenu'

beforeEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

async function openMenu() {
  render(<UserMenu email="jane.doe@example.com" />)
  await userEvent.click(screen.getByRole('button', { name: 'User menu' }))
}

test('the button shows the initials (U7, U9)', () => {
  render(<UserMenu email="jane.doe@example.com" />)
  expect(screen.getByRole('button', { name: 'User menu' })).toHaveTextContent('JD')
})

test('the menu shows the email, three theme choices and Sign out', async () => {
  await openMenu()
  expect(screen.getByText('jane.doe@example.com')).toBeInTheDocument()
  expect(screen.getAllByRole('menuitemradio').map((item) => item.textContent?.trim())).toEqual([
    'Light',
    'Dark',
    'System',
  ])
  expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeInTheDocument()
})

test('a tick marks the theme in use, light by default', async () => {
  await openMenu()
  expect(screen.getByRole('menuitemradio', { name: 'Light' })).toBeChecked()
  expect(screen.getByRole('menuitemradio', { name: 'Dark' })).not.toBeChecked()
})

test('choosing a theme applies it at once and moves the tick', async () => {
  await openMenu()
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('accountable-theme')).toBe('dark')
  await userEvent.click(screen.getByRole('button', { name: 'User menu' }))
  expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked()
  await userEvent.click(screen.getByRole('menuitemradio', { name: 'System' }))
  expect(localStorage.getItem('accountable-theme')).toBe('system')
})

test('Sign out ends the session in this browser only (U8)', async () => {
  await openMenu()
  await userEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }))
  expect(fakeAuth.signOut).toHaveBeenCalledWith({ scope: 'local' })
})
