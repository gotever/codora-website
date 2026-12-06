import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth'
import { ApiError } from '../../lib/api'
import './AuthPage.css'

type AuthField = 'fullName' | 'username' | 'email' | 'password' | 'confirmPassword'
type FieldErrors = Partial<Record<AuthField, string>>

const SHOWCASE_HIGHLIGHTS = [
  'Track completed lessons across the Python curriculum',
  'Run and submit exercises with automated test cases',
  'Take promotion tests and review full explanations',
]

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return 'That email or username is already registered.'
    if (error.status === 401) return 'Incorrect email or password.'
    if (error.status === 422) return 'Please check the highlighted details and try again.'
    if (error.status >= 500) return 'The server is having trouble right now. Please try again later.'
    return error.message
  }
  return 'Unable to reach the server. Check your connection and try again.'
}

function EyeIcon({ visible }: { visible: boolean }) {
  if (visible) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="17" height="17" aria-hidden="true">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="17" height="17" aria-hidden="true">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" fill="none" width="14" height="14" aria-hidden="true">
      <path d="m3.5 8 3 3 6-6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  )
}

function AtSignIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-3.92 7.94" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  )
}

function ShieldCheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const { user, loading, login, register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const authState = location.state as { from?: { pathname?: string; search?: string }; reason?: string } | null
  const from = authState?.from
  const reason = authState?.reason
  const destination = from?.pathname ? `${from.pathname}${from.search ?? ''}` : '/learning'

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  if (loading) {
    return (
      <main className="auth-page" id="main-content" aria-busy="true" role="status">
        <p className="auth-loading">Checking your session…</p>
      </main>
    )
  }

  if (user) return <Navigate to={destination} replace />

  const clearFieldError = (field: AuthField) => {
    setFormError('')
    setFieldErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function validateForm(): FieldErrors {
    const errors: FieldErrors = {}
    if (isRegister) {
      if (fullName.trim().length < 1 || fullName.length > 160) {
        errors.fullName = 'Full name must be between 1 and 160 characters.'
      }
      if (username.length < 3 || username.length > 64 || !/^[a-zA-Z0-9_.-]+$/.test(username)) {
        errors.username = 'Use 3–64 characters: letters, numbers, _, ., or -.'
      }
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }

    if (isRegister) {
      if (password.length < 12 || password.length > 128) {
        errors.password = 'Password must be between 12 and 128 characters.'
      }
      if (password !== confirmation) {
        errors.confirmPassword = 'Passwords do not match.'
      }
    } else if (!password || password.length > 128) {
      errors.password = 'Please enter your password (up to 128 characters).'
    }

    return errors
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    const validationErrors = validateForm()
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors)
      return
    }
    setFieldErrors({})
    setBusy(true)

    const operation = isRegister
      ? register({ full_name: fullName.trim(), username, email: email.trim(), password })
      : login(email.trim(), password)

    void operation
      .then(() => navigate(destination, { replace: true }))
      .catch((err: unknown) => setFormError(errorMessage(err)))
      .finally(() => setBusy(false))
  }

  const passwordLengthMet = password.length >= 12 && password.length <= 128
  const passwordLengthOver = password.length > 128
  const passwordsMatch = confirmation.length > 0 && password === confirmation
  const passwordsMismatch = confirmation.length > 0 && password !== confirmation

  return (
    <main className="auth-page" id="main-content">
      <div className="auth-shell">
        <aside className="auth-showcase" aria-label="Codora platform highlights">
          <div className="auth-showcase__top">
            <Link to="/" className="auth-brand" aria-label="Codora home">
              <span className="auth-brand__icon" aria-hidden="true">&gt;_</span>
              <span>Codora</span>
            </Link>
            <Link to="/" className="auth-back-link">
              ← Back to home
            </Link>
          </div>

          <div className="auth-showcase__body">
            <h2 className="auth-showcase__title">
              {isRegister
                ? 'Start practicing Python with saved progress.'
                : 'Pick up where you left off.'}
            </h2>
            <p className="auth-showcase__subtitle">
              Your account keeps lesson completions, exercise submissions, and promotion test reports in one place.
            </p>

            <ul className="auth-highlights">
              {SHOWCASE_HIGHLIGHTS.map((item) => (
                <li key={item} className="auth-highlights__item">
                  <span className="auth-highlights__icon" aria-hidden="true">
                    <CheckIcon />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="auth-panel" aria-labelledby="auth-heading">
          <div className="auth-mobile-top">
            <Link to="/" className="auth-brand" aria-label="Codora home">
              <span className="auth-brand__icon" aria-hidden="true">&gt;_</span>
              <span>Codora</span>
            </Link>
            <Link to="/" className="auth-back-link">
              ← Home
            </Link>
          </div>

          <nav className="auth-tabs" aria-label="Authentication mode">
            <Link
              to="/login"
              state={location.state}
              className={`auth-tab ${!isRegister ? 'auth-tab--active' : ''}`.trim()}
              aria-current={!isRegister ? 'page' : undefined}
            >
              Log in
            </Link>
            <Link
              to="/register"
              state={location.state}
              className={`auth-tab ${isRegister ? 'auth-tab--active' : ''}`.trim()}
              aria-current={isRegister ? 'page' : undefined}
            >
              Sign up
            </Link>
          </nav>

          <h1 id="auth-heading">{isRegister ? 'Create your account' : 'Welcome back'}</h1>
          <p className="auth-description">
            {isRegister
              ? 'Create a free account to save lessons and submissions.'
              : 'Sign in to access your lessons, exercises, and tests.'}
          </p>

          {reason && (
            <div className="auth-notice" role="status">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="16" height="16" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>{reason}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={submit} noValidate>
            {isRegister && (
              <div className="auth-field-row">
                <div className="auth-field">
                  <label htmlFor="auth-full-name" className="auth-label">Full name</label>
                  <div className={`auth-input-wrap ${fieldErrors.fullName ? 'auth-input-wrap--invalid' : ''}`.trim()}>
                    <span className="auth-input-icon" aria-hidden="true">
                      <UserIcon />
                    </span>
                    <input
                      id="auth-full-name"
                      name="fullName"
                      className={`auth-input auth-input--with-icon ${fieldErrors.fullName ? 'auth-input--invalid' : ''}`.trim()}
                      autoComplete="name"
                      placeholder="Alex Nguyen"
                      value={fullName}
                      onChange={(event) => {
                        setFullName(event.target.value)
                        clearFieldError('fullName')
                      }}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      aria-describedby={fieldErrors.fullName ? 'auth-full-name-error' : undefined}
                      required
                      maxLength={160}
                    />
                  </div>
                  {fieldErrors.fullName && (
                    <span id="auth-full-name-error" className="auth-field-error">{fieldErrors.fullName}</span>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="auth-username" className="auth-label">Username</label>
                  <div className={`auth-input-wrap ${fieldErrors.username ? 'auth-input-wrap--invalid' : ''}`.trim()}>
                    <span className="auth-input-icon" aria-hidden="true">
                      <AtSignIcon />
                    </span>
                    <input
                      id="auth-username"
                      name="username"
                      className={`auth-input auth-input--with-icon ${fieldErrors.username ? 'auth-input--invalid' : ''}`.trim()}
                      autoComplete="username"
                      placeholder="alex_nguyen"
                      value={username}
                      onChange={(event) => {
                        setUsername(event.target.value)
                        clearFieldError('username')
                      }}
                      aria-invalid={Boolean(fieldErrors.username)}
                      aria-describedby={fieldErrors.username ? 'auth-username-error' : undefined}
                      required
                      minLength={3}
                      maxLength={64}
                    />
                  </div>
                  {fieldErrors.username && (
                    <span id="auth-username-error" className="auth-field-error">{fieldErrors.username}</span>
                  )}
                </div>
              </div>
            )}

            <div className="auth-field">
              <label htmlFor="auth-email" className="auth-label">Email</label>
              <div className={`auth-input-wrap ${fieldErrors.email ? 'auth-input-wrap--invalid' : ''}`.trim()}>
                <span className="auth-input-icon" aria-hidden="true">
                  <MailIcon />
                </span>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  className={`auth-input auth-input--with-icon ${fieldErrors.email ? 'auth-input--invalid' : ''}`.trim()}
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clearFieldError('email')
                  }}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'auth-email-error' : undefined}
                  required
                />
              </div>
              {fieldErrors.email && (
                <span id="auth-email-error" className="auth-field-error">{fieldErrors.email}</span>
              )}
            </div>

            <div className="auth-field">
              <label htmlFor="auth-password" className="auth-label">Password</label>
              <div className={`auth-input-wrap ${fieldErrors.password ? 'auth-input-wrap--invalid' : ''}`.trim()}>
                <span className="auth-input-icon" aria-hidden="true">
                  <LockIcon />
                </span>
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`auth-input auth-input--with-icon auth-input--with-action ${fieldErrors.password ? 'auth-input--invalid' : ''}`.trim()}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                  placeholder={isRegister ? 'At least 12 characters' : 'Enter your password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    clearFieldError('password')
                  }}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'auth-password-error' : undefined}
                  required
                  maxLength={128}
                />
                <button
                  type="button"
                  className="auth-reveal"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  <EyeIcon visible={showPassword} />
                </button>
              </div>
              {fieldErrors.password && (
                <span id="auth-password-error" className="auth-field-error">{fieldErrors.password}</span>
              )}
            </div>

            {isRegister && (
              <>
                <div className="auth-field">
                  <label htmlFor="auth-confirm-password" className="auth-label">Confirm password</label>
                  <div className={`auth-input-wrap ${fieldErrors.confirmPassword ? 'auth-input-wrap--invalid' : ''}`.trim()}>
                    <span className="auth-input-icon" aria-hidden="true">
                      <ShieldCheckIcon />
                    </span>
                    <input
                      id="auth-confirm-password"
                      name="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      className={`auth-input auth-input--with-icon auth-input--with-action ${fieldErrors.confirmPassword ? 'auth-input--invalid' : ''}`.trim()}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmation}
                      onChange={(event) => {
                        setConfirmation(event.target.value)
                        clearFieldError('confirmPassword')
                      }}
                      aria-invalid={Boolean(fieldErrors.confirmPassword)}
                      aria-describedby={fieldErrors.confirmPassword ? 'auth-confirm-password-error' : undefined}
                      required
                      maxLength={128}
                    />
                    <button
                      type="button"
                      className="auth-reveal"
                      onClick={() => setShowConfirmPassword((value) => !value)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      title={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      <EyeIcon visible={showConfirmPassword} />
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <span id="auth-confirm-password-error" className="auth-field-error">{fieldErrors.confirmPassword}</span>
                  )}
                </div>

                <ul className="auth-checklist" aria-label="Password requirements">
                  <li className={`auth-check ${passwordLengthMet ? 'auth-check--met' : passwordLengthOver ? 'auth-check--mismatch' : ''}`.trim()}>
                    <span className="auth-check__dot" aria-hidden="true">
                      <CheckIcon />
                    </span>
                    <span>12–128 characters</span>
                  </li>
                  <li className={`auth-check ${passwordsMatch ? 'auth-check--met' : passwordsMismatch ? 'auth-check--mismatch' : ''}`.trim()}>
                    <span className="auth-check__dot" aria-hidden="true">
                      <CheckIcon />
                    </span>
                    <span>Passwords match</span>
                  </li>
                </ul>
              </>
            )}

            {formError && <p className="auth-error" role="alert">{formError}</p>}

            <button className="auth-submit" type="submit" disabled={busy}>
              {busy && <span className="auth-spinner" aria-hidden="true" />}
              <span>{busy ? (isRegister ? 'Creating account…' : 'Signing in…') : (isRegister ? 'Create account' : 'Log in')}</span>
            </button>
          </form>

          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link to={isRegister ? '/login' : '/register'} state={location.state}>
              {isRegister ? 'Log in' : 'Sign up'}
            </Link>
          </p>
        </section>
      </div>
    </main>
  )
}
