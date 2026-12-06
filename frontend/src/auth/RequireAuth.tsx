import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './useAuth'

interface RequireAuthProps {
  children: ReactNode
  reason?: string
}

export default function RequireAuth({ children, reason }: RequireAuthProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <main className="auth-page" id="main-content" role="status" aria-live="polite" aria-busy="true">
        <p className="auth-loading">Checking your session…</p>
      </main>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: { pathname: location.pathname, search: location.search },
          reason,
        }}
      />
    )
  }

  return <>{children}</>
}
