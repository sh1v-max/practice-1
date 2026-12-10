// Where the login token lives, and how to read the (public) data inside it.
//
// sessionStorage, not localStorage: it survives a page refresh but is gone when the
// tab closes. Both can be read by an XSS attack, which is why the app never renders
// API data as HTML (no dangerouslySetInnerHTML anywhere).
//
// RULE (from the brief): the token is never logged and never shown on screen.
// Nothing in this file prints it.

import type { TokenPayload } from '../types/api'

const TOKEN_KEY = 'cms:token'

export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY)
}

export function saveToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY)
}

// A JWT is three base64url parts: header.payload.signature.
// We only read the middle one, to show the user's name and know when it expires.
// This is NOT a security check: the server still verifies the signature on every call.
export function decodeToken(token: string): TokenPayload | null {
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    // base64url → base64 ('-' → '+', '_' → '/'), then decode as UTF-8 (names can have accents).
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(bytes)) as Partial<TokenPayload>
    if (typeof data.exp !== 'number') return null
    return data as TokenPayload
  } catch {
    return null // not a JWT we understand → treat as no token
  }
}

// exp is in SECONDS, Date.now() in milliseconds.
export function msUntilExpiry(payload: TokenPayload, now = Date.now()): number {
  return payload.exp * 1000 - now
}
