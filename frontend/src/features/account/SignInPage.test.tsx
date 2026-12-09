import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test } from 'vitest'
import { fakeAuth } from '../../test-supabase'
import { renderWithApp } from '../../test-utils'
import { SignInPage } from './SignInPage'

async function fillAndSubmit(password = 'secret') {
  await userEvent.type(screen.getByLabelText('Email'), 'ann@example.com')
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('has a heading, email and password fields and a Sign in button (U1)', () => {
  renderWithApp(<SignInPage />)
  expect(screen.getByRole('heading', { level: 1, name: 'Sign in' })).toBeInTheDocument()
  expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
  expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
})

test('submitting signs in with what was typed', async () => {
  renderWithApp(<SignInPage />)
  await fillAndSubmit()
  expect(fakeAuth.signInWithPassword).toHaveBeenCalledWith({
    email: 'ann@example.com',
    password: 'secret',
  })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('a refusal says "Wrong email or password" (U3)', async () => {
  fakeAuth.signInWithPassword.mockResolvedValue({ error: { status: 400 } })
  renderWithApp(<SignInPage />)
  await fillAndSubmit('nope')
  expect(await screen.findByRole('alert')).toHaveTextContent('Wrong email or password')
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
})

test('an unreachable service says so, and a retry clears the message (U3)', async () => {
  fakeAuth.signInWithPassword.mockResolvedValue({ error: { status: 0 } })
  renderWithApp(<SignInPage />)
  await fillAndSubmit()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    "Can't reach the sign-in service. Try again.",
  )
  fakeAuth.signInWithPassword.mockResolvedValue({ error: null })
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
})
