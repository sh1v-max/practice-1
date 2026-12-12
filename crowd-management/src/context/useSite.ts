import { useContext } from 'react'
import type { Site } from '../types/api'
import { SiteContext, type SiteContextValue } from './siteContext'

export function useSite(): SiteContextValue {
  const value = useContext(SiteContext)
  if (!value) throw new Error('useSite must be used inside <SiteProvider>')
  return value
}

// For pages: the layout only renders a page once a site is selected,
// so inside a page the site is never null.
export function useSelectedSite(): Site {
  const { selectedSite } = useSite()
  if (!selectedSite) throw new Error('useSelectedSite: no site selected yet')
  return selectedSite
}
