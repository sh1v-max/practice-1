# API Notes

What every Kloudspot staging API endpoint does, what it returns, and where our app uses it. Each one is tested in Postman before we write code for it, and this file is updated after every test.

- **Base URL:** `https://hiring-dev.internal.kloudspot.com`
- **Swagger docs:** `https://hiring-dev.internal.kloudspot.com/api-docs/`
- **Never put passwords or tokens in this file.** The test accounts' passwords are in the Kloudspot brief.

✅ = tested, the JSON shown is the **real** response.
⏳ = not tested yet, the JSON shown is **what Swagger says** (may differ).

---

## All endpoints at a glance

| Endpoint | What it does | Used in our app? | Status |
|---|---|---|---|
| `POST /api/auth/login` | Email + password → token | Login page | ✅ |
| `GET /api/health` | "Is the server up?" | No (testing only) | ✅ |
| `GET /api/health/secure` | Same, but checks the token | No | ⏳ |
| `GET /api/sites` | List of all sites (venues) | Site picker | ✅ |
| `GET /api/sites/{id}` | One site's details | No (the list is enough) | ⏳ |
| `POST /api/analytics/footfall` | How many people came in | "Today's Footfall" card | ✅ |
| `POST /api/analytics/dwell` | How long people stayed, on average | "Avg Dwell Time" card | ✅ |
| `POST /api/analytics/occupancy` | How many were inside, hour by hour | "Live Occupancy" card + occupancy chart | ✅ |
| `POST /api/analytics/demographics` | Male / female counts, hour by hour | Demographics chart + pie | ✅ |
| `POST /api/analytics/entry-exit` | List of visits (who, when in, when out) | Crowd Entries table | ✅ |
| `GET /api/sim/start` / `stop` | Start / stop the fake data generator | No (testing only, maybe) | ⏳ |
| `POST /api/user/create` | Create a user | No (admin only) | – |
| CORS preflight (`OPTIONS`) | Browser's "may I call you?" check | Every request from the browser | ✅ |
| Socket.IO events | Live `live_occupancy`, `alert` and `sim:event` pushes | Live updates on the dashboard | ✅ |

**Every endpoint needs a token** (`Authorization: Bearer <token>`), except login.

---

## How to test in Postman

### Login

1. New tab → **POST** → `https://hiring-dev.internal.kloudspot.com/api/auth/login`
2. **Body** → **raw** → change **Text** to **JSON**:
   ```json
   { "email": "test@test.com", "password": "<from the brief>" }
   ```
3. **Send** → copy the `token` (without quotes).

⚠️ If the body stays on **Text**, the server can't read it and answers `Invalid credentials` even with the right password.

The token expires after **1 hour**. After that, every request gives 401 → log in again.

### Analytics requests

All five analytics endpoints are **POST** and take the same body. Set it up once, then **Duplicate Tab** and change the last word of the URL.

1. URL: `https://hiring-dev.internal.kloudspot.com/api/analytics/<name>`
2. **Authorization** → **Bearer Token** → paste the token.
3. **Scripts** → **Pre-request** (makes the window "the last 24 hours"):
   ```js
   const now = Date.now();
   pm.variables.set('toUtc', now);
   pm.variables.set('fromUtc', now - 24 * 60 * 60 * 1000);
   ```
4. **Body** → **raw** → **JSON**:
   ```json
   {
     "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
     "fromUtc": {{fromUtc}},
     "toUtc": {{toUtc}}
   }
   ```
5. **Send**, then **Ctrl+S** to save it.

---

## Common rules (apply to every endpoint)

- **Times are UTC epoch milliseconds** (e.g. `1797503650179`), both in requests and responses. The app converts them to the site's local time for display.
- **Analytics endpoints echo back** `siteId`, `fromUtc`, `toUtc`. Useful to ignore a late response that belongs to an old site or time range.
- **Errors come in two shapes:**
  ```json
  { "message": "Missing Authorization header" }
  { "errorMessage": "Invalid credentials" }
  ```
  → the app reads `errorMessage ?? message`.
