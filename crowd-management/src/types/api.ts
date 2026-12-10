// Phase 2.1 — every request and response the app sends or reads.
//
// Written from API_NOTES.md (the REAL responses seen in Postman), not from the
// Swagger guesses. Where the two disagree, API_NOTES wins: e.g. siteId is a UUID,
// entry-exit records DO have a gender field.

// ---------- Auth ----------

export interface LoginRequest {
  email: string
  password: string
}

// The login answer is ONLY a token. The user's name/email/role live inside it.
export interface LoginResponse {
  token: string
}

// The readable middle part of the JWT (anyone can decode it, it's not secret).
export interface TokenPayload {
  sub: string
  email: string
  name: string
  role: string
  iat: number // issued at, in SECONDS since 1970
  exp: number // expires at, in SECONDS since 1970 (1 hour after iat)
}

// ---------- Sites ----------

export type SecurityLevel = 'high' | 'medium' | 'low'

export interface Zone {
  zoneId: string
  name: string
  securityLevel: SecurityLevel
}

export interface Site {
  siteId: string // a UUID
  name: string
  timezone: string // IANA name, e.g. "Asia/Dubai"
  country: string
  city: string
  zones: Zone[]
}

// ---------- Analytics ----------

// Every analytics request has this body. Times are UTC epoch milliseconds.
export interface TimeRange {
  fromUtc: number
  toUtc: number
}

export interface RangeRequest extends TimeRange {
  siteId: string
}

// The analytics answers echo back siteId/fromUtc/toUtc, so they all extend RangeRequest.

export interface FootfallResponse extends RangeRequest {
  footfall: number // number of ENTRY events, not unique people
}

export interface DwellResponse extends RangeRequest {
  avgDwellMinutes: number // decimal, e.g. 22.18
  dwellRecords: number // how many visits the average is based on
}

// One hour of occupancy. `utc` = start of the hour. `local` is "DD/MM/YYYY HH:mm:ss"
// text in the site's timezone: we never parse it (day-first dates trip up JS).
export interface OccupancyBucket {
  utc: number
  local: string
  avg: number // average number of people inside during that hour
}

export interface OccupancyResponse extends RangeRequest {
  timezone: string
  buckets: OccupancyBucket[] // oldest first; the last one is the current, unfinished hour
}

export interface DemographicsBucket {
  utc: number
  local: string
  male: number // average number of men inside (a count, not a %)
  female: number
}

export interface DemographicsResponse extends RangeRequest {
  timezone: string
  buckets: DemographicsBucket[]
}

export type Gender = 'male' | 'female'

export interface EntryRecord {
  personId: string
  personName: string
  gender: Gender
  zoneId: string
  zoneName: string
  severity: SecurityLevel
  entryUtc: number
  entryLocal: string // ⚠️ actually UTC text, not local: format entryUtc ourselves
  exitUtc: number | null // null = still inside
  exitLocal: string | null // ⚠️ also UTC text
  dwellMinutes: number | null
}

export interface EntriesRequest extends RangeRequest {
  pageNumber: number // starts at 1
  pageSize: number
}

export interface EntriesResponse extends RangeRequest {
  pageNumber: number
  pageSize: number
  totalRecords: number
  totalPages: number
  records: EntryRecord[]
}

// ---------- App-side shapes (Phase 2.4) ----------
// What the charts want. api/analytics.ts converts the raw buckets into these,
// so no component ever sees the raw API shape.

export interface OccupancyPoint {
  time: number // UTC ms, start of the hour
  count: number
}

export interface DemographicsPoint {
  time: number
  male: number
  female: number
}
