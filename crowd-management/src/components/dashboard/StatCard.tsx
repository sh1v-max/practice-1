// Phase 6.2 — one summary number with its comparison. Draws only, no fetching.

import type { ReactNode } from 'react'
import { Icon, type IconName } from '../common/Icon'
import { ErrorBox, Skeleton } from '../common/States'
import { ChangeBadge } from './ChangeBadge'

interface StatCardProps {
  title: string
  icon: IconName
  info?: string // a short explanation behind the ⓘ, e.g. "counts entries, not unique people"
  status: 'loading' | 'error' | 'success'
  error?: string
  value?: ReactNode
  change?: number | null
  compareLabel?: string // e.g. "vs yesterday, same time"
  footnote?: ReactNode
  onRetry?: () => void
}

export function StatCard({ title, icon, info, status, error, value, change = null, compareLabel, footnote, onRetry }: StatCardProps) {
  return (
    <section className="card stat-card" aria-busy={status === 'loading'}>
      <header className="stat-card__header">
        <span className="stat-card__icon">
          <Icon name={icon} size={18} />
        </span>
        <h2 className="stat-card__title">{title}</h2>
        {info && (
          // A real button so it can be reached with Tab; the tip shows on hover AND on focus.
          <button type="button" className="info" aria-label={`About ${title}: ${info}`} data-tip={info}>
            <span aria-hidden="true">i</span>
          </button>
        )}
      </header>

      {status === 'loading' && (
        <div className="stat-card__body">
          <Skeleton height={36} width="55%" />
          <Skeleton height={14} width="70%" />
        </div>
      )}

      {status === 'error' && (
        <div className="stat-card__body">
          <ErrorBox compact message={error ?? 'Could not load this number.'} onRetry={onRetry} />
        </div>
      )}

      {status === 'success' && (
        <div className="stat-card__body">
          <p className="stat-card__value">{value}</p>
          <p className="stat-card__compare">
            <ChangeBadge change={change} />
            {compareLabel && <span>{compareLabel}</span>}
          </p>
          {footnote && <p className="stat-card__footnote">{footnote}</p>}
        </div>
      )}
    </section>
  )
}
