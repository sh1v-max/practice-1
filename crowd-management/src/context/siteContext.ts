// Phase 4.2 — the shape of the site context: the list of sites and which one is selected.

import { createContext } from 'react'
import type { Site } from '../types/api'

export interface SiteContextValue {
  sites: Site[]
  selectedSite: Site | null
  setSelectedSiteId: (siteId: string) => void
  status: 'loading' | 'error' | 'ready'
  error: string | null
  reload: () => void
}

export const SiteContext = createContext<SiteContextValue | null>(null)
