# SigScale OCS — Modern React Frontend

A production-grade React 18 + TypeScript + Vite frontend for the SigScale OCS
(Online Charging System) Erlang/OTP backend. This is a pure UI replacement for
the legacy Polymer 3.x GUI in `priv/www/`. **No backend files are modified.**

---

## Stack

| Layer        | Choice                                           |
|--------------|--------------------------------------------------|
| Runtime      | React 18 (StrictMode)                            |
| Language     | TypeScript (strict)                              |
| Bundler      | Vite 5 with `@` → `./src` alias                  |
| Styling      | Tailwind CSS 3 — dark-navy-first design tokens   |
| Routing      | React Router v6 (lazy routes + `<Outlet>` shell) |
| Data         | TanStack Query v5 + Axios                        |
| Forms        | react-hook-form                                  |
| Charts       | Recharts (Area / Pie / Donut)                    |
| Toasts       | Sonner                                           |
| Icons        | lucide-react                                     |

## Architecture

```
frontend/
├── src/
│   ├── api/                  # Axios client + TMF/OCS service modules
│   │   ├── client.ts         # Interceptors, Range-pagination, error normalization
│   │   ├── auth.ts           # HTTP Basic + cookie session
│   │   ├── subscribers.ts    # ProductInventory (TMF637)
│   │   ├── products.ts       # Catalog + Offerings + Tariff/Policy tables
│   │   ├── balances.ts       # BucketBalance + AccumulatedBalance (TMF654)
│   │   ├── clients.ts        # /ocs/v1/client (RADIUS / DIAMETER)
│   │   ├── users.ts          # Party Mgmt + PartyRole
│   │   └── logs.ts           # Usage, logs, /health, IPDR
│   ├── components/
│   │   ├── layout/           # Sidebar / Header / AppLayout shell
│   │   └── ui/               # Badge, KpiCard, DataTable, Modal, Skeleton, EmptyState, ConfirmButton
│   ├── context/
│   │   └── AuthContext.tsx   # User + login/logout/me + protected redirect
│   ├── pages/                # 18 route pages (Dashboard, Subscribers, Products, …, Settings)
│   │   └── Subscribers/Detail.tsx   # 7-tab subscriber view
│   ├── routes.tsx            # Centralized lazy-loaded route table
│   ├── types/                # TMF + OCS domain TS interfaces
│   ├── utils/cn.ts           # cn(), formatters, Range parser
│   ├── styles/index.css      # Tailwind + component layer classes
│   ├── App.tsx               # useRoutes() mount
│   └── main.tsx              # Providers: QueryClient / Router / Auth / Toaster
├── index.html
├── vite.config.ts            # Dev proxy → :8080 for all TMF/OCS prefixes
├── tailwind.config.js
├── tsconfig.json / tsconfig.node.json
└── postcss.config.js
```

## Environment variables

Copy `.env.example` → `.env` and override as needed:

```bash
# Leave empty in dev (Vite proxy rewrites to :8080 automatically)
# For production builds set the reachable OCS origin:
VITE_API_BASE_URL=

# Optional:
VITE_APP_TITLE=SigScale OCS
```

## Dev workflow (with an OCS on :8080)

```bash
cd frontend
npm install
npm run dev            # http://localhost:3000
```

The Vite dev server proxies these prefixes to `http://localhost:8080`:

- `/partyManagement`, `/productCatalogManagement`, `/productInventoryManagement`
- `/balanceManagement`, `/usageManagement`, `/partyRoleManagement`
- `/ocs`, `/health`, `/log`

Authentication uses the existing **HTTP Basic + inets cookie session** from the
Erlang backend. Sign in with the same credentials you already use for the
Polymer UI.

## Scripts

| Script              | Purpose                               |
|---------------------|---------------------------------------|
| `npm run dev`       | Vite dev server with HMR (:3000)      |
| `npm run typecheck` | `tsc --noEmit` strict type check      |
| `npm run build`     | Vite production build → `dist/`       |
| `npm run preview`   | Preview the production build locally  |
| `npm run lint`      | (optional) hook for ESLint if added   |

## API conventions honored (backend untouched)

- **Pagination:** `Range: items=X-Y` request header, `Content-Range` response
  header, ETag / If-Range cursors for stable pages.
- **Errors:** RFC 7807 `application/problem+json` → friendly toast +
  normalized validation map for 400/422.
- **Auth:** 401 → toast with *Session expired* → redirect `/login?next=…`
  (preserves original deep link).
- **Writes:** PATCH uses `If-Match: <etag>` when available; POST creates,
  DELETE removes — all via the existing TMF/OCS URLs.

## Pages (1:1 mapping from legacy Polymer views)

| Route path           | Sidebar group | Description                                       |
|----------------------|---------------|---------------------------------------------------|
| `/dashboard`         | MAIN          | KPI cards, Recharts trends, OCS health status     |
| `/subscribers`       | MAIN          | Product inventory CRUD + 3 modals (Add/Grant/Topup) |
| `/subscribers/:id`   | MAIN          | 7-tab subscriber detail: Overview/Balances/…/History |
| `/sessions`          | MAIN          | Usage-derived sessions with IMSI/MSISDN/bytes     |
| `/transactions`      | MAIN          | Rated usage records + amount/tax breakdown        |
| `/cdrs`              | MAIN          | Rated CDRs / WLAN IPDR / VoIP IPDR tabs           |
| `/balances`          | MAIN          | Bucket CRUD, Top-up / Adjust modals               |
| `/products`          | MAIN          | Offerings / Specs / Tariffs tabs + CRUD           |
| `/tariffs`           | MAIN          | Rate / Period / Roaming tables CRUD               |
| `/charging-rules`    | OPERATIONS    | Policy table CRUD + JSON rule editor              |
| `/rating`            | OPERATIONS    | Rated / NRF / Latency KPIs + tariff shortcuts     |
| `/failed-requests`   | OPERATIONS    | Usage failures + diameter error counters + retry  |
| `/diameter-monitor`  | OPERATIONS    | Diameter `<app>:counters` per 3GPP application    |
| `/ocs-monitoring`    | OPERATIONS    | Apps, tables, scheduler, nrf:diameter counters    |
| `/reports`           | OPERATIONS    | Report tile stubs + pending-endpoint notice       |
| `/clients`           | SYSTEM        | RADIUS / DIAMETER peer CRUD                       |
| `/users`             | SYSTEM        | Individual CRUD with locale/rating chars          |
| `/roles`             | SYSTEM        | PartyRole list/add/delete                         |
| `/audit-logs`        | SYSTEM        | Access/Accounting/Balance/HTTP log tabs           |
| `/settings`          | SYSTEM        | Profile preferences + read-only system info       |
| `/login`             | —             | HTTP Basic sign-in form with `next` deep-link     |
