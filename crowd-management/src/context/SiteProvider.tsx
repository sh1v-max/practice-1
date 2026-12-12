// Phase 4.2 — loads GET /api/sites once after login and remembers the selected site.
// It lives inside the protected layout, so it only runs when there's a token.

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getSites } from '../api/sites'
import type { Site } from '../types/api'
import { SiteContext, type SiteContextValue } from './siteContext'

// Which site was picked last time. Not sensitive, so localStorage is fine
// (it should survive closing the tab, unlike the token).
const SITE_KEY = 'cms:siteId'

export function SiteProvider({ children }: { children: ReactNode }) {
  const [sites, setSites] = useState<Site[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(() => localStorage.getItem(SITE_KEY))
  const [status, setStatus] = useState<SiteContextValue['status']>('loading')
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0) // bump to retry

  useEffect(() => {
    const controller = new AbortController()

    getSites(controller.signal)
      .then((list) => {
        setSites(list)
        setStatus('ready')
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return // unmounted or retried: ignore
        setError(err instanceof Error ? err.message : 'Could not load the sites.')
        setStatus('error')
      })

    // StrictMode runs effects twice in dev: the first request is cancelled here.
    return () => controller.abort()
  }, [attempt])

  // The saved site if it still exists, otherwise the first one.
  const selectedSite = useMemo(
    () => sites.find((s) => s.siteId === selectedId) ?? sites[0] ?? null,
    [sites, selectedId],
  )

  const setSelectedSiteId = useCallback((siteId: string) => {
    setSelectedId(siteId)
    localStorage.setItem(SITE_KEY, siteId)
  }, [])

  // Retry: back to "loading" right away (from the click, not from the effect), then refetch.
  const reload = useCallback(() => {
    setStatus('loading')
    setError(null)
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo<SiteContextValue>(
    () => ({ sites, selectedSite, setSelectedSiteId, status, error, reload }),
    [sites, selectedSite, setSelectedSiteId, status, error, reload],
  )

  return <SiteContext value={value}>{children}</SiteContext>
}
