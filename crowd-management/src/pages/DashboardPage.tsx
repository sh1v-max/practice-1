// Phase 6 + 7 — the Overview page: three numbers at the top, charts below.
// This page only WIRES things: useDashboard fetches, the components draw.

import { Icon } from '../components/common/Icon'
import { ChartCard } from '../components/dashboard/ChartCard'
import { DemographicsChart } from '../components/dashboard/DemographicsChart'
import { DemographicsPie } from '../components/dashboard/DemographicsPie'
import { OccupancyChart } from '../components/dashboard/OccupancyChart'
import { StatCard } from '../components/dashboard/StatCard'
import { useSelectedSite } from '../context/useSite'
import { useDashboard } from '../hooks/useDashboard'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { formatDwell, formatNumber, percentChange } from '../lib/format'
import { formatInTz, utcOffsetLabel } from '../lib/time'
import './DashboardPage.css'

const COMPARE_LABEL = 'vs yesterday, same time'

export function DashboardPage() {
  useDocumentTitle('Overview')
  const site = useSelectedSite()
  const { footfall, dwell, occupancy, demographics, range, updatedAt, refreshing, refresh } = useDashboard(site)
  const tz = site.timezone

  // "Live occupancy" starts from the current hour's bucket. Phase 8 will keep it
  // up to date with the socket's live_occupancy events.
  const occNow = occupancy.status === 'success' ? occupancy.data.today.at(-1)?.count : undefined
  const occYesterday = occupancy.status === 'success' ? occupancy.data.yesterday?.at(-1)?.count : undefined

  // "Today 00:00–14:05" once we know the exact window the numbers cover.
  const todayLabel = range ? `Today ${formatInTz(range.fromUtc, tz)}–${formatInTz(range.toUtc, tz)}` : 'Today'

  return (
    <div className="dashboard">
      <div className="dashboard__header">
        <div>
          <h2 className="dashboard__site">{site.name}</h2>
          <p className="dashboard__meta">
            {site.city}, {site.country} · {todayLabel} · site time ({utcOffsetLabel(tz)})
          </p>
        </div>

        <div className="dashboard__actions">
          {updatedAt && (
            <span className="dashboard__updated" aria-live="polite">
              Updated {formatInTz(updatedAt, tz, 'HH:mm:ss')}
            </span>
          )}
          <button type="button" className="button" onClick={refresh} disabled={refreshing}>
            <span className={refreshing ? 'spin' : undefined}>
              <Icon name="refresh" size={16} />
            </span>
            {!refreshing ? 'Refresh' : updatedAt ? 'Refreshing…' : 'Loading…'}
          </button>
        </div>
      </div>

      <div className="stat-grid">
        <StatCard
          title="Live occupancy"
          icon="people"
          info="People inside the site right now: the average for the current hour so far."
          status={occupancy.status === 'success' && occNow == null ? 'error' : occupancy.status}
          error={occupancy.status === 'error' ? occupancy.error : 'No occupancy data for this hour yet.'}
          value={formatNumber(occNow)}
          change={percentChange(occNow, occYesterday)}
          compareLabel="vs same hour yesterday"
          onRetry={refresh}
        />
        <StatCard
          title="Today's footfall"
          icon="entry"
          info="Total entries since midnight (site time). Someone who enters twice counts twice."
          status={footfall.status}
          error={footfall.status === 'error' ? footfall.error : undefined}
          value={footfall.status === 'success' ? formatNumber(footfall.data.today) : undefined}
          change={footfall.status === 'success' ? percentChange(footfall.data.today, footfall.data.yesterday) : null}
          compareLabel={COMPARE_LABEL}
          onRetry={refresh}
        />
        <StatCard
          title="Avg dwell time"
          icon="clock"
          info="How long a visit lasted on average, for visits today."
          status={dwell.status}
          error={dwell.status === 'error' ? dwell.error : undefined}
          value={dwell.status === 'success' ? formatDwell(dwell.data.today) : undefined}
          change={dwell.status === 'success' ? percentChange(dwell.data.today, dwell.data.yesterday) : null}
          compareLabel={COMPARE_LABEL}
          onRetry={refresh}
        />
      </div>

      <ChartCard
        title="Occupancy over time"
        subtitle="Average number of people inside, per hour (site time)"
        status={occupancy.status}
        error={occupancy.status === 'error' ? occupancy.error : undefined}
        isEmpty={occupancy.status === 'success' && occupancy.data.today.length === 0}
        onRetry={refresh}
        height={316}
      >
        {occupancy.status === 'success' && <OccupancyChart series={occupancy.data} timezone={tz} />}
      </ChartCard>

      <div className="chart-grid">
        <ChartCard
          title="Demographics over time"
          subtitle="Average number of men and women inside, per hour"
          status={demographics.status}
          error={demographics.status === 'error' ? demographics.error : undefined}
          isEmpty={demographics.status === 'success' && demographics.data.length === 0}
          onRetry={refresh}
          height={296}
        >
          {demographics.status === 'success' && <DemographicsChart points={demographics.data} timezone={tz} />}
        </ChartCard>

        <ChartCard
          title="Gender split today"
          subtitle="Share of the people inside, averaged over today's hours"
          status={demographics.status}
          error={demographics.status === 'error' ? demographics.error : undefined}
          isEmpty={demographics.status === 'success' && demographics.data.length === 0}
          onRetry={refresh}
          height={296}
        >
          {demographics.status === 'success' && <DemographicsPie points={demographics.data} />}
        </ChartCard>
      </div>
    </div>
  )
}
