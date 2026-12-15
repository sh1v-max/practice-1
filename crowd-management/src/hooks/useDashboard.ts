// Phase 6.1 — all the dashboard's data, for the selected site.
//
// When the site changes, ALL requests go out at once (that's what keeps the page
// inside the 2–5 s target), and each card gets its OWN result: one failing endpoint
// breaks one card, not the whole page. That's why it's Promise.allSettled, not Promise.all.

import { useCallback, useEffect, useState } from 'react'
import { getAvgDwell, getDemographics, getFootfall, getOccupancy } from '../api/analytics'
import { todayRange, yesterdaySameTimeRange } from '../lib/time'
import type { DemographicsPoint, OccupancyPoint, Site, TimeRange } from '../types/api'

// The three states every piece of data can be in.
export type Loadable<T> =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'success'; data: T }

// A number for today and the same number for yesterday (same time), if we got it.
export interface Comparison {
  today: number
  yesterday: number | null
}

export interface OccupancySeries {
  today: OccupancyPoint[]
  yesterday: OccupancyPoint[] | null
}

export interface DashboardData {
  footfall: Loadable<Comparison>
  dwell: Loadable<Comparison>
  occupancy: Loadable<OccupancySeries>
  demographics: Loadable<DemographicsPoint[]>
  range: TimeRange | null // the "today" window the data covers
  updatedAt: number | null
}

const LOADING: DashboardData = {
  footfall: { status: 'loading' },
  dwell: { status: 'loading' },
  occupancy: { status: 'loading' },
  demographics: { status: 'loading' },
  range: null,
  updatedAt: null,
}

export function useDashboard(site: Site) {
  const { siteId, timezone } = site
  const [data, setData] = useState<DashboardData>(LOADING)
  const [loadedSiteId, setLoadedSiteId] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  // Which request the data on screen came from. If it's not the latest one,
  // a request is still running: that's "refreshing" (no extra state needed).
  const requestKey = `${siteId}|${refreshKey}`
  const [answeredKey, setAnsweredKey] = useState<string | null>(null)
  const refreshing = answeredKey !== requestKey

  // A different site than the one on screen → show skeletons, never the old site's numbers.
  // (Setting state during render is React's documented way to reset state when a prop changes.)
  if (loadedSiteId !== siteId) {
    setLoadedSiteId(siteId)
    setData(LOADING)
  }

  useEffect(() => {
    // If the user switches site (or leaves the page) mid-request, the cleanup aborts
    // these requests, and their late answers are ignored below.
    const controller = new AbortController()
    const { signal } = controller

    // "Now" is taken ONCE, so today and yesterday cover exactly the same stretch of the day.
    const now = Date.now()
    const key = refreshKey
    const today = { siteId, ...todayRange(timezone, now) }
    const yesterday = { siteId, ...yesterdaySameTimeRange(timezone, now) }

    Promise.allSettled([
      getFootfall(today, signal),
      getFootfall(yesterday, signal),
      getAvgDwell(today, signal),
      getAvgDwell(yesterday, signal),
      getOccupancy(today, signal),
      getOccupancy(yesterday, signal),
      getDemographics(today, signal),
    ]).then(([ftToday, ftYest, dwToday, dwYest, occToday, occYest, demo]) => {
      if (signal.aborted) return // stale answer for a site we've left

      setData({
        footfall: compare(ftToday, ftYest),
        dwell: compare(dwToday, dwYest),
        occupancy:
          occToday.status === 'fulfilled'
            ? {
                status: 'success',
                data: { today: occToday.value, yesterday: occYest.status === 'fulfilled' ? occYest.value : null },
              }
            : failed(occToday.reason),
        demographics: demo.status === 'fulfilled' ? { status: 'success', data: demo.value } : failed(demo.reason),
        range: { fromUtc: today.fromUtc, toUtc: today.toUtc },
        updatedAt: now,
      })
      setAnsweredKey(`${siteId}|${key}`)
    })

    return () => controller.abort()
  }, [siteId, timezone, refreshKey])

  // Refetch everything (the Refresh button, and the Retry buttons on the cards).
  // Not polling: it only runs when the user asks.
  const refresh = useCallback(() => setRefreshKey((n) => n + 1), [])

  return { ...data, refreshing, refresh }
}

// Today's value decides the card's state. Yesterday's is a bonus: if it failed,
// the card still shows today's number, just without the ▲/▼ badge.
function compare(today: PromiseSettledResult<number>, yesterday: PromiseSettledResult<number>): Loadable<Comparison> {
  if (today.status === 'rejected') return failed(today.reason)
  return {
    status: 'success',
    data: { today: today.value, yesterday: yesterday.status === 'fulfilled' ? yesterday.value : null },
  }
}

function failed(reason: unknown): { status: 'error'; error: string } {
  return { status: 'error', error: reason instanceof Error ? reason.message : 'Something went wrong.' }
}
