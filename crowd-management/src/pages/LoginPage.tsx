// Phase 3.3 — the login page. Every requirement from the brief:
// branding + welcome heading, labelled inputs, a show/hide password toggle,
// no double submit, an inline error that screen readers announce.

import { useId, useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ApiError } from '../api/client'
import { Icon } from '../components/common/Icon'
import { useAuth } from '../context/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import './LoginPage.css'

// Good enough to catch typos before calling the API. The server decides what's valid.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Field = 'email' | 'password'

export function LoginPage() {
  useDocumentTitle('Sign in')
  const { token, login, notice } = useAuth()
  const location = useLocation()
  const id = useId()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [invalidField, setInvalidField] = useState<Field | null>(null)

  // Already signed in (or just signed in): go where the user was heading, or the dashboard.
  // ProtectedRoute put that page in `state.from`.
  if (token) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from !== '/login' ? from : '/dashboard'} replace />
  }

  function validate(): { message: string; field: Field } | null {
    if (!email.trim()) return { message: 'Enter your email address.', field: 'email' }
    if (!EMAIL_PATTERN.test(email.trim())) return { message: 'Enter a valid email address.', field: 'email' }
    if (!password) return { message: 'Enter your password.', field: 'password' }
    return null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return // no double submit

    const problem = validate()
    if (problem) {
      setError(problem.message)
      setInvalidField(problem.field)
      document.getElementById(`${id}-${problem.field}`)?.focus()
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      await login(email.trim(), password)
      // Success: `token` is now set, so the next render returns <Navigate> above.
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.')
      setInvalidField(null)
      setSubmitting(false)
    }
  }

  // Typing again clears the old error (it's about the previous attempt).
  function clearError() {
    if (error) {
      setError(null)
      setInvalidField(null)
    }
  }

  const errorId = `${id}-error`

  return (
    <div className="login">
      <aside className="login__brand" aria-hidden="true">
        <div className="login__brand-inner">
          <div className="login__logo">
            <Icon name="logo" size={28} />
          </div>
          <p className="login__brand-title">Crowd Management System</p>
          <p className="login__brand-text">
            See how many people are inside each site, who they are, and how long they stay.
          </p>
          <ul className="login__features">
            <li>
              <Icon name="people" /> Live occupancy
            </li>
            <li>
              <Icon name="overview" /> Demographics over time
            </li>
            <li>
              <Icon name="list" /> Entry and exit records
            </li>
          </ul>
        </div>
      </aside>

      <main className="login__panel">
        <div className="login__card">
          <div className="login__logo login__logo--small">
            <Icon name="logo" size={22} />
          </div>
          <h1 className="login__title">Welcome to the Crowd Management System</h1>
          <p className="login__subtitle">Sign in with your account to continue.</p>

          {notice && !error && (
            <p className="login__notice" role="status">
              <Icon name="clock" size={16} />
              {notice}
            </p>
          )}

          <form className="login__form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field__label" htmlFor={`${id}-email`}>
                Email
              </label>
              <input
                id={`${id}-email`}
                className="field__input"
                type="email"
                name="email"
                autoComplete="username"
                inputMode="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  clearError()
                }}
                aria-invalid={invalidField === 'email' || undefined}
                aria-describedby={error ? errorId : undefined}
                disabled={submitting}
              />
            </div>

            <div className="field">
              <label className="field__label" htmlFor={`${id}-password`}>
                Password
              </label>
              <div className="field__password">
                <input
                  id={`${id}-password`}
                  className="field__input"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    clearError()
                  }}
                  aria-invalid={invalidField === 'password' || undefined}
                  aria-describedby={error ? errorId : undefined}
                  disabled={submitting}
                />
                {/* type="button": without it, clicking the eye would submit the form. */}
                <button
                  type="button"
                  className="field__toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  <Icon name={showPassword ? 'eyeOff' : 'eye'} />
                </button>
              </div>
            </div>

            {/* role="alert" = screen readers read the message out as soon as it appears. */}
            <div id={errorId} className="login__error" role="alert">
              {error && (
                <>
                  <Icon name="alert" size={16} />
                  {error}
                </>
              )}
            </div>

            <button type="submit" className="button button--primary login__submit" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
