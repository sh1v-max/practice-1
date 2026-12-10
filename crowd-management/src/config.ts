// The one place that reads environment values.
//
// Vite replaces `import.meta.env.VITE_...` with the real value at build time,
// so these end up as plain strings inside the shipped JavaScript.
// That's fine for URLs. Never put a password or token in a VITE_ variable.

export const API_URL: string = import.meta.env.VITE_API_URL ?? ''

// The Socket.IO server lives on the same host as the API (checked in Phase 0),
// so it falls back to API_URL if VITE_SOCKET_URL isn't set.
export const SOCKET_URL: string = import.meta.env.VITE_SOCKET_URL ?? API_URL

if (!API_URL) {
  // Shows up in the browser console in dev, so a missing .env is obvious.
  console.warn('VITE_API_URL is not set. Copy .env.example to .env.')
}
