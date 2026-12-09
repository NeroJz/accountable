import type { Session } from '@supabase/supabase-js'
import { vi } from 'vitest'

type Listener = (event: string, session: Session | null) => void

/** A session for an email, as much of one as the app reads. */
export function sessionFor(email: string): Session {
  return { access_token: 'test-token', user: { email } } as Session
}

const listeners = new Set<Listener>()

/** The stand-in for supabase.auth in unit tests: signed in as tester@example.com by default. */
export const fakeAuth = {
  session: null as Session | null,
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}

/** Change the session and tell the app's listeners, as Supabase does. */
export function setSession(session: Session | null) {
  fakeAuth.session = session
  listeners.forEach((listener) => listener(session ? 'SIGNED_IN' : 'SIGNED_OUT', session))
}

/** Back to signed in as tester@example.com, with no history. Run before each test. */
export function resetAuth(session: Session | null = sessionFor('tester@example.com')) {
  listeners.clear()
  fakeAuth.session = session
  fakeAuth.getSession
    .mockReset()
    .mockImplementation(() => Promise.resolve({ data: { session: fakeAuth.session } }))
  fakeAuth.onAuthStateChange.mockReset().mockImplementation((listener: Listener) => {
    listeners.add(listener)
    queueMicrotask(() => listener('INITIAL_SESSION', fakeAuth.session))
    return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } }
  })
  fakeAuth.signInWithPassword.mockReset().mockImplementation(({ email }: { email: string }) => {
    setSession(sessionFor(email))
    return Promise.resolve({ error: null })
  })
  fakeAuth.signOut.mockReset().mockImplementation(() => {
    setSession(null)
    return Promise.resolve({ error: null })
  })
}

resetAuth()
