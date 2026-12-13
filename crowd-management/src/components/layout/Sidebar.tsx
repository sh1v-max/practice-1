import { NavLink } from 'react-router'
import { Icon, type IconName } from '../common/Icon'

const links: { to: string; label: string; icon: IconName }[] = [
  { to: '/dashboard', label: 'Overview', icon: 'overview' },
  { to: '/entries', label: 'Crowd Entries', icon: 'list' },
]

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__logo">
          <Icon name="logo" size={20} />
        </span>
        <span className="sidebar__name">
          Crowd
          <br />
          Management
        </span>
      </div>

      <nav aria-label="Main">
        <ul className="sidebar__nav">
          {links.map((link) => (
            <li key={link.to}>
              {/* NavLink adds class "active" and aria-current="page" on the current page. */}
              <NavLink to={link.to} className="sidebar__link">
                <Icon name={link.icon} />
                {link.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  )
}
