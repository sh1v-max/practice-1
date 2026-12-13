// Phase 4.3 — a plain <select>: keyboard and screen-reader friendly for free.

import { useId } from 'react'
import { useSite } from '../../context/useSite'
import { Icon } from '../common/Icon'

export function SitePicker() {
  const { sites, selectedSite, setSelectedSiteId } = useSite()
  const id = useId()

  if (!selectedSite) return null

  // One site only: nothing to choose, just show its name.
  if (sites.length === 1) {
    return (
      <p className="site-picker site-picker--single">
        <Icon name="pin" size={16} />
        {selectedSite.name}
      </p>
    )
  }

  return (
    <div className="site-picker">
      <label htmlFor={id} className="site-picker__label">
        <Icon name="pin" size={16} />
        <span>Site</span>
      </label>
      <select
        id={id}
        className="site-picker__select"
        value={selectedSite.siteId}
        onChange={(e) => setSelectedSiteId(e.target.value)}
      >
        {sites.map((site) => (
          <option key={site.siteId} value={site.siteId}>
            {site.name} · {site.city}
          </option>
        ))}
      </select>
    </div>
  )
}
