// Phase 5 — "today" means today IN THE SITE'S TIMEZONE.
//
// The API wants UTC milliseconds. For Dubai Mall (UTC+4), today starts at
// 00:00 Dubai time = 20:00 UTC the day before. Doing that maths with plain `Date`
// would use the BROWSER's timezone (India for you, somewhere else for the reviewer).
// TZDate is a Date that does its calendar maths in the timezone we give it,
// and date-fns functions (startOfDay, subDays, format) respect that.

import { TZDate } from '@date-fns/tz'
import { format, startOfDay, subDays } from 'date-fns'
import type { TimeRange } from '../types/api'

export const HOUR_MS = 60 * 60 * 1000
export const DAY_MS = 24 * HOUR_MS

// Midnight → now, in the site's timezone, as UTC ms.
export function todayRange(timezone: string, now = Date.now()): TimeRange {
  const siteNow = new TZDate(now, timezone)
  return { fromUtc: startOfDay(siteNow).getTime(), toUtc: now }
}

// Yesterday midnight → yesterday at the SAME clock time as now.
// Comparing today 00:00–14:00 with ALL of yesterday would always look "down",
// so we compare like with like.
export function yesterdaySameTimeRange(timezone: string, now = Date.now()): TimeRange {
  const yesterday = subDays(new TZDate(now, timezone), 1)
  return { fromUtc: startOfDay(yesterday).getTime(), toUtc: yesterday.getTime() }
}

// A UTC ms time shown as the site's local clock, e.g. 1797415200000 → "14:00" in Dubai.
export function formatInTz(utcMs: number, timezone: string, pattern = 'HH:mm'): string {
  return format(new TZDate(utcMs, timezone), pattern)
}

// "UTC+4", "UTC+5:30", "UTC−8": shown next to times so nobody wonders whose clock it is.
export function utcOffsetLabel(timezone: string, at = Date.now()): string {
  const offset = format(new TZDate(at, timezone), 'xxx') // e.g. "+04:00", "-08:00", "+05:30"
  const sign = offset.startsWith('-') ? '−' : '+'
  const [hours, minutes] = offset.slice(1).split(':')
  return `UTC${sign}${Number(hours)}${minutes === '00' ? '' : `:${minutes}`}`
}