- **401 on any request** = token missing or expired → the app logs the user out and goes back to login.

---

## 1. Auth

### `POST /api/auth/login` ✅

**What it does:** checks email + password and gives back a token. The token is the "pass" you show on every other request.

**Used in:** the Login page.

**Request:**
```json
{ "email": "test@test.com", "password": "..." }
```

**Response 200:**
```json
{ "token": "eyJ..." }
```

**Response 401 (wrong email or password):**
```json
{ "errorMessage": "Invalid credentials" }
```

**Notes:**
- Only a token comes back, no user object. The user's `name`, `email` and `role` are inside the token itself (a JWT; its middle part can be decoded by anyone, it's not secret).
  ```json
  { "sub": "1", "email": "test@test.com", "name": "Test Account", "role": "user", "iat": ..., "exp": ... }
  ```
- Lasts **1 hour** (`exp − iat = 3600` seconds).
- Both test accounts (`test@test.com`, `dummy@example.com`) work. Takes ~300 ms.
- The token must **never be logged** (`console.log`) or shown on screen (brief's rule).

---

## 2. Health

### `GET /api/health` ✅

**What it does:** answers "is the server alive?". Nothing to do with crowds.

**Used in:** nowhere in the app. Handy for a quick test.

**Response 200:**
```json
{ "status": "ok", "ts": 1797... }
```

**Note:** Swagger calls it "Public health check", but it actually needs a token (without one: `Missing Authorization header`).

### `GET /api/health/secure` ⏳

**What it does:** same, but meant to confirm the token works ("OK with user info"). Not needed for the app.

---

## 3. Sites

A **site** is one venue (a mall, an airport...). Every analytics request is for one site, so the app first needs the list.

### `GET /api/sites` ✅

**What it does:** returns every site the user can see, with its timezone and zones.

**Used in:** the site picker in the header. The first site is selected by default.

**Response 200 (shortened, one site shown):**
```json
[
  {
    "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
    "name": "Dubai Mall",
    "timezone": "Asia/Dubai",
    "country": "UAE",
    "city": "Dubai",
    "zones": [
      { "zoneId": "...", "name": "...", "securityLevel": "high" },
      { "zoneId": "...", "name": "...", "securityLevel": "medium" },
      { "zoneId": "...", "name": "...", "securityLevel": "low" }
    ]
  }
]
```

**The 5 sites (same for both test accounts):**

| Site | siteId | Timezone |
|---|---|---|
| Dubai Mall | `8bd0d580-fdac-44a4-a6e4-367253099c4e` | Asia/Dubai (UTC+4) |
| San Francisco International Airport | `d72e36d3-ca6c-4051-8b16-170d220d8df9` | America/Los_Angeles (UTC−8) |
| Phoenix Marketcity Bengaluru | `d29c089c-718d-4678-993b-dc264d3b06a2` | Asia/Kolkata (UTC+5:30) |
| Tokyo Station | `b0fa4e2a-2159-42e7-b97b-2a9d481158f6` | Asia/Tokyo (UTC+9) |
| Marina Bay Sands | `a25fcaa4-583a-481f-b45a-7c53f4b09245` | Asia/Singapore (UTC+8) |

**Notes:**
- `siteId` is a UUID. Swagger's example (`SITE-AE-DXB-001`) is **not** the real format.
- Each site has **3 zones** (areas inside the venue) with a security level high / medium / low.
- **Every site is in a different timezone**, so "today" means a different time range for each site. The app works out today's start in the site's own timezone, then converts it to UTC milliseconds.
- Still loaded from the API after login, never hard-coded.

### `GET /api/sites/{id}` ⏳

**What it does:** returns one site (same shape as one item above), or `404 { "errorMessage": "Site not found" }`.

**Used in:** nowhere. `/api/sites` already gives us everything.

---

## 4. Analytics

These five feed the whole dashboard. All are **POST** with the body `{ siteId, fromUtc, toUtc }` (entry-exit adds paging).

### `POST /api/analytics/footfall` ✅

**What it does:** counts **how many people came in** during the time range. It counts entries, not unique people: someone who enters twice counts twice.

**Used in:** the **"Today's Footfall"** card (today so far vs yesterday up to the same time).

**Response 200 (Dubai Mall, last 24 h):**
```json
{
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "fromUtc": 1797417250179,
  "toUtc": 1797503650179,
  "footfall": 7431
}
```

**Notes:**
- Two tests ~20 h apart gave 7,392 and 7,431 → the simulator makes a steady **~7,400 entries a day** (~5 a minute) at Dubai Mall. There's always data to show.

### `POST /api/analytics/dwell` ✅

**What it does:** gives the **average time a visit lasted**, in minutes.

**Used in:** the **"Avg Dwell Time"** card (today vs yesterday).

**Response 200 (Dubai Mall, last 24 h):**
```json
{
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "fromUtc": 1797417367388,
  "toUtc": 1797503767388,
  "avgDwellMinutes": 22.18,
  "dwellRecords": 7433
}
```

**Notes:**
- `avgDwellMinutes` is a decimal, rounded to 2 places → shown as **`22m 11s`** (0.18 × 60 ≈ 11 s).
- `dwellRecords` = how many visits the average was based on. It's about the same as footfall. The UI doesn't need it.

**Footfall vs dwell:** footfall = how many came in (a count). Dwell = how long they stayed (a time). A busy takeaway café has high footfall and low dwell; a quiet library has the opposite.

### `POST /api/analytics/occupancy` ✅

**What it does:** **how many people were inside, on average, in each hour** of the time range. Each hour is one "bucket".

**Used in:**
- the **occupancy chart** (one point per hour),
- the **"Live Occupancy"** card: starts from the last bucket, then kept up to date by the socket's `live_occupancy` event.

**Response 200 (Dubai Mall, last 24 h, 25 buckets, middle ones cut):**
```json
{
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "fromUtc": 1797417886411,
  "toUtc": 1797504286411,
  "timezone": "Asia/Dubai",
  "buckets": [
    { "utc": 1797415200000, "local": "16/12/2026 14:00:00", "avg": 110.1 },
    { "utc": 1797418800000, "local": "16/12/2026 15:00:00", "avg": 112.7 },
    ...
    { "utc": 1797498000000, "local": "17/12/2026 13:00:00", "avg": 117 },
    { "utc": 1797501600000, "local": "17/12/2026 14:00:00", "avg": 113.9 }
  ]
}
```

**What each field means:**
- `timezone`: the site's timezone, sent back for convenience.
- `buckets`: one item per hour, oldest first.
  - `utc`: the **start of that hour** in UTC ms (always exactly on the hour).
  - `local`: the same time as text in the **site's** timezone, format `DD/MM/YYYY HH:mm:ss`.
  - `avg`: the **average number of people inside** during that hour (a decimal → show rounded, e.g. `114`).

**Notes:**
- **25 buckets for 24 hours:** the first bucket starts at the hour *before* `fromUtc` (14:00 when `fromUtc` was 14:44), and the **last bucket is the current, unfinished hour**.
- Hours are 1 hour apart, no gaps.
- Use `utc` (a number) for the chart, not `local`: `"16/12/2026"` is day-first, and JavaScript's date parser would read it wrong.
- Values stay between **~110 and ~120** all day (no busy/quiet hours) → the chart will look flat if the Y axis starts at 0. That's the simulator, not a bug.
- **There's no "current occupancy" field.** For the card: start with the last bucket's `avg`, then replace it with each `live_occupancy` socket event.
- The numbers fit together: ~5.2 people arrive per minute (7,431 a day) × 22.18 min each ≈ **115 inside at any time**, which is what `avg` shows.

### `POST /api/analytics/demographics` ✅

**What it does:** the same hourly occupancy, **split into male and female**: how many men and how many women were inside, on average, in each hour.

**Used in:**
- the **demographics chart** (two lines over the day: male, female),
- the **pie chart** (male vs female share).

**Response 200 (Dubai Mall, last 24 h, 25 buckets, middle ones cut):**
```json
{
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "fromUtc": 1797418334840,
  "toUtc": 1797504734840,
  "timezone": "Asia/Dubai",
  "buckets": [
    { "utc": 1797415200000, "local": "16/12/2026 14:00:00", "male": 61.2, "female": 47.2 },
    { "utc": 1797418800000, "local": "16/12/2026 15:00:00", "male": 61.7, "female": 51 },
    ...
    { "utc": 1797498000000, "local": "17/12/2026 13:00:00", "male": 65.6, "female": 51.5 },
    { "utc": 1797501600000, "local": "17/12/2026 14:00:00", "male": 60.9, "female": 53.3 }
  ]
}
```

**What each field means:**
- Same `timezone` and bucket times (`utc`, `local`) as occupancy.
- `male` / `female`: the **average number of men / women inside** during that hour. Decimals, and **counts, not percentages**.

**Notes:**
- **`male + female` = occupancy's `avg`** for the same hour (e.g. 15:00 → 61.7 + 51 = 112.7, the same as occupancy's 112.7; 20:00 → 64.1 + 54 = 118.1 = 118.1). Small differences only in the first and last bucket, because the request was sent a few minutes later.
- Only two genders, no "unknown".
- Roughly **55% male / 45% female**, steady all day.
- **No total in the response.** For the pie, the app adds up (or averages) the buckets itself. Since these are "people inside" numbers, the pie means "share of men vs women inside over the period", not "number of visitors".

