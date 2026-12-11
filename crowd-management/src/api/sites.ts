import type { Site } from '../types/api'
import { apiFetch } from './client'

export function getSites(signal?: AbortSignal): Promise<Site[]> {
  return apiFetch<Site[]>('/api/sites', { signal })
}
