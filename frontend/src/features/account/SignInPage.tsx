import { useState, type FormEvent } from 'react'
import { signIn, SignInError } from '../../lib/auth'
import { Field, TextInput } from '../../ui/fields'
import './signin.css'

const MESSAGES = {
  credentials: 'Wrong email or password',
  unreachable: "Can't reach the sign-in service. Try again.",
}

/** The screen every address shows when nobody is signed in (U1, U3). */
export function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      await signIn(email, password)
    } catch (caught) {
      if (!(caught instanceof SignInError)) throw caught
      setError(MESSAGES[caught.kind])
      setPending(false)
    }
  }

  return (
    <main className="signin">
      <form className="panel signin-panel" onSubmit={submit}>
        <div className="signin-mark" aria-label="Accountable">
          A
        </div>
        <h1>Sign in</h1>
        <Field label="Email" htmlFor="signin-email">
          <TextInput
            id="signin-email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="signin-password">
          <TextInput
            id="signin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && (
          <p className="signin-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn primary signin-submit" disabled={pending}>
          Sign in
        </button>
      </form>
    </main>
  )
}