### `POST /api/analytics/entry-exit` ✅

**What it does:** the **list of visits**. Each record is one person's visit: who, which zone, when they came in, when they left, how long they stayed. Comes **in pages** (the server does the paging).

**Used in:** the **Crowd Entries** table (with Previous / Next page buttons).

**Request (the usual body + paging):**
```json
{
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "fromUtc": {{fromUtc}},
  "toUtc": {{toUtc}},
  "pageSize": 5,
  "pageNumber": 1
}
```

**Response 200 (Dubai Mall, last 24 h, page 1 of 5 per page, 2 of 5 records shown):**
```json
{
  "siteId": "8bd0d580-fdac-44a4-a6e4-367253099c4e",
  "fromUtc": 1797418437536,
  "toUtc": 1797504837536,
  "pageSize": 5,
  "pageNumber": 1,
  "totalRecords": 7420,
  "totalPages": 1484,
  "records": [
    {
      "personId": "d9f5c0bf-8d70-413b-918b-d79b920dd4c7",
      "personName": "Alyssa Quigley IV",
      "gender": "female",
      "zoneId": "2201d536-2b05-4e47-a971-aba2129a3bbf",
      "zoneName": "Dubai Mall MEDIUM Zone",
      "severity": "medium",
      "entryUtc": 1797504835743,
      "entryLocal": "17/12/2026 10:53:55",
      "exitUtc": null,
      "exitLocal": null,
      "dwellMinutes": null
    },
    {
      "personId": "c5401080-4663-4b78-a8f3-f3b512bbbf0c",
      "personName": "Claude Will",
      "gender": "male",
      "zoneId": "788ab32d-bc8f-4071-9dbc-0bf44ecdb6b1",
      "zoneName": "Dubai Mall HIGH Zone",
      "severity": "high",
      "entryUtc": 1797504834729,
      "entryLocal": "17/12/2026 10:53:54",
      "exitUtc": null,
      "exitLocal": null,
      "dwellMinutes": null
    }
  ]
}
```

