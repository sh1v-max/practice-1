// Phase 2.3 + 2.4 — one function per analytics endpoint.
// Occupancy and demographics are converted HERE into the shapes the charts want,
// so if the API changes, this is the only file that changes.

import type {
  DemographicsPoint,
  DemographicsResponse,
  DwellResponse,
  EntriesRequest,
  EntriesResponse,
  FootfallResponse,
  OccupancyPoint,
  OccupancyResponse,
  RangeRequest,
} from '../types/api'
import { apiFetch } from './client'

const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  apiFetch<T>(path, { method: 'POST', body, signal })

export function getFootfall(range: RangeRequest, signal?: AbortSignal): Promise<number> {
  return post<FootfallResponse>('/api/analytics/footfall', range, signal).then((r) => r.footfall)
}

export function getAvgDwell(range: RangeRequest, signal?: AbortSignal): Promise<number> {
  return post<DwellResponse>('/api/analytics/dwell', range, signal).then((r) => r.avgDwellMinutes)
}

export async function getOccupancy(range: RangeRequest, signal?: AbortSignal): Promise<OccupancyPoint[]> {
  const res = await post<OccupancyResponse>('/api/analytics/occupancy', range, signal)
  // `utc` (a number) is used, never `local` (day-first text JS would misread).
  return res.buckets.map((b) => ({ time: b.utc, count: b.avg }))
}

export async function getDemographics(range: RangeRequest, signal?: AbortSignal): Promise<DemographicsPoint[]> {
  const res = await post<DemographicsResponse>('/api/analytics/demographics', range, signal)
  return res.buckets.map((b) => ({ time: b.utc, male: b.male, female: b.female }))
}

// For the Crowd Entries page (Phase 9).
export function getEntries(request: EntriesRequest, signal?: AbortSignal): Promise<EntriesResponse> {
  return post<EntriesResponse>('/api/analytics/entry-exit', request, signal)
}
