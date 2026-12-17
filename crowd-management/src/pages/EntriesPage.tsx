// Phase 9 builds the real table here (paginated entry/exit records).
// For now the page exists so the sidebar link and the route work.

import { EmptyState } from '../components/common/States'
import { useSelectedSite } from '../context/useSite'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function EntriesPage() {
  useDocumentTitle('Crowd Entries')
  const site = useSelectedSite()

  return (
    <section className="card">
      <EmptyState message={`The entry/exit table for ${site.name} comes in Phase 9.`} />
    </section>
  )
}