**What each field means:**
- `totalRecords`: how many visits in the whole time range (7,420 ≈ footfall, so **one record per entry**).
- `totalPages`: `totalRecords ÷ pageSize`, rounded up (7,420 ÷ 5 = 1,484).
- `pageNumber` / `pageSize`: echoed back. **Pages start at 1.**
- Each record:
  - `personId`, `personName`: the (fake) visitor.
  - `gender`: `"male"` or `"female"`.
  - `zoneId`, `zoneName`: which zone of the site they entered.
  - `severity`: the zone's security level (`high` / `medium` / `low`), same as the zone's `securityLevel` in `/api/sites`.
  - `entryUtc` / `exitUtc`: entry and exit time, UTC ms.
  - `entryLocal` / `exitLocal`: the same as text.
  - `dwellMinutes`: how long the visit lasted.

**Notes:**
- ✅ **There IS a `gender` field**, even though Swagger doesn't list it. The table's gender column is covered.
- **Newest first** (sorted by `entryUtc`, latest at the top).
- `exitUtc`, `exitLocal`, `dwellMinutes` are **`null`** when the person is **still inside**. On page 1 everyone is still inside (they came in seconds ago). The table should show this clearly, e.g. "Still inside" instead of an exit time.
- ⚠️ **`entryLocal` is NOT local time, it's UTC.** `entryUtc` 1797504835743 = 10:53:55 UTC, which is **14:53:55 in Dubai**, but `entryLocal` says `10:53:55`. (Occupancy's `local` field *is* correct Dubai time.) → **The app formats `entryUtc` / `exitUtc` itself, in the site's timezone, and ignores the `*Local` text.**
- Names and genders are random fake data (e.g. "Ron Grimes" is `female`). Not our problem; just display them.

