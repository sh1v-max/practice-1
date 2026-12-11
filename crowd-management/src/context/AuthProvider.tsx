// Phase 3.1 — holds the token and the login/logout actions for the whole app.

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { login as loginRequest } from '../api/auth'
import { ApiError, setUnauthorizedHandler } from '../api/client'
import { clearToken, decodeToken, getToken, msUntilExpiry, saveToken } from '../lib/token'
import { AuthContext, type AuthContextValue, type LogoutReason } from './authContext'

const EXPIRED_MESSAGE = 'Your session expired. Please sign in again.'

// On page load: reuse the saved token, unless it's unreadable or already expired.
// (Reading `exp` is only a shortcut to skip a doomed request. The server still checks.)
function readSavedToken(): string | null {
  const token = getToken()
  if (!token) return null
  const payload = decodeToken(token)
  if (!payload || msUntilExpiry(payload) <= 0) {
    clearToken()
    return null
  }
  return token
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(readSavedToken)
  const [notice, setNotice] = useState<string | null>(null)

  const payload = useMemo(() => (token ? decodeToken(token) : null), [token])

  const logout = useCallback((reason: LogoutReason = 'user') => {
    clearToken()
    setToken(null)
    setNotice(reason === 'expired' ? EXPIRED_MESSAGE : null)
    // Phase 8 will also disconnect the socket here.
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const newToken = await loginRequest({ email, password })
    if (!decodeToken(newToken)) throw new ApiError(500, 'The server sent a token this app cannot read.')
    saveToken(newToken)
    setToken(newToken)
    setNotice(null)
  }, [])

  // Any 401 from apiFetch, anywhere in the app → log out with "session expired".
  useEffect(() => {
    setUnauthorizedHandler(() => logout('expired'))
    return () => setUnauthorizedHandler(() => {})
  }, [logout])

  // The token lasts 1 hour. Log out the moment it expires, instead of waiting
  // for the next request to fail.
  useEffect(() => {
    if (!payload) return
    const id = window.setTimeout(() => logout('expired'), Math.max(msUntilExpiry(payload), 0))
    return () => window.clearTimeout(id)
  }, [payload, logout])

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user: payload ? { name: payload.name, email: payload.email, role: payload.role } : null,
      notice,
      login,
      logout,
    }),
    [token, payload, notice, login, logout],
  )

  return <AuthContext value={value}>{children}</AuthContext>
}
