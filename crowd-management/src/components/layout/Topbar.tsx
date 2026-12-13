import { useLocation } from 'react-router'
import { useAuth } from '../../context/useAuth'
import { Icon } from '../common/Icon'
import { SitePicker } from './SitePicker'

const titles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/entries': 'Crowd Entries',
}

export function Topbar() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()

  return (
    <header className="topbar">
      <h1 className="topbar__title">{titles[pathname] ?? 'Crowd Management'}</h1>

      <div className="topbar__right">
        <SitePicker />
        {/* Phase 8 adds the live connection dot here. */}

        {user && (
          <div className="topbar__user" title={user.email}>
            <span className="topbar__avatar" aria-hidden="true">
              {initials(user.name)}
            </span>
            <span className="topbar__name">{user.name}</span>
          </div>
        )}

        <button type="button" className="button button--ghost" onClick={() => logout('user')}>
          <Icon name="logout" size={16} />
          Log out
        </button>
      </div>
    </header>
  )
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '')).toUpperCase() || '?'
}