**A finished visit (page 200, ~3 hours back):**
```json
{
  "personId": "752f3614-2c8e-42a4-994d-4b5ae36a7516",
  "personName": "Lorena Stehr",
  "gender": "male",
  "zoneId": "f100dd38-90f3-4e3e-a9f5-a3e40911c99c",
  "zoneName": "Dubai Mall LOW Zone",
  "severity": "low",
  "entryUtc": 1797493323716,
  "entryLocal": "17/12/2026 07:42:03",
  "exitUtc": 1797495148363,
  "exitLocal": "17/12/2026 08:12:28",
  "dwellMinutes": 30.41
}
```
- `dwellMinutes` = `(exitUtc − entryUtc) ÷ 60000`, rounded to 2 decimals (here 1,824,647 ms → 30.41 min). Show it like the card: `30m 25s`.
- **`exitLocal` is UTC too** (08:12:28 UTC = 12:12:28 in Dubai). Same rule: format the `*Utc` numbers ourselves.
- Visits on that page lasted 6 to 30 minutes, which fits the ~22 min average.
- **The list moves while you read it.** Between two requests 2 minutes apart, `totalRecords` went 7,420 → 7,425, so every page shifts down by the new entries. To keep paging stable, the table fixes `toUtc` when it loads (and only refreshes on purpose), so page 2 doesn't repeat rows from page 1.

---

## CORS (can the browser call the API?) ✅

**What it is:** Postman doesn't care about CORS, but browsers do. Our app runs on a different address (`localhost:5173`, later the Vercel domain) than the API, so before each POST with an `Authorization` header the browser first sends an **`OPTIONS` "preflight"** asking "may this site call you with these headers?". If the server says no, the browser blocks the call, even though Postman worked.

**How it was tested:** Postman, method **OPTIONS**, URL `https://hiring-dev.internal.kloudspot.com/api/analytics/footfall`, **No Auth**, no body, and these headers (Headers → Bulk Edit):
```
Origin:http://localhost:5173
Access-Control-Request-Method:POST
Access-Control-Request-Headers:authorization, content-type
```

