// Phase 7.1 — people inside, hour by hour, today (solid) vs yesterday (dashed).
// Answers "is today busier than yesterday?" at a glance.

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { OccupancySeries } from '../../hooks/useDashboard'
import { formatNumber } from '../../lib/format'
import { DAY_MS, formatInTz } from '../../lib/time'
import { axisTick, chartColors } from './chartTheme'
import { DataTableToggle } from './DataTableToggle'
import { TimeTooltip } from './TimeTooltip'

interface Row {
  time: number
  today: number
  yesterday: number | null
}

export function OccupancyChart({ series, timezone }: { series: OccupancySeries; timezone: string }) {
  // Yesterday's 14:00 lines up with today's 14:00: shift it by one day.
  const yesterdayByTime = new Map((series.yesterday ?? []).map((p) => [p.time + DAY_MS, p.count]))

  const rows: Row[] = series.today.map((p) => ({
    time: p.time,
    today: round1(p.count),
    yesterday: yesterdayByTime.has(p.time) ? round1(yesterdayByTime.get(p.time)!) : null,
  }))

  const lastTime = rows.at(-1)?.time
  const hasYesterday = rows.some((r) => r.yesterday != null)

  return (
    <>
      <ul className="legend" aria-label="Legend">
        <li>
          <span className="legend__line" style={{ background: chartColors.primary }} aria-hidden="true" />
          Today
        </li>
        {hasYesterday && (
          <li>
            <span className="legend__line legend__line--dashed" style={{ color: chartColors.comparison }} aria-hidden="true" />
            Yesterday, same hours
          </li>
        )}
      </ul>

      <div className="chart-frame" role="img" aria-label={describe(rows, timezone)}>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
            <CartesianGrid stroke={chartColors.grid} vertical={false} />
            <XAxis
              dataKey="time"
              tickFormatter={(t: number) => formatInTz(t, timezone)}
              tick={axisTick}
              tickLine={false}
              axisLine={{ stroke: chartColors.axis }}
              interval="preserveStartEnd"
              minTickGap={28}
            />
            <YAxis
              domain={paddedDomain(rows)}
              allowDecimals={false}
              tickCount={6}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              content={(props) => (
                <TimeTooltip {...props} timezone={timezone} lastTime={lastTime} unit="people" order={['today', 'yesterday']} />
              )}
              cursor={{ stroke: chartColors.axis }}
            />
            {hasYesterday && (
              <Line
                type="monotone"
                dataKey="yesterday"
                name="Yesterday"
                stroke={chartColors.comparison}
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
                activeDot={{ r: 4, stroke: chartColors.surface, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}
            <Line
              type="monotone"
              dataKey="today"
              name="Today"
              stroke={chartColors.primary}
              strokeWidth={2}
              // With only 1–2 hours of data (just after midnight) a line is invisible: show dots.
              dot={rows.length < 3 ? { r: 4 } : false}
              activeDot={{ r: 5, stroke: chartColors.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <DataTableToggle
        caption="People inside per hour, today and yesterday"
        columns={[{ label: 'Hour (site time)' }, { label: 'Today' }, { label: 'Yesterday' }]}
        rows={rows.map((r) => [
          formatInTz(r.time, timezone) + (r.time === lastTime ? ' (so far)' : ''),
          formatNumber(r.today),
          formatNumber(r.yesterday),
        ])}
      />
    </>
  )
}

const round1 = (n: number) => Math.round(n * 10) / 10

// The simulator keeps occupancy between ~110 and ~120 all day. With the axis starting
// at 0 that's a flat line, so the axis fits the data with some room above and below.
// (Fine for a LINE chart; an area or bar chart would have to start at 0.)
function paddedDomain(rows: Row[]): [number, number] {
  const values = rows.flatMap((r) => (r.yesterday == null ? [r.today] : [r.today, r.yesterday]))
  if (!values.length) return [0, 10]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max((max - min) * 0.25, 5)
  // Round out to a multiple of 5 (or 10 for big numbers), so the axis reads 105, 110, 115…
  const step = max > 200 ? 10 : 5
  return [Math.max(0, Math.floor((min - pad) / step) * step), Math.ceil((max + pad) / step) * step]
}

// A one-sentence summary for screen readers.
function describe(rows: Row[], timezone: string): string {
  if (!rows.length) return 'No occupancy data.'
  const peak = rows.reduce((a, b) => (b.today > a.today ? b : a))
  const last = rows.at(-1)!
  return `People inside per hour today. Peak ${formatNumber(peak.today)} at ${formatInTz(peak.time, timezone)}, now ${formatNumber(last.today)}.`
}
