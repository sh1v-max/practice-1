import { Link } from 'react-router'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function NotFoundPage() {
  useDocumentTitle('Page not found')

  return (
    <main className="not-found">
      <p className="not-found__code">404</p>
      <h1>This page doesn't exist</h1>
      <Link className="button button--primary" to="/dashboard">
        Go to the overview
      </Link>
    </main>
  )
}
