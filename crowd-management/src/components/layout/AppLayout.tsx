// Phase 4.1 — Sidebar + Topbar + the current page (<Outlet />).
// The site list loads here, once, for every page. A page is only rendered
// once a site is selected, so pages never have to handle "no site yet".

import { Outlet } from 'react-router'
import { SiteProvider } from '../../context/SiteProvider'
import { useSite } from '../../context/useSite'
import { EmptyState, ErrorBox, Spinner } from '../common/States'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import './AppLayout.css'

export function AppLayout() {
  return (
    <SiteProvider>
      <div className="app-shell">
        <Sidebar />
        <div className="app-main">
          <Topbar />
          <main className="app-content">
            <SiteGate />
          </main>
        </div>
      </div>
    </SiteProvider>
  )
}

function SiteGate() {
  const { status, error, reload, selectedSite } = useSite()

  if (status === 'loading') return <Spinner label="Loading sites…" />
  if (status === 'error') return <ErrorBox message={error ?? 'Could not load the sites.'} onRetry={reload} />
  if (!selectedSite) return <EmptyState message="Your account has no sites yet." />
  return <Outlet />
}
