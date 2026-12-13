// The loading / error / empty pieces every card and page reuses (Phase 7.4 + 10.5).

import { Icon } from './Icon'
import './States.css'

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="state state--center" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="state__text">{label}</span>
    </div>
  )
}

// A grey shimmering block shown while a card loads. Purely visual.
export function Skeleton({ height = 16, width = '100%' }: { height?: number; width?: number | string }) {
  return <span className="skeleton" style={{ height, width }} aria-hidden="true" />
}

export function ErrorBox({ message, onRetry, compact = false }: { message: string; onRetry?: () => void; compact?: boolean }) {
  return (
    <div className={`state state--error${compact ? ' state--compact' : ' state--center'}`} role="alert">
      <Icon name="alert" size={compact ? 16 : 20} />
      <span className="state__text">{message}</span>
      {onRetry && (
        <button type="button" className="button button--small" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  )
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="state state--center state--empty">
      <span className="state__text">{message}</span>
    </div>
  )
}
