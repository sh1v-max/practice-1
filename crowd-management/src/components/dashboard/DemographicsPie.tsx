// Phase 7.3 — the male / female split as a donut.
//
// The API gives hourly AVERAGES of people inside (no total), so the split is
// "on average, what share of the people inside today were men / women",
// not "how many visitors". The subtitle says so.

import { Pie, PieChart, ResponsiveContainer } from 'recharts'
import { formatNumber } from '../../lib/format'
import type { DemographicsPoint } from '../../types/api'
import { chartColors } from './chartTheme'

export function DemographicsPie({ points }: { points: DemographicsPoint[] }) {
  const avgMale = average(points.map((p) => p.male))
  const avgFemale = average(points.map((p) => p.female))
  const total = avgMale + avgFemale

  // Round once and derive the other, so the two always add up to exactly 100%.
  const malePct = total > 0 ? Math.round((avgMale / total) * 100) : 0
  const femalePct = total > 0 ? 100 - malePct : 0

  const slices = [
    { name: 'Male', value: avgMale, pct: malePct, fill: chartColors.primary },
    { name: 'Female', value: avgFemale, pct: femalePct, fill: chartColors.secondary },
  ]

  return (
    <div className="pie">
      <div
        className="pie__chart"
        role="img"
        aria-label={`Today on average ${malePct}% of people inside were male and ${femalePct}% female.`}
      >
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="92%"
              startAngle={90}
              endAngle={-270}
              // A 2px gap in the surface colour between the two slices.
              stroke={chartColors.surface}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pie__center" aria-hidden="true">
          <span className="pie__center-value">{formatNumber(total)}</span>
          <span className="pie__center-label">avg inside</span>
        </div>
      </div>

      <ul className="pie__legend">
        {slices.map((s) => (
          <li key={s.name}>
            <span className="pie__swatch" style={{ background: s.fill }} aria-hidden="true" />
            <span className="pie__name">{s.name}</span>
            <span className="pie__pct">{s.pct}%</span>
            <span className="pie__count">≈ {formatNumber(s.value)} people on average</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function average(values: number[]): number {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0
}
