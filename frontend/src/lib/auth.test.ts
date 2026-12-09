import { renderHook, waitFor, act } from '@testing-library/react'
import { expect, test } from 'vitest'
import { fakeAuth, sessionFor, setSession } from '../test-supabase'
import { accessToken, signIn, SignInError, signOut, useSession } from './auth'
import { queryClient } from './queryClient'

function refuseWith(status: number | undefined) {
  fakeAuth.signInWithPassword.mockResolvedValue({ error: { status } })
}

test('signing in sends the email and password to Supabase', async () => {
  await signIn('ann@example.com', 'secret')
  expect(fakeAuth.signInWithPassword).toHaveBeenCalledWith({
    email: 'ann@example.com',
    password: 'secret',
  })
  expect(fakeAuth.session?.user.email).toBe('ann@example.com')
})

test('a refusal from Supabase is a credentials error (U3)', async () => {
  refuseWith(400)
  await expect(signIn('ann@example.com', 'wrong')).rejects.toMatchObject({ kind: 'credentials' })
})

test.each([[0], [undefined], [503]])(
  'status %s means the service is unreachable (U3)',
  async (status) => {
    refuseWith(status)
    const error = await signIn('ann@example.com', 'x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(SignInError)
    expect(error).toMatchObject({ kind: 'unreachable' })
  },
)

test('signing out ends only this browser and clears the query cache (U8)', async () => {
  queryClient.setQueryData(['organizations'], [{ id: 1 }])
  await signOut()
  expect(fakeAuth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  expect(queryClient.getQueryData(['organizations'])).toBeUndefined()
})

test('the access token is the session token, or nothing when signed out', async () => {
  expect(await accessToken()).toBe('test-token')
  setSession(null)
  expect(await accessToken()).toBeUndefined()
})

test('the session hook is loading, then follows sign-in and sign-out', async () => {
  const { result } = renderHook(() => useSession())
  expect(result.current).toBeUndefined()
  await waitFor(() => expect(result.current?.user.email).toBe('tester@example.com'))
  act(() => setSession(null))
  expect(result.current).toBeNull()
  act(() => setSession(sessionFor('ann@example.com')))
  expect(result.current?.user.email).toBe('ann@example.com')
})

test('the session hook stops listening when it unmounts', async () => {
  const { unmount, result } = renderHook(() => useSession())
  await waitFor(() => expect(result.current).not.toBeUndefined())
  unmount()
  act(() => setSession(null))
  expect(result.current?.user.email).toBe('tester@example.com')
})

test('a session that ends by itself clears the query cache (U8)', async () => {
  const { result } = renderHook(() => useSession())
  await waitFor(() => expect(result.current).not.toBeUndefined())
  queryClient.setQueryData(['me'], { email: 'tester@example.com' })
  act(() => setSession(null))
  expect(queryClient.getQueryData(['me'])).toBeUndefined()
})
