# Crowd Management System: build walkthrough

The full plan for the Kloudspot take-home, from an empty Vite app to a deployed, submitted project.
Work through it top to bottom. Each phase ends with a "done when" check, so you know when to move on.

Sources: the problem statement PDF, and the Swagger spec (read from
`https://hiring-dev.internal.kloudspot.com/api-docs/swagger-ui-init.js` on 2026-12-16).
Nothing below has been checked against the live API yet: that's Phase 0.

---

## Contents

1. [What they're grading](#1-what-theyre-grading)
2. [The API in one place](#2-the-api-in-one-place)
3. [Decisions up front](#3-decisions-up-front)
4. [Phase 0: probe the real API](#phase-0-probe-the-real-api-1-h)
5. [Phase 1: project setup](#phase-1-project-setup-1-h)
6. [Phase 2: API layer + types](#phase-2-api-layer--types-2-h)
7. [Phase 3: auth, login page, protected routes](#phase-3-auth-login-page-protected-routes-23-h)
8. [Phase 4: app layout + site picker](#phase-4-app-layout--site-picker-2-h)
9. [Phase 5: time helpers (the tricky bit)](#phase-5-time-helpers-the-tricky-bit-1-h)
10. [Phase 6: dashboard summary cards](#phase-6-dashboard-summary-cards-3-h)
11. [Phase 7: charts](#phase-7-charts-3-h)
12. [Phase 8: live updates with Socket.IO](#phase-8-live-updates-with-socketio-3-h)
13. [Phase 9: Crowd Entries page](#phase-9-crowd-entries-page-3-h)
14. [Phase 10: polish, states, accessibility](#phase-10-polish-states-accessibility-23-h)
15. [Phase 11: security pass](#phase-11-security-pass-30-min)
16. [Phase 12: deploy](#phase-12-deploy-1-h)
17. [Phase 13: README + submission](#phase-13-readme--submission-1-h)
18. [Final test checklist](#final-test-checklist)
19. [Questions to ask Kloudspot](#questions-to-ask-kloudspot)
20. [Time budget](#time-budget)

---

## 1. What they're grading

The PDF's own success line: *a user can log in, view live and historical occupancy, understand demographic distribution, and inspect individual entry/exit records through the provided APIs.*

So the four things that must work, in order of importance:

| # | Must work | Where |
|---|---|---|
| 1 | Login → dashboard, bad login → inline error, every other page needs login | Phase 3 |
| 2 | Live occupancy, today's footfall, average dwell time, each compared to yesterday | Phase 6 + 8 |
| 3 | Occupancy over time chart + male/female over time chart | Phase 7 |
| 4 | Paginated entry/exit table with dwell time per visitor | Phase 9 |

Plus the non-functional bits they listed: real-time via Socket.IO (no polling), dashboard loads in 2–5 s, token never logged or exposed, looks right on desktop sizes, low cognitive load, deployed somewhere public.

What they explicitly **don't** care about: pixel-perfect styling beyond the Figma, the backend, cameras, the database. Don't spend time there.

What usually separates a good take-home from an average one: loading / empty / error states everywhere, clean folder structure, typed API responses, a README that states assumptions, and a live link that actually works.

---

## 2. The API in one place

Base URL: `https://hiring-dev.internal.kloudspot.com` (the PDF breaks some links as `hiringdev`, the real host has the hyphen).

Auth: `Authorization: Bearer <JWT>` on everything except login and `/api/health`.
Times in requests: **UTC epoch milliseconds** (`Date.now()` style numbers).

| Method + path | Body | Response (from Swagger) |
|---|---|---|
| `POST /api/auth/login` | `{ email, password }` | "JWT token": **field name not documented** (Phase 0) · 401 bad creds |
| `GET /api/health` | – | `"OK"` (public) |
| `GET /api/health/secure` | – | "OK with user info" (good for checking a token) |
| `GET /api/sites` | – | `[{ siteId, name, timezone, country, city, zones: [{ zoneId, name, securityLevel: 'high'\|'medium'\|'low' }] }]` |
| `GET /api/sites/{id}` | – | one site, or 404 `{ errorMessage }` |
| `POST /api/analytics/footfall` | `{ siteId, fromUtc, toUtc }` | `{ siteId, fromUtc, toUtc, footfall }`: count of **entry events**, not unique people |
| `POST /api/analytics/dwell` | same | `{ siteId, fromUtc, toUtc, avgDwellMinutes, dwellRecords }` |
| `POST /api/analytics/occupancy` | same | hourly buckets, "average people present per hour": **no schema** (Phase 0) |
| `POST /api/analytics/demographics` | same | male/female counts per hour bucket: **no schema** (Phase 0) |
| `POST /api/analytics/entry-exit` | same + `pageNumber` (1-based, default 1), `pageSize` (default 50) | `{ siteId, totalRecords, totalPages, pageNumber, pageSize, records: [...] }` |
| `GET /api/sim/start` | – | starts a simulator: 1000 fake people moving across sites, events over Socket.IO |
| `GET /api/sim/stop` | – | stops it |
| `POST /api/user/create` | `{ name, email }` | admin only, **not needed** for this task |

An entry-exit record:

```ts
{
  personId: string; personName: string;
  zoneId: string; zoneName: string; severity: string;
  entryUtc: number; entryLocal: string;
  exitUtc: number | null; exitLocal: string | null;   // null = still inside
  dwellMinutes: number | null;
}
```

Socket.IO events (from the PDF, **not in Swagger**):
- `alert`: an entry or exit happened in a zone/site. Carries action type (entry/exit), zone, site, severity.
- `live_occupancy`: up-to-date occupancy count for a zone or floor.

### Gaps in the docs (Phase 0 fills these)

1. Login response: which field holds the token? Does it return the user too? Does the token expire?
2. Occupancy and demographics: the actual JSON shape.
3. **Gender in entry-exit records:** the table needs a gender column, but the record schema has no gender field.
4. Socket.IO: the URL (the PDF example uses `http://localhost:4000`), whether it needs the token, the exact payload of each event.
5. CORS: will the API answer a browser on `localhost:5173` and on your Vercel domain?
6. The Figma link didn't come through in the PDF text. Its comments hold the cURL examples.

---

## 3. Decisions up front

Make these once, so you don't stop mid-build.

| Decision | Pick | Why |
|---|---|---|
| Framework | React 19 + Vite + TS (already set up) | The PDF's Angular snippet is only an example. React is what you know |
| Routing | `react-router` v7 | Three pages + a protected area + redirects. The standard choice |
| Charts | `recharts` | Declarative React components, line/area/pie out of the box, fine for hourly data |
| Socket | `socket.io-client` v4 | The server is Socket.IO, so a plain WebSocket won't speak its protocol |
| Timezones | `date-fns` + `@date-fns/tz` | "Today" must mean today **in the site's timezone**. Doing that by hand with `Date` is where bugs hide |
| Styling | Plain CSS with CSS variables (like DocMind) | No setup. Tailwind is fine too if you'd rather, just don't mix both |
| State | React context + hooks, no Redux | Two pieces of global state (auth, selected site). Everything else is per page |
| Token storage | `sessionStorage` | Survives a refresh, gone when the tab closes. `localStorage` is equally readable by XSS, but lingers. Say this in the README |
| Data fetching | Plain `fetch` in an `api/` layer + small hooks | Same pattern as DocMind. React Query is a nice extra, not required |

---

## Phase 0: probe the real API (~1 h)

**Why first:** three of the five data endpoints have undocumented responses, and if CORS is blocked nothing in the browser will work. Ten minutes of `curl` now saves hours of guessing.

Do this in a terminal (Git Bash). Put the credentials in shell variables so they don't land in a file:

```bash
export CM=https://hiring-dev.internal.kloudspot.com
export CM_EMAIL='test@test.com'
read -s CM_PASS          # type the password, press Enter (nothing is shown)
export CM_PASS
```

### 0.1 Login, and see the token's field name

```bash
curl -s -X POST "$CM/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$CM_EMAIL\",\"password\":\"$CM_PASS\"}"
```

Write down the shape (e.g. `{ token }` or `{ accessToken, user }`). Then save the token:

```bash
export TOKEN='<paste the token here>'
```

Also try a wrong password and note the exact 401 body: that's your inline error text.

**Decode the token** to see what's inside (a JWT's middle part is just base64 JSON, not secret):

```bash
echo "$TOKEN" | cut -d. -f2 | base64 -d 2>/dev/null; echo
```

Look for `exp` (expiry, in seconds), a role, a tenant/site id.

### 0.2 Sites

```bash
curl -s "$CM/api/sites" -H "Authorization: Bearer $TOKEN"
```

Note: how many sites, their `timezone`s, and whether the account sees all sites or only some (that's the "tenant" idea from the PDF).

### 0.3 Each analytics endpoint

Pick one `siteId` and a range (last 24 h):

```bash
export SITE='<siteId>'
export TO=$(($(date +%s) * 1000)); export FROM=$((TO - 86400000))
for ep in footfall dwell occupancy demographics; do
  echo "== $ep"
  curl -s -X POST "$CM/api/analytics/$ep" \
    -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
    -d "{\"siteId\":\"$SITE\",\"fromUtc\":$FROM,\"toUtc\":$TO}"
  echo
done
curl -s -X POST "$CM/api/analytics/entry-exit" \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d "{\"siteId\":\"$SITE\",\"fromUtc\":$FROM,\"toUtc\":$TO,\"pageNumber\":1,\"pageSize\":5}"
```

Write down: the occupancy bucket shape (time key? value key?), the demographics shape, **whether entry-exit records have a gender field**, and how long each call takes (`curl -w '%{time_total}\n'`). If everything is empty, the data may only exist while the simulator runs: try 0.5 first.

### 0.4 CORS

```bash
curl -s -i -X OPTIONS "$CM/api/analytics/footfall" \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: POST' \
  -H 'Access-Control-Request-Headers: content-type,authorization' | head -20
```

You want `Access-Control-Allow-Origin: *` or your origin in the reply. If it's missing, the browser will block every call → use the dev proxy in Phase 1.4 and the Vercel rewrite in Phase 12.

### 0.5 Socket.IO

Make a scratch folder **outside** the project (`npm init -y && npm i socket.io-client`) and a file `probe.mjs`:

```js
import { io } from 'socket.io-client';

const socket = io(process.env.CM, {
  transports: ['websocket'],
  auth: { token: process.env.TOKEN },   // harmless if the server ignores it
});

socket.on('connect', () => console.log('connected', socket.id));
socket.on('connect_error', (e) => console.log('connect_error', e.message));
socket.onAny((event, data) => console.log(event, JSON.stringify(data)));
setTimeout(() => process.exit(0), 60_000);
```

Run `node probe.mjs`, and in another terminal start the simulator:

```bash
curl -s "$CM/api/sim/start" -H "Authorization: Bearer $TOKEN"
```

Write down every event name and one full payload of each (`alert`, `live_occupancy`, anything else). Check whether `siteId` is in the payload (you'll need it to filter to the selected site).

If it won't connect on the API host: try without `auth`, then try the path `/socket.io` on another port, then ask Kloudspot (the PDF example used `localhost:4000`).

⚠️ The simulator is probably shared by every candidate. Don't spam start/stop. Leave it running while you work, and don't call `sim/stop` unless you started it.

### 0.6 Write it down

Create `API_NOTES.md` in the project with the real shapes and one example of each. You'll write TypeScript types from it in Phase 2. **No tokens or passwords in that file.**

**Done when:** you know the token field, the occupancy + demographics shapes, whether gender exists, whether CORS works, and the socket URL + event payloads.

---

## Phase 1: project setup (~1 h)

### 1.1 Clean the starter

- Delete `src/assets/hero.png`, the react/vite SVGs, and empty out `App.css` / `index.css`.
- `index.html`: set `<title>Crowd Management System</title>`, swap the favicon later.

### 1.2 Install

```bash
npm i react-router recharts socket.io-client date-fns @date-fns/tz
```

### 1.3 Environment

`.env` (already gitignored):

```
VITE_API_URL=https://hiring-dev.internal.kloudspot.com
VITE_SOCKET_URL=https://hiring-dev.internal.kloudspot.com
```

Plus a committed `.env.example` with the same keys. Remember: every `VITE_` value ends up **inside the shipped JavaScript**. URLs are fine there. Passwords never.

Read them in one file, `src/config.ts`:

```ts
export const API_URL = import.meta.env.VITE_API_URL ?? '';
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? API_URL;
```

### 1.4 Only if CORS failed in 0.4: a dev proxy

`vite.config.ts`:

```ts
server: {
  proxy: {
    '/api': { target: 'https://hiring-dev.internal.kloudspot.com', changeOrigin: true },
    '/socket.io': { target: 'https://hiring-dev.internal.kloudspot.com', changeOrigin: true, ws: true },
  },
},
```

…and set `VITE_API_URL=` (empty), so calls go to `/api/...` on the Vite server, which forwards them. **Why it works:** CORS is a browser rule. The proxy is a server, so the browser only ever talks to its own origin.

### 1.5 Folder structure

```
src/
  config.ts
  api/          client.ts (apiFetch), auth.ts, sites.ts, analytics.ts
  types/        api.ts (every request/response type)
  context/      AuthContext.tsx, SiteContext.tsx
  hooks/        useDashboard.ts, useEntries.ts, useLiveSocket.ts
  lib/          time.ts (ranges, formatting), format.ts (numbers, % change)
  components/
    layout/     AppLayout.tsx, Sidebar.tsx, Topbar.tsx, SitePicker.tsx
    common/     Card.tsx, Spinner.tsx, ErrorBox.tsx, EmptyState.tsx, ChangeBadge.tsx
    dashboard/  StatCard.tsx, OccupancyChart.tsx, DemographicsChart.tsx, DemographicsPie.tsx, AlertFeed.tsx
    entries/    EntriesTable.tsx, Pagination.tsx, EntriesFilters.tsx
  pages/        LoginPage.tsx, DashboardPage.tsx, EntriesPage.tsx, NotFoundPage.tsx
  App.tsx       routes
  main.tsx
```

Rule (same as DocMind): `api/` only fetches, `hooks/` hold state + async logic, `components/` only draw, `pages/` wire them together.

### 1.6 Git

`Practice 1` is already a git repo. For submission you'll want this as its **own** GitHub repo: run `git init` inside `crowd-management`, then commit after every phase.

**Done when:** `npm run dev` shows a blank page with your title, `npm run build` passes, the folders exist.

---

## Phase 2: API layer + types (~2 h)

### 2.1 Types (`types/api.ts`)

Write them from `API_NOTES.md` (the real responses), not from the Swagger guesses:

```ts
export interface Zone { zoneId: string; name: string; securityLevel: 'high' | 'medium' | 'low' }
export interface Site { siteId: string; name: string; timezone: string; country: string; city: string; zones: Zone[] }

export interface RangeRequest { siteId: string; fromUtc: number; toUtc: number }
export interface FootfallResponse extends RangeRequest { footfall: number }
export interface DwellResponse extends RangeRequest { avgDwellMinutes: number; dwellRecords: number }
// OccupancyResponse, DemographicsResponse: from Phase 0
export interface EntryRecord { /* see section 2 */ }
export interface EntriesResponse { siteId: string; totalRecords: number; totalPages: number; pageNumber: number; pageSize: number; records: EntryRecord[] }
```

### 2.2 One fetch wrapper (`api/client.ts`)

Every call goes through one function, so the token, JSON, and errors are handled in one place:

```ts
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

export async function apiFetch<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = sessionStorage.getItem('cms:token');
  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      ...(options.body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (res.status === 401) { onUnauthorized(); throw new ApiError(401, 'Your session expired. Please sign in again.'); }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new ApiError(res.status, data?.errorMessage ?? data?.message ?? `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}
```

`onUnauthorized` is wired up by the auth context in Phase 3: an expired token anywhere → back to login.

### 2.3 One function per endpoint (`api/analytics.ts` etc.)

```ts
export const getFootfall = (r: RangeRequest) => apiFetch<FootfallResponse>('/api/analytics/footfall', { method: 'POST', body: r });
export const getDwell = (r: RangeRequest) => apiFetch<DwellResponse>('/api/analytics/dwell', { method: 'POST', body: r });
export const getOccupancy = (r: RangeRequest) => apiFetch<OccupancyResponse>('/api/analytics/occupancy', { method: 'POST', body: r });
export const getDemographics = (r: RangeRequest) => apiFetch<DemographicsResponse>('/api/analytics/demographics', { method: 'POST', body: r });
export const getEntries = (r: RangeRequest & { pageNumber: number; pageSize: number }) =>
  apiFetch<EntriesResponse>('/api/analytics/entry-exit', { method: 'POST', body: r });
```

Login uses plain `fetch` (not `apiFetch`): there a 401 is an expected answer ("wrong password"), not "session expired".

### 2.4 Normalise the undocumented shapes

If occupancy/demographics come back in an awkward shape, convert them **once**, inside `api/analytics.ts`, into what the charts want:

```ts
export interface OccupancyPoint { time: number; count: number }
export interface DemographicsPoint { time: number; male: number; female: number }
```

Components then never see the raw API shape. If the API changes, one file changes.

**Done when:** a temporary button that calls each function prints sane data in the console (remove it afterwards).

---

## Phase 3: auth, login page, protected routes (~2–3 h)

### 3.1 AuthContext

Holds `token`, `isAuthenticated`, `login(email, password)`, `logout()`.

- `login`: POST `/api/auth/login` → on 200 save the token in `sessionStorage` + state → navigate to `/dashboard`. On 401 throw `'Invalid email or password'`. On network failure throw `'Can't reach the server. Check your connection.'`
- `logout`: remove the token, disconnect the socket, navigate to `/login`.
- On start: read the token from `sessionStorage`. If the JWT has an `exp`, check it. Expired = treat as logged out. (Decoding the payload to read `exp` is fine. It's only a UX shortcut. The server still verifies the signature.)
- Register `setUnauthorizedHandler(logout)` so any 401 logs out.

### 3.2 Routes (`App.tsx`)

```
/login          → LoginPage        (if already logged in → redirect /dashboard)
/               → redirect /dashboard
/dashboard      → DashboardPage    ┐ inside <ProtectedRoute> + <AppLayout>
/entries        → EntriesPage      ┘
*               → NotFoundPage (or redirect)
```

`ProtectedRoute`: no token → `<Navigate to="/login" replace state={{ from: location }} />`. After login, go back to `from` if there is one.

### 3.3 Login page: every requirement from the PDF

- Product branding + heading "Welcome to the Crowd Management System" (match the Figma).
- Email input: `type="email"`, `autoComplete="username"`, a real `<label>`.
- Password input: `type={show ? 'text' : 'password'}`, `autoComplete="current-password"`.
- **Visibility toggle**: a `<button type="button">` with `aria-label="Show password"` / `"Hide password"` and an eye icon. `type="button"` matters, otherwise it submits the form.
- Submit: disabled + "Signing in…" while the request runs (no double submit).
- **Inline error** under the form, `role="alert"` so screen readers announce it. Clear it when the user types again.
- Basic client checks before calling the API: empty email/password → inline message, no request.
- Enter submits (it does for free if it's a real `<form onSubmit>`).

**Done when:** a wrong password shows the inline error, the right one lands on `/dashboard`, a refresh keeps you logged in, opening `/entries` while logged out sends you to login and back again after, and logout works.

---

## Phase 4: app layout + site picker (~2 h)

### 4.1 Layout

Desktop dashboard pattern (check the Figma for the real one):

```
┌──────────┬───────────────────────────────────────────────┐
│  Logo    │  Overview            [Site ▾]   ● Live   [⎋] │ ← Topbar
│          ├───────────────────────────────────────────────┤
│ Overview │                                               │
│ Entries  │              <Outlet /> (the page)            │
│          │                                               │
└──────────┴───────────────────────────────────────────────┘
```

`AppLayout` = Sidebar + Topbar + `<Outlet />`. Sidebar links use `NavLink` so the current page is highlighted.

### 4.2 SiteContext

- On mount: `GET /api/sites` → keep the list.
- `selectedSite`: the saved one (`localStorage` key `cms:siteId`, not sensitive), or the first site.
- Expose `{ sites, selectedSite, setSelectedSiteId, loading, error }`.
- Every page reads `selectedSite` and refetches when it changes.

### 4.3 Site picker

A `<select>` (accessible for free) in the topbar showing `name · city`. Only one site → show the name, no dropdown.

**Done when:** the picker lists real sites, switching it is remembered after a refresh, and both pages can read the selected site.

---

## Phase 5: time helpers (the tricky bit) (~1 h)

**Why this matters:** the API takes UTC milliseconds, but "today" for a Dubai mall means midnight-to-now **in Dubai**, not in India and not in UTC. Get this wrong and footfall is off by hours, and the reviewer will notice.

`lib/time.ts`:

```ts
import { TZDate } from '@date-fns/tz';
import { startOfDay, subDays, format } from 'date-fns';

// Midnight → now, in the site's timezone, as UTC ms.
export function todayRange(tz: string) {
  const now = new TZDate(Date.now(), tz);
  return { fromUtc: startOfDay(now).getTime(), toUtc: now.getTime() };
}

// The same stretch of yesterday (midnight → same clock time), for a fair comparison.
export function yesterdaySameTimeRange(tz: string) {
  const now = new TZDate(Date.now(), tz);
  const y = subDays(now, 1);
  return { fromUtc: startOfDay(y).getTime(), toUtc: y.getTime() };
}

// Show a UTC ms time as the site's local clock time.
export function formatInTz(utcMs: number, tz: string, pattern = 'HH:mm') {
  return format(new TZDate(utcMs, tz), pattern);
}
```

**Compare like with like:** today 00:00→14:00 against yesterday 00:00→14:00, **not** against all of yesterday (a half day always looks "down"). Say this in the README, it's the kind of detail reviewers like.

`lib/format.ts`: `formatDwell(minutes)` → `"1h 12m"` / `"18m"` / `"—"` for null. `percentChange(today, yesterday)` → `null` when yesterday is 0 (show "—", not `Infinity%`). Number formatting with `toLocaleString()`.

**Done when:** `todayRange('Asia/Dubai')` logs a `fromUtc` that is 20:00 UTC the previous day (Dubai is UTC+4). Check with `new Date(fromUtc).toISOString()`.

---

## Phase 6: dashboard summary cards (~3 h)

### 6.1 Data hook (`hooks/useDashboard.ts`)

When the site changes, fire **all** requests at once (that's how you hit the 2–5 s load target):

```ts
const [ftToday, ftYest, dwToday, dwYest, occ, demo] = await Promise.allSettled([
  getFootfall({ siteId, ...today }),
  getFootfall({ siteId, ...yesterday }),
  getDwell({ siteId, ...today }),
  getDwell({ siteId, ...yesterday }),
  getOccupancy({ siteId, ...today }),
  getDemographics({ siteId, ...today }),
]);
```

`allSettled`, not `all`: one failing endpoint should break **one card**, not the whole page.

Guard against stale answers: if the user switches site mid-request, ignore the old answers (an `AbortController`, or a request counter in a ref).

### 6.2 The three cards

| Card | Today's value | Compared with |
|---|---|---|
| **Live occupancy** | Starts from the latest occupancy bucket (Phase 7 data), then replaced by `live_occupancy` socket events (Phase 8) | Occupancy at the same hour yesterday (fetch yesterday's occupancy too, or skip the badge and show "Live" instead. Decide once you've seen the data) |
| **Today's footfall** | `footfall` from today's range | Yesterday same-time footfall |
| **Avg dwell time** | `avgDwellMinutes`, formatted `1h 12m` | Yesterday same-time avg dwell |

`StatCard` props: `title`, `value`, `change` (number or null), `subtitle` ("vs yesterday, same time"), `loading`, `error`, `live?`.

`ChangeBadge`: ▲ green for up, ▼ red for down, grey "—" for no data. Footfall up is "good" for a mall, but don't overthink colour meaning. Follow the Figma.

**Footfall honesty note:** footfall counts **entry events**, so one person entering twice counts twice. Add a small tooltip or an `ⓘ` saying "Total entries" so you don't claim "unique visitors".

**Done when:** the three cards show real numbers with a correct ▲/▼ badge, each card has its own loading skeleton and its own error, and switching site reloads them.

---

## Phase 7: charts (~3 h)

All with Recharts, inside a `ResponsiveContainer` so they scale with the window.

### 7.1 Occupancy timeline

- `AreaChart` (or `LineChart`) of `OccupancyPoint[]` for today.
- X axis: `time`, formatted with `formatInTz(t, site.timezone, 'HH:mm')`.
- Y axis: people. Tooltip: "14:00 · 312 people".
- Nice touch: a dashed line or second series for **yesterday**, so "is today busier than yesterday?" is answered at a glance. Optional.
- Live: when a `live_occupancy` event arrives, update the **current hour's** point (Phase 8), don't add a point per event.

### 7.2 Demographics timeline

- `LineChart` or stacked `AreaChart` with two series, `male` and `female`, per hour.
- Legend + tooltip showing both numbers and the hour.
- Use two clearly different colours that aren't the stereotyped blue/pink only (and check they're distinguishable for colour-blind users: e.g. a blue and an orange).

### 7.3 Demographics pie (the PDF says "PIE Chart/Timeseries")

- Sum male and female over today → `PieChart` with two slices + percentages in the labels.
- Put it beside the timeline as a small card: "Today: 54% male · 46% female".

### 7.4 States

Every chart: skeleton while loading, an "No data for this period yet" empty state (e.g. just after midnight), an error box with a Retry button.

**Done when:** both charts show today's real data in the site's local hours, the pie adds up to 100%, and empty/error states render.

---

## Phase 8: live updates with Socket.IO (~3 h)

**Why a socket:** the PDF says "without relying on repeated API polling". The server pushes an event the moment something happens, so the page updates instantly and the server isn't hit every few seconds.

### 8.1 One connection for the whole app (`hooks/useLiveSocket.ts` or a `SocketContext`)

```ts
const socket = io(SOCKET_URL, {
  transports: ['websocket'],
  auth: { token },          // only if Phase 0 showed it's needed
});
```

- Connect **after login**, disconnect on logout (and on unmount). One socket, not one per component: StrictMode mounts effects twice in dev, so clean up in the effect's return.
- Track the state for the topbar dot: `connecting` / `live` (green) / `reconnecting` (amber) / `offline` (red). Use `connect`, `disconnect`, `connect_error`, and the manager's `reconnect_attempt`.

### 8.2 `live_occupancy`

- Ignore events for other sites (compare the payload's site id with `selectedSite.siteId`).
- If it's per zone/floor: keep a `Map<zoneId, count>` and show the **sum** as the site's live occupancy, with a per-zone breakdown as a bonus.
- Update the Live occupancy card and the current-hour point of the occupancy chart.

### 8.3 `alert`

- Keep the last ~20 in state, newest first.
- `AlertFeed` panel on the dashboard: icon for entry/exit, zone name, time (site-local), a severity colour (high = red, medium = amber, low = grey, matching zone `securityLevel`).
- High-severity alerts can also show a brief toast.
- Wrap the feed in `aria-live="polite"` so screen readers hear new alerts without being interrupted.
- Footfall is "entries today", so an `entry` alert for this site could bump today's footfall by 1 locally. Optional, and say in the README that the API remains the source of truth (Phase 7 of the PDF: "UI refresh logic must not depend on internal backend mechanisms").

### 8.4 Reconnect = refetch

After a disconnect you've missed events. On `connect` (after the first time), refetch the dashboard data once. That's not polling, it's catching up.

### 8.5 The simulator

There will be no events unless `/api/sim/start` is running. Options:
- (Simplest) start it once from `curl` while developing and say in the README that live events depend on it.
- (Nicer) a small "Start simulation" button in the topbar for the reviewer, only shown when no events have arrived for a while. Confirm in Phase 0 that a normal account may call it.

**Done when:** with the simulator running, the live card changes on its own, the alert feed fills up, the dot is green, switching sites filters events, and killing your wifi turns the dot red then green again with fresh data.

---

## Phase 9: Crowd Entries page (~3 h)

### 9.1 Columns (from the PDF)

| Column | Source | Display |
|---|---|---|
| Visitor name | `personName` | text (+ a small avatar circle with initials, if the Figma has it) |
| Gender | **depends on Phase 0** | `Male` / `Female` badge. If the API has no gender: "—" + an assumption in the README, and ask Kloudspot |
| Zone | `zoneName` | optional extra column, useful |
| Entry time | `entryUtc` | `formatInTz(entryUtc, tz, 'dd MMM, HH:mm')` (or `entryLocal` if it's already formatted nicely) |
| Exit time | `exitUtc` | time, or an **"Inside"** badge when `null` (answers "which visitors are still inside?") |
| Dwell time | `dwellMinutes` | `formatDwell`, or "In progress" when null |

### 9.2 Pagination (server-side: that's what the API offers)

- Prev / Next, "Page 3 of 42", "Showing 101–150 of 2,083".
- Page size selector: 10 / 25 / 50 (default whatever the Figma shows).
- Disable Prev on page 1, Next on the last page.
- Keep `page` and `pageSize` in the URL (`/entries?page=3&size=25`) with `useSearchParams`. Refresh and back/forward then work, and a reviewer can share a link.
- Changing site or page size → back to page 1.
- Keep the old rows visible (dimmed) while the next page loads, instead of flashing an empty table.

### 9.3 Date range

Default: today (site timezone). Add a simple filter: Today / Yesterday / Last 7 days (maybe a custom from–to). Each one is just a different `fromUtc`/`toUtc`.

### 9.4 Nice extras (only if time is left)

- Filter "Still inside only": only if the API supports it, otherwise it would filter a single page. Don't fake it client-side across pages.
- A sticky table header, and zebra rows.

### 9.5 States

Loading (skeleton rows), empty ("No entries for this period"), error with Retry.

**Done when:** pages flip correctly, the counts are right, "Inside" shows for open visits, a refresh keeps the page, and switching site resets to page 1.

---

## Phase 10: polish, states, accessibility (~2–3 h)

### 10.1 Match the Figma

Go screen by screen against the prototype: spacing, colours, card style, icons, fonts. Pull the colours into CSS variables (`--color-primary`, `--color-surface`, …) once, then use them everywhere.

### 10.2 Desktop scaling ("must scale gracefully across standard desktop viewports")

Test at **1280×720, 1366×768, 1440×900, 1920×1080**. Cards in a CSS grid (`repeat(auto-fit, minmax(240px, 1fr))`), charts in `ResponsiveContainer`, the table scrolls horizontally inside its card if needed, never the whole page.

### 10.3 Low cognitive load

The three numbers at the top, the charts below, the alert feed to the side. Plain labels ("People inside now", not "Occupancy KPI"). A subtitle on each card saying what it's compared to.

### 10.4 Accessibility quick list

- Every input has a `<label>`. Every icon-only button has an `aria-label`.
- Visible focus rings (don't `outline: none` without a replacement).
- Colour isn't the only signal: ▲/▼ arrows, not just green/red.
- Text contrast ≥ 4.5:1.
- The table is a real `<table>` with `<th scope="col">`.
- Can you do the whole flow (login → dashboard → entries → next page → logout) with the keyboard only?

### 10.5 Errors and empty states

Go through every component once and ask "what does this show while loading, with no data, and on an error?". That's the most common gap in take-homes.

### 10.6 Performance (2–5 s target)

- Parallel requests (Phase 6). Nothing waits on something it doesn't need.
- Lazy-load the Entries page (`React.lazy`) so the dashboard bundle is smaller. Optional.
- Measure: DevTools → Network → "Disable cache", throttle "Fast 4G", reload the dashboard. Note the number for the README.

### 10.7 Lint + types

`npm run lint` and `npm run build` with zero errors and zero warnings.

---

## Phase 11: security pass (~30 min)

The PDF: *"Credentials/tokens must never be logged or exposed."*

- [ ] Search the code: `grep -rn "console.log" src` → no token, no password, no full API response that could contain one.
- [ ] No credentials in any file, commit, README, or `.env.example`.
- [ ] The token is only in `sessionStorage` and the `Authorization` header. Never in a URL or query string (URLs end up in history and server logs).
- [ ] Logout clears the token and disconnects the socket.
- [ ] Any 401 sends you back to login.
- [ ] No `dangerouslySetInnerHTML` anywhere (data from the API is rendered as text, so XSS can't steal the token).
- [ ] The production build has no source maps exposing anything unexpected (Vite doesn't ship them by default).

---

## Phase 12: deploy (~1 h)

Vercel (you already used it for DocMind):

1. Push the repo to GitHub (its own repo, see Phase 1.6).
2. Vercel → New Project → import it. Framework: Vite. Build `npm run build`, output `dist`.
3. Environment variables: `VITE_API_URL`, `VITE_SOCKET_URL`.
4. **SPA rewrites:** without this, refreshing `/entries` gives a 404 (there's no `entries` file on the server, only `index.html`). Add `vercel.json`:

```json
{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}
```

5. **If CORS failed in Phase 0:** add an API rewrite **above** the SPA one, and set `VITE_API_URL` to empty:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://hiring-dev.internal.kloudspot.com/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

⚠️ Vercel rewrites don't carry WebSockets. If the **socket** is CORS-blocked too, it can't be fixed on your side: say so in the README and ask Kloudspot to allow your domain.

6. **Mixed content:** your site is HTTPS, so the socket must be `https://`/`wss://`, never `http://localhost:4000` like the PDF example.

7. Open the live URL in a private window and run the [final checklist](#final-test-checklist) there, not only locally.

---

## Phase 13: README + submission (~1 h)

The README is what the reviewer reads first. Sections:

1. **Live demo** link + one line: "Sign in with the staging account you provided".
2. **Screenshots**: login, dashboard, entries (and maybe a short GIF of live updates).
3. **Features**: map them to the PDF's requirements one by one (reviewers tick boxes).
4. **Tech stack + why** (short: the table from section 3).
5. **Run locally**: `npm install`, copy `.env.example` → `.env`, `npm run dev`.
6. **Project structure**: the folder tree + the api/hooks/components rule.
7. **Decisions**: timezone handling, same-time-yesterday comparison, `allSettled` per card, sessionStorage, one socket, refetch on reconnect.
8. **Assumptions**: footfall = entries not unique people, how gender was handled, how live occupancy is summed across zones, the simulator must be running for live events.
9. **Known limitations / what I'd do next**: tests, React Query caching, a date-range picker, etc. Honest and short.

Then:
- [ ] Repo public (or shared with them), clean commit history.
- [ ] No `.env`, no credentials, no `node_modules` committed.
- [ ] Live link works in a private window.
- [ ] Reply to Kloudspot with: live link, repo link, 3–4 lines on what you built and any assumptions.

---

## Final test checklist

Run this against the **deployed** site.

**Login**
- [ ] Wrong password → inline error, stays on page
- [ ] Empty fields → inline message, no request sent
- [ ] Eye toggle shows/hides the password and doesn't submit
- [ ] Correct login → dashboard
- [ ] Both staging accounts work
- [ ] Refresh → still logged in. Close tab, reopen → logged out (sessionStorage)
- [ ] `/dashboard` and `/entries` while logged out → login → back to the page you wanted
- [ ] Logout → login page, back button doesn't show the dashboard data

**Dashboard**
- [ ] Three cards with real values + correct ▲/▼ vs yesterday
- [ ] Occupancy chart in the site's local hours
- [ ] Demographics timeline + pie add up
- [ ] Switching site reloads everything, no stale numbers flash in
- [ ] Simulator on → live card + alerts update with no refresh
- [ ] Wifi off → status red, wifi on → green + data refreshed
- [ ] Loads within ~2–5 s (Network tab)

**Entries**
- [ ] Columns: name, gender, entry, exit, dwell
- [ ] "Inside" for open visits
- [ ] Next/Prev, page size, counts all right
- [ ] Refresh keeps the page (URL)
- [ ] Site switch → page 1

**General**
- [ ] 1280, 1366, 1440, 1920 widths all fine
- [ ] Keyboard-only flow works
- [ ] Console: no errors, no token, no password
- [ ] Refreshing on `/entries` on the live site doesn't 404

---

## Questions to ask Kloudspot

Send these early (after Phase 0), only the ones Phase 0 didn't answer:

1. The Figma link didn't come through in the PDF. Could you resend it?
2. What's the deadline, and is any framework fine (the socket example is Angular)?
3. Entry-exit records have no gender field in the spec. Is gender available, or should the column show something else?
4. What's the Socket.IO URL for staging, does it need the JWT, and what do the `alert` / `live_occupancy` payloads look like?
5. Should the UI call `/api/sim/start` itself, or is the simulator always running?
6. Is CORS open for a deployed frontend (e.g. a `*.vercel.app` domain)?

---

## Time budget

| Phase | Est. |
|---|---|
| 0 Probe API | 1 h |
| 1 Setup | 1 h |
| 2 API layer | 2 h |
| 3 Auth + login | 2–3 h |
| 4 Layout + sites | 2 h |
| 5 Time helpers | 1 h |
| 6 Cards | 3 h |
| 7 Charts | 3 h |
| 8 Socket | 3 h |
| 9 Entries | 3 h |
| 10 Polish | 2–3 h |
| 11 Security | 0.5 h |
| 12 Deploy | 1 h |
| 13 README | 1 h |
| **Total** | **~25–28 h** |

If time is short, cut in this order (last = cut first): yesterday's line on the occupancy chart → the "Start simulation" button → date-range filter on Entries → per-zone breakdown → lazy loading. Never cut: login + protection, the three cards, both charts, the paginated table, loading/error states, the live link, the README.
