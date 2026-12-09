import {
  createClient,
  type AuthError,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { queryClient } from './queryClient'

let client: SupabaseClient | undefined

/** The Supabase client, made on first use because createClient throws without a URL. */
function supabase(): SupabaseClient {
  client ??= createClient(import.meta.env.SUPABASE_URL, import.meta.env.SUPABASE_PUBLISHABLE_KEY)
  return client
}

/** Why a sign-in failed: Supabase refused the email or password, or could not be reached (U3). */
export class SignInError extends Error {
  kind: 'credentials' | 'unreachable'

  constructor(kind: 'credentials' | 'unreachable') {
    super(kind)
    this.kind = kind
  }
}

function refused(error: AuthError): boolean {
  return error.status !== undefined && error.status >= 400 && error.status < 500
}

/** Sign in with an email and password. Throws SignInError. */
export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase().auth.signInWithPassword({ email, password })
  if (error) throw new SignInError(refused(error) ? 'credentials' : 'unreachable')
}

/** End the sign-in in this browser only, and drop the data the page had loaded (U8). */
export async function signOut(): Promise<void> {
  await supabase().auth.signOut({ scope: 'local' })
  queryClient.clear()
}

/** The access token to send to the API, renewed first if it has expired. */
export async function accessToken(): Promise<string | undefined> {
  const { data } = await supabase().auth.getSession()
  return data.session?.access_token
}

/**
 * The current session: undefined while loading, null when signed out. However the session ends,
 * the data the page had loaded is dropped (U8).
 */
export function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    const { data } = supabase().auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_OUT') queryClient.clear()
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}
