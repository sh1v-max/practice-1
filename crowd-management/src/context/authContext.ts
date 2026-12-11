// Phase 3.1 — the shape of the auth context.
// Kept in its own file (no components here), so React's fast refresh keeps working:
// a file that exports components should export ONLY components.

import { createContext } from 'react'

export interface AuthUser {
  name: string
  email: string
  role: string
}

export type LogoutReason = 'user' | 'expired'

export interface AuthContextValue {
  token: string | null
  user: AuthUser | null
  // A message for the login page, e.g. "Your session expired". null = nothing to say.
  notice: string | null
  login: (email: string, password: string) => Promise<void>
  logout: (reason?: LogoutReason) => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
