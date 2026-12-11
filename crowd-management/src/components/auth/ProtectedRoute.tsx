// Phase 3.2 — wraps every page that needs login.
// No token → go to /login, and remember where the user wanted to go (`state.from`),
// so the login page can send them back there afterwards.

import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../../context/useAuth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const location = useLocation()

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
