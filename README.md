# Logistics Console (Vue 3)

Staff console for the grocery distribution platform ([logistics_BE](https://github.com/venkatanarendra16b5/logistics_BE)).
It covers the logistics side: orders, village-order **aggregation**, **trip planning & dispatch**, **delivery partners**
and a dashboard. It follows the module layout in `logistics_BE/docs/05-frontend-structure.md`, built with Vue instead of React.

**Stack:** Vue 3 (`<script setup>`, TypeScript strict) · Vite · Vue Router · Pinia · TanStack Vue Query · Vitest

## Features
| Page | What staff can do | Backend |
|---|---|---|
| Dashboard | Orders/revenue tiles, orders and batches by status for a delivery date, 7-day delivery performance | `/reports/dashboard`, `/reports/delivery-performance` |
| Orders | Filter by status/date (kept in the URL), paginate; detail with items, status timeline and location; **pack**, **cancel**, **return to store** | `/orders`, `/orders/:id/{pack,cancel}`, `/logistics/orders/:id/return` |
| Aggregation | Kanban of batches (Open → Frozen → Assigned → Out for delivery → Completed); cluster map; **freeze early**; select frozen batches and **plan a trip** | `/logistics/batches`, `/logistics/batches/:id/freeze`, `POST /logistics/trips` |
| Trips | Trip list; trip detail with optimised route map, **assign partner**, **pack all**, **dispatch**, record each stop (**OTP delivery** or **failure**), return failed orders | `/logistics/trips/*` |
| Partners | List, add (optionally with partner-app login), toggle availability, deactivate | `/logistics/partners` |

Navigation and actions follow the user's grants from `/auth/me`, including store scope. Business rules are not duplicated
in the UI: the backend decides, and its error messages are shown as returned (e.g. `ORDERS_NOT_PACKED`, `INVALID_DELIVERY_OTP`).
Dates and slot times are shown in `Asia/Kolkata` (set `VITE_TIME_ZONE` to change).

## Run locally
Start the backend first (see its README; it listens on `:3000`). Then:
```bash
npm install
```
```bash
npm run dev
```
Open http://localhost:5173. The dev server proxies `/api` to `API_PROXY_TARGET` (default `http://localhost:3000`);
copy `.env.example` to `.env.local` to change it. The seeded admin is `9000000000` / `Admin@12345`.

To get something to dispatch on an empty local database (backend with `PAYMENT_PROVIDER=mock` only):
```bash
node scripts/demo-orders.mjs
```
It places 4 paid village orders (one aggregation batch) and 2 city orders around Darsi.

## Scripts
| Command | |
|---|---|
| `npm run dev` | Dev server with API proxy |
| `npm run build` | Type-check (`vue-tsc`) and production build to `dist/` |
| `npm test` | Unit tests (formatting, permissions, route map) |

For production, serve `dist/` behind the same origin as the API, or set `VITE_API_BASE_URL` to the API's URL
(the backend already enables CORS). Routes use HTML5 history, so the web server must fall back to `index.html`.

## Layout
```
src/
  api/            fetch client (auth header, x-request-id, error envelope -> ApiError), stores query
  auth/           session store (Pinia), permission helpers mirroring the backend
  domain/         API types, money/date formatting, status tones & allowed actions
  ui/             design system: StatusBadge, Modal, RouteMap (SVG, no map tiles), ReasonDialog, toasts...
  app/            router (auth + permission guards), shell layout
  features/
    dashboard/ orders/ aggregation/ dispatch/ partners/ auth/
      api.ts      TanStack Query hooks for the feature
      *.vue       pages and feature components
```

## Not included yet
Customer storefront and the partner PWA (the console can record stop outcomes on a partner's behalf), plus inventory,
procurement, catalog, rules and user-management screens.
