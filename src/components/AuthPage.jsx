import { useState } from 'react'
import { Command } from 'lucide-react'

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')

function AuthPage({ onAuthenticated, initialError }) {
  const [isRegistering, setIsRegistering] = useState(false)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const response = await fetch(`${apiUrl}/auth/${isRegistering ? 'register' : 'login'}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isRegistering ? { fullName } : {}),
          email,
          password,
        }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error?.message || 'Unable to authenticate. Please try again.')
      }
      onAuthenticated(result.data.user)
    } catch (requestError) {
      setError(requestError.message || 'Unable to reach the authentication service.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function toggleMode() {
    setIsRegistering((current) => !current)
    setError('')
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-brand">
          <span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span>
          <span>pulse<span className="brand-light">works</span></span>
        </div>
        <h1 id="auth-heading">{isRegistering ? 'Create your account' : 'Welcome back'}</h1>
        <p className="auth-description">
          {isRegistering ? 'Sign up to start organizing your workspace.' : 'Sign in to continue to your workspace.'}
        </p>
        {initialError && <p className="form-error auth-error" role="alert">{initialError}</p>}
        {error && <p className="form-error auth-error" role="alert">{error}</p>}
        <form className="auth-form" onSubmit={submit}>
          {isRegistering && (
            <label className="form-field">
              Full name
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
              />
            </label>
          )}
          <label className="form-field">
            Email
            <input
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="form-field">
            Password
            <input
              type="password"
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              required
              minLength={8}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="button button-primary auth-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : isRegistering ? 'Create account' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {isRegistering ? 'Already have an account?' : 'New to PulseWorks?'}
          {' '}
          <button type="button" className="text-button auth-switch-button" onClick={toggleMode}>
            {isRegistering ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </section>
    </main>
  )
}

export default AuthPage
