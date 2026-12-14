// Phase 5 — turning numbers into text people can read at a glance.

const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

// 7431 → "7,431". null/undefined/NaN → "—" (a dash, never "NaN" on screen).
export function formatNumber(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—'
  return integer.format(value)
}

// Minutes (a decimal from the API) → "22m 11s", "1h 12m", "45s".
export function formatDwell(minutes: number | null | undefined): string {
  if (minutes == null || Number.isNaN(minutes)) return '—'
  const totalSeconds = Math.round(minutes * 60)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

// % change from `previous` to `current`. null when there's nothing fair to compare
// against (no data yesterday, or yesterday was 0: dividing by 0 would give Infinity%).
export function percentChange(current: number | null | undefined, previous: number | null | undefined): number | null {
  if (current == null || previous == null || Number.isNaN(current) || Number.isNaN(previous)) return null
  if (previous === 0) return null
  return ((current - previous) / previous) * 100
}

// 4.237 → "4.2%" (no sign: the ▲/▼ arrow shows the direction).
export function formatPercent(value: number): string {
  return `${Math.abs(value).toFixed(1)}%`
}

// The share of `part` in `total` as a whole-number %, e.g. 0.553 → "55%".
export function formatShare(part: number, total: number): string {
  if (total <= 0) return '—'
  return `${Math.round((part / total) * 100)}%`
}
