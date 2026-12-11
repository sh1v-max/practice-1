// Login uses plain fetch, NOT apiFetch: here a 401 is an expected answer
// ("wrong password"), not "your session expired".

import { API_URL } from '../config'
import type { LoginRequest, LoginResponse } from '../types/api'
import { ApiError, readErrorMessage } from './client'

export async function login(credentials: LoginRequest): Promise<string> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.")
  }

  // The server says "Invalid credentials". We say it in plain words.
  if (res.status === 401) throw new ApiError(401, 'Invalid email or password.')
  if (!res.ok) throw new ApiError(res.status, await readErrorMessage(res))

  const data = (await res.json()) as Partial<LoginResponse>
  if (!data.token) throw new ApiError(500, 'The server answered without a token.')
  return data.token
}
