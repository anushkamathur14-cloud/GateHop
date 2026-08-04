# GateHop

Know where to go, what is open, and what is worth the detour.

GateHop is a mobile-first airport companion for **SEA**, **ORD**, and **ATL**. It combines schematic indoor navigation, flight-aware journey planning, security recommendations, community reports, sourced airport facts, and privacy-safe first-party sponsored retail discovery.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No API keys are required. The app runs on high-quality **demo data** by default.

## Scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Next.js development server |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm test` | Vitest unit tests (routing, sponsored ranking) |
| `npm run test:e2e` | Playwright smoke tests |
| `npm run seed` | Print / push seed summary (Supabase when configured) |
| `npm run typecheck` | TypeScript strict check |

## Demo personas

No passwords. Open [`/demo`](/demo) or use the persona selector in the header:

| Persona | What you see |
|---------|----------------|
| Guest traveler | Core journey with no account |
| Registered traveler | Same journey + preference / privacy controls |
| Retail partner | `/partner` campaigns, locations, analytics |
| Airport moderator | `/admin/*` reports, facts, security waits |

Travelers do **not** need an account for the core journey.

## Environment

Copy `.env.example` to `.env.local` when you want live integrations:

```bash
cp .env.example .env.local
```

| Variable | Effect |
|----------|--------|
| _(none)_ | Full demo mode |
| `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Postgres / Auth / Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | Server seed / admin |
| `FLIGHTAWARE_API_KEY` + `NEXT_PUBLIC_ENABLE_LIVE_FLIGHTS=true` | Live FlightAware lookups (server-side only) |

Demo operational data is always labeled **Demo data**. Live flights show the provider name and last-updated time, plus “Confirm with your airline.”

## Product surfaces

- `/` — Flight setup, airport cards, rotating sourced facts
- `/demo` — Persona switcher for walkthroughs
- `/trip` — Trip dashboard, timeline, alerts
- `/trip/map` — Original SVG schematic map + filters
- `/explore` — Route-aware retail / amenity discovery
- `/report` — Community disruption reports
- `/privacy` — Privacy center, opt-out, delete-my-data
- `/partner/*` — Campaigns, locations, aggregated analytics
- `/admin/*` — Reports, disruptions, POIs, facts, security waits

## Architecture notes

- **Brand** is centralized in `src/config/brand.ts` (rename the product from one file).
- **Airport rules** live in `src/config/airports/` (arrival anchors, transit transfers, graphs).
- **Routing** uses an A* graph engine in `src/lib/routing/` (accessible routes, closures, train wait, checkpoint wait, retail detours).
- **Providers**: `FlightProvider` (Mock / FlightAware) and `SecurityWaitProvider` (Mock / Manual admin).
- **Sponsored ranking** is first-party only (35/25/20/10/10). Restrooms, emergency, and accessibility routing are never monetized. Sponsored placements are labeled **Sponsored**.
- **Maps** are original normalized SVG schematics (0–100 coordinates). No Google Maps, Mapbox, or official airport artwork.

## Database

SQL migrations and RLS policies: `supabase/migrations/`.

When Supabase is not configured, `src/data/repo.ts` serves the same demo world from in-repo seed data.

## Privacy principles

- Navigation utility before advertising
- Zone-level location only for recommendations/analytics
- No third-party ad pixels or trackers
- Retailers never receive exact traveler coordinates
- Precise browser coordinates are not retained as movement trails

## Tests

```bash
npm test
npx playwright install chromium   # first time only
npm run test:e2e
```

## License

Private MVP — demo merchants are fictional sample listings unless otherwise noted.
