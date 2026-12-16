// ▲ 4.2% / ▼ 3.1% / — : the comparison with yesterday.
// Colour is never the only signal: there's always an arrow and words for screen readers.

import { formatPercent } from '../../lib/format'

export function ChangeBadge({ change }: { change: number | null }) {
  if (change == null) {
    return (
      <span className="change change--none" title="No data from yesterday to compare with">
        —<span className="visually-hidden"> no comparison with yesterday</span>
      </span>
    )
  }

  // Under 0.05% rounds to "0.0%": call it flat rather than showing a tiny arrow.
  if (Math.abs(change) < 0.05) {
    return (
      <span className="change change--flat">
        <span aria-hidden="true">→</span> 0.0%
        <span className="visually-hidden"> same as yesterday</span>
      </span>
    )
  }

  const up = change > 0
  return (
    <span className={`change ${up ? 'change--up' : 'change--down'}`}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span> {formatPercent(change)}
      <span className="visually-hidden">{up ? ' higher' : ' lower'} than yesterday</span>
    </span>
  )
}
