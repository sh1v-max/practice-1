// Phase 7.4 — the frame around every chart: title, subtitle, and the
// loading / error / empty states, so each chart component only draws the chart.

import type { ReactNode } from 'react'
import { EmptyState, ErrorBox, Skeleton } from '../common/States'

interface ChartCardProps {
  title: string
  subtitle?: ReactNode
  status: 'loading' | 'error' | 'success'
  error?: string
  isEmpty?: boolean
  emptyMessage?: string
  onRetry?: () => void
  height?: number
  className?: string
  children?: ReactNode
}

export function ChartCard({
  title,
  subtitle,
  status,
  error,
  isEmpty = false,
  emptyMessage = 'No data for this period yet.',
  onRetry,
  height = 280,
  className = '',
  children,
}: ChartCardProps) {
  return (
    <section className={`card chart-card ${className}`} aria-busy={status === 'loading'}>
      <header className="chart-card__header">
        <h2 className="chart-card__title">{title}</h2>
        {subtitle && <p className="chart-card__subtitle">{subtitle}</p>}
      </header>

      <div className="chart-card__body" style={{ minHeight: height }}>
        {status === 'loading' && <Skeleton height={height} />}
        {status === 'error' && <ErrorBox message={error ?? 'Could not load this chart.'} onRetry={onRetry} />}
        {status === 'success' && (isEmpty ? <EmptyState message={emptyMessage} /> : children)}
      </div>
    </section>
  )
}
