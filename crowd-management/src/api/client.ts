// Phase 2.2 — the ONE function every authenticated request goes through.
// The token, JSON, timeouts and error messages are handled here, once.

import { API_URL } from '../config'
import { getToken } from '../lib/token'

// An error with an HTTP status, so callers can tell "expired" (401) from "server down" (502).
// status 0 = we never got an answer (offline, DNS, timeout).
export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

const REQUEST_TIMEOUT_MS = 15_000

// The auth context plugs its logout in here (Phase 3), so a 401 from ANY request
// sends the user back to the login page.
let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler
}

interface ApiFetchOptions {
  method?: 'GET' | 'POST'
  body?: unknown
  signal?: AbortSignal // lets a hook cancel a request it no longer needs
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const token = getToken()

  // Two reasons to stop waiting: the caller cancelled, or 15 s passed.
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        // Only send Content-Type when there IS a JSON body.
        ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal,
      // No `credentials: 'include'`: the API answers CORS with Allow-Origin "*",
      // and browsers refuse "*" together with cookies. The token goes in a header instead.
    })
  } catch (err) {
    // The caller cancelled on purpose (e.g. the user switched site): pass it on untouched,
    // the hook checks for it and ignores it.
    if (options.signal?.aborted) throw err
    if (timeout.aborted) throw new ApiError(0, 'The server took too long to answer. Try again.')
    throw new ApiError(0, "Can't reach the server. Check your connection.")
  }

  if (res.status === 401) {
    onUnauthorized()
    throw new ApiError(401, 'Your session expired. Please sign in again.')
  }

  if (!res.ok) {
    throw new ApiError(res.status, await readErrorMessage(res))
  }

  return (await res.json()) as T
}

// The API answers errors in two shapes: { message } or { errorMessage }.
// A 502 from the gateway is an HTML page instead, so JSON parsing can fail.
export async function readErrorMessage(res: Response): Promise<string> {
  const data = (await res.json().catch(() => null)) as { errorMessage?: string; message?: string } | null
  const fromServer = data?.errorMessage ?? data?.message
  if (fromServer) return fromServer
  if (res.status >= 500) return `The server is having trouble right now (${res.status}). Try again in a minute.`
  return `Request failed (${res.status}).`
}
