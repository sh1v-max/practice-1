// The hover box for both time charts: "14:00–15:00" + one row per line.
// Times are shown in the SITE's timezone, like the axis.

import type { TooltipContentProps } from 'recharts'
import { formatNumber } from '../../lib/format'
import { formatInTz, HOUR_MS } from '../../lib/time'

type Props = TooltipContentProps & {
  timezone: string
  lastTime: number | undefined // the current, unfinished hour
  unit: string
  order?: string[] // dataKeys in the order to list them (default: the order the lines are drawn)
}

export function TimeTooltip({ active, payload, label, timezone, lastTime, unit, order }: Props) {
  if (!active || !payload?.length || typeof label !== 'number') return null

  const rank = (key: unknown) => (order ? order.indexOf(String(key)) : 0)
  const items = payload.filter((item) => item.value != null).sort((a, b) => rank(a.dataKey) - rank(b.dataKey))

  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__title">
        {formatInTz(label, timezone)}–{formatInTz(label + HOUR_MS, timezone)}
        {label === lastTime && <span className="chart-tooltip__note"> (so far)</span>}
      </p>
      <ul>
        {items.map((item) => (
            <li key={String(item.dataKey)}>
              <span className="chart-tooltip__swatch" style={{ background: item.color }} aria-hidden="true" />
              <span className="chart-tooltip__name">{item.name}</span>
              <span className="chart-tooltip__value">
                {formatNumber(Number(item.value))} {unit}
              </span>
            </li>
          ))}
      </ul>
    </div>
  )
}
