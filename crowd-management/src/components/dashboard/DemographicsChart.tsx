// Phase 7.2 — men and women inside, hour by hour, today.

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatNumber } from '../../lib/format'
import { formatInTz } from '../../lib/time'
import type { DemographicsPoint } from '../../types/api'
import { axisTick, chartColors } from './chartTheme'
import { DataTableToggle } from './DataTableToggle'
import { TimeTooltip } from './TimeTooltip'

export function DemographicsChart({ points, timezone }: { points: DemographicsPoint[]; timezone: string }) {
  const rows = points.map((p) => ({ time: p.time, male: round1(p.male), female: round1(p.female) }))
  const lastTime = rows.at(-1)?.time
  const showDots = rows.length < 3

  return (
    <>
      <ul className="legend" aria-label="Legend">
        <li>
          <span className="legend__line" style={{ background: chartColors.primary }} aria-hidden="true" />
          Male
        </li>
        <li>
          <span className="legend__line" style={{ background: chartColors.secondary }} aria-hidden="true" />
          Female
        </li>
      </ul>

      <div className="chart-frame" role="img" aria-label="Average number of men and women inside per hour, today.">
        <ResponsiveContainer width="100%" height={260}>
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
              domain={[0, 'auto']}
              allowDecimals={false}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip
              content={(props) => <TimeTooltip {...props} timezone={timezone} lastTime={lastTime} unit="people" />}
              cursor={{ stroke: chartColors.axis }}
            />
            <Line
              type="monotone"
              dataKey="male"
              name="Male"
              stroke={chartColors.primary}
              strokeWidth={2}
              dot={showDots ? { r: 4 } : false}
              activeDot={{ r: 5, stroke: chartColors.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="female"
              name="Female"
              stroke={chartColors.secondary}
              strokeWidth={2}
              dot={showDots ? { r: 4 } : false}
              activeDot={{ r: 5, stroke: chartColors.surface, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <DataTableToggle
        caption="Men and women inside per hour, today"
        columns={[{ label: 'Hour (site time)' }, { label: 'Male' }, { label: 'Female' }]}
        rows={rows.map((r) => [
          formatInTz(r.time, timezone) + (r.time === lastTime ? ' (so far)' : ''),
          formatNumber(r.male),
          formatNumber(r.female),
        ])}
      />
    </>
  )
}

const round1 = (n: number) => Math.round(n * 10) / 10