**Response: `204 No Content`** (no body, only headers):
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: authorization, content-type
Vary: Access-Control-Request-Headers
```

**What it means:**
- `Allow-Origin: *` → **any website** may call the API, so `localhost:5173` **and** the deployed Vercel site both work.
- `Allow-Methods` includes `POST` → the analytics calls are allowed.
- `Allow-Headers: authorization, content-type` → our token header and JSON body are allowed. (The server copies back whatever headers were asked for, hence `Vary`.)
- → **No Vite proxy or Vercel rewrite needed.** The app calls the API directly.

**One rule this creates:** with `Allow-Origin: *` the browser refuses requests that send cookies. We send the token in the `Authorization` header (not a cookie), so that's fine. **Never add `credentials: 'include'` to `fetch`.**

---

## 5. Simulation

The data isn't real people: a simulator moves **1,000 fake users** across the sites and zones, saves the data, and sends live Socket.IO events.

### `GET /api/sim/start` ⏳

**What it does:** starts the simulator. `200 { "message": "Simulation started" }`, or `409` if it's already running.

### `GET /api/sim/stop` ⏳

**What it does:** stops it. No more events or new data until restarted.

**Notes:**
- The footfall numbers show the simulator **is already running** (~5 entries a minute).
- The simulator is probably **shared by every candidate**: don't stop it, and only start it if the live events turn out to be dead.

---

## 6. Admin

### `POST /api/user/create`

**What it does:** creates a user (`{ name, email }`). **Admin only**: our test accounts have `role: "user"`, so they'd get `403 You are not allowed to create user`.

**Used in:** nowhere. Not part of the task.

---

## 7. Live updates (Socket.IO) ✅

Tested with `scripts/socket-probe.mjs` (`npm run probe:socket`), using the same `socket.io-client` library the app will use. Postman's VS Code extension has no Socket.IO request type, which is why it's a script.

**What it does:** instead of the app asking "anything new?" every few seconds (polling), the server **pushes** an event the moment something happens. One connection stays open the whole time.

**Used in:** the "Live Occupancy" card and an alerts feed on the dashboard (Phase 8).

**How to connect:**

```js
import { io } from 'socket.io-client'

const socket = io('https://hiring-dev.internal.kloudspot.com', {
  transports: ['websocket'],
  auth: { token },          // the login token, WITHOUT "Bearer "
})
```

- **URL:** the same host as the API. The default path `/socket.io` works, no special port.
- **The token is required.** Without it: `connect_error: Authentication error`.
- **Where the token goes** (6 ways tried):

| How the token was sent | Result |
|---|---|
| `auth: { token }` (just the token) | ✅ connects |
| `Authorization: Bearer <token>` header | ✅ connects, but a browser can't set headers on a WebSocket, so not usable in the app |
| `auth: { token: 'Bearer <token>' }` | ❌ Authentication error |
| `auth: { Authorization: ... }` | ❌ |
| `query: { token }` (in the URL) | ❌ (good: a token in a URL ends up in logs) |

**Events received** (about 1 per second while the simulator runs):

`live_occupancy`: the current count, sent after each entry/exit.

```ts
{
  ts: number              // when it happened, epoch ms
  siteId: string
  siteOccupancy: number   // people inside the whole site right now
  zoneId: string
  zoneOccupancy: number   // people inside that one zone right now
  genderCount: { male: number; female: number }
}
```

`alert`: one person entered or left a zone.

```ts
{
  ts: number
  eventId: string
  direction: 'entry' | 'exit' | 'zone-exit'
  personId?: string       // sometimes missing
  personName: string
  severity: string        // the zone's security level
  zoneId: string
  zoneName: string
  siteId: string
  siteName: string
}
```

`sim:event`: the same fields as `alert`, plus a `type`. It's the simulator's raw event; the app doesn't need it (`alert` already has everything).

**Notes:**
- **Events come for all 5 sites on one connection.** The app has to keep only the ones whose `siteId` is the selected site.
- `siteOccupancy` is the number for the "Live Occupancy" card; the REST occupancy call gives the starting value, the socket keeps it updated.
- If the connection drops, events sent while it was down are lost. On reconnect the app should refetch the REST numbers (Phase 8.4).
- **On 2026-12-19 the whole staging server answered `502 Bad Gateway`** (API and socket: the probe showed `websocket error`). It's a shared test server and can go down: the app needs a clear "can't reach the server" state.

---

## Open questions

1. The Figma link mentioned in the brief is missing from the PDF.
