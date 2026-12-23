# Tronton Route Lab

**An open-source, HGV-oriented routing and trip-cost planning starter for logistics operations.**

Tronton Route Lab combines OpenRouteService (ORS), Leaflet, a transparent route-comparison model, and optional OpenAI explanations. The default offline demo requires **no API keys, accounts or external map tiles**. Live mode uses your own ORS key; AI is never required for route calculation and only makes a paid-capable API request when explicitly requested.

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-green)](https://leafletjs.com/)
[![MIT License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

> **Safety and scope:** This is a decision-support prototype, not certified navigation, legal clearance, real-time traffic monitoring or a dispatch approval system. The demo map, nodes, distances, speeds, restriction values, costs and vehicle specifications are fictional. Live ORS routing depends on available OpenStreetMap restriction data and is not proof of safe or lawful passage. Verify vehicle specifications, gross weight, axle loads, road classes, bridge restrictions, turning radius, roadworks, access times, weather and local rules independently before dispatch. Never operate a truck from the demo map.


### Route planner

![Route planner](docs/screenshots/01-route-planner.png)

### Alternative route

![Alternative route](docs/screenshots/02-alternative-route.png)

### Multi-stop planning and costs

![Waypoint and cost configuration](docs/screenshots/03-waypoint-costs.png)

<details>
<summary>History, integration settings, dark mode and mobile</summary>

![Saved history](docs/screenshots/04-trip-history.png)
![Integration settings](docs/screenshots/05-integration-settings.png)
![Dark mode](docs/screenshots/06-dark-mode.png)
![Mobile](docs/screenshots/07-mobile.png)

</details>

## Live API Showcase

The following screenshots demonstrate the application
using configured OpenRouteService and OpenAI APIs.

### Live HGV Routing

![Live ORS Routing](docs/screenshots/08-live-ors-routing.png)

### Live Route Comparison

![Live Route Comparison](docs/screenshots/09-live-route-comparison.png)

### AI-Assisted Route Insights

![AI Insights](docs/screenshots/10-live-ai-insights.png)

> Route results depend on available map data and
> configured vehicle parameters. AI-generated insights
> are intended for decision support, not dispatch approval.

## Features

| Capability | Implementation |
|---|---|
| Offline route planning | Deterministic shortest-path search on a fictional graph, with truck restriction filtering |
| Live routing | ORS `driving-hgv` with weight, length, width, height and axle-load parameters; no fallback to a car route |
| Stop input | Origin, destination and up to four ordered waypoints; reverse/remove; live coordinates, map picking and explicit address search |
| Candidate comparison | Fastest, shortest and balanced / estimated cost ranking; duplicate geometries removed |
| Restriction review | Demo edges excluded when limits are exceeded; live provider warnings retained, known coverage gaps not treated as clearance |
| Trip economics | Fuel consumption, fuel cost, toll assumption, other trip costs, total cost and cost per tonne |
| Mapping | Leaflet interactive schematic demo or geographic OpenStreetMap base layer; selected and alternate paths, zoom and pin tooltips |
| AI explanations | Free local rule-based summary; optional server-side OpenAI Responses API on user request |
| Saved plans | Up to 30 snapshots in browser localStorage via Zustand; restore/delete/clear |
| Export | Comparison CSV; selected live route GeoJSON (WGS84). Demo coordinates are deliberately not exported as geographic geometry |
| UI | Responsive teal/slate command center, dark/light theme, loading / empty / error feedback |

## Quick start

Requires Node.js 22.15 or newer and npm. The demo runs out of the box. Next.js commands use Node's `--use-system-ca` option so outbound HTTPS trusts the operating system certificate store, including managed Windows environments. TLS certificate verification remains enabled.

```bash
npm ci
npm run dev
```

Open http://localhost:3000. No API configuration is necessary for the demo.

Production:

```bash
npm run build
npm start
```

## Live mode and optional AI

1. Sign in to [HeiGIT accounts](https://account.heigit.org/) and create or obtain an ORS API key.
2. Copy `.env.example` to `.env.local` in the project root.
3. Set the server-only variable `ORS_API_KEY`. Do not use the `NEXT_PUBLIC_` prefix.
4. Restart the Next.js server. Select **Live ORS** in the route planner, enter verified origin/destination coordinates or use explicit address search/map pick, then calculate.
5. For optional AI, set `OPENAI_API_KEY` and optionally `OPENAI_MODEL` (default `gpt-4.1-mini`; change to a model available in your account). Restart. Click **Explain with AI** after calculating to send aggregate candidate metrics only. Routing and local explanation do not require this key.

```dotenv
ORS_API_KEY=your_ors_key
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
```

The ORS live routing adapter uses the current HeiGIT API:
- `POST https://api.heigit.org/openrouteservice/v2/directions/driving-hgv/geojson`
- `GET https://api.heigit.org/pelias/v1/search` (explicit address searches)
- Authentication is sent in server-side Authorization headers.
- Live mode swaps latitude/longitude inputs into provider [longitude, latitude] order and converts meters/seconds into km/minutes.

Single-route mode uses one directions request. Compare mode tries at most three distinct preferences (recommended, fastest, shortest), deduplicates identical geometries and stops early on authentication/quota errors. It does not claim the provider always returns a distinct alternative. Address search uses a separate geocode request per click. Check the quota in your HeiGIT account; free-plan quotas, rate limits and terms can change. This application is free/open-source but external services may have limits or costs. OpenAI API billing is separate from ChatGPT subscriptions.

**Public deployment warning:** This starter does not include production authentication or a distributed rate limiter. If a live API key is configured, anyone who can access the deployed app can consume your server-side quota via its API routes. Deploy the demo publicly without keys, or put the live app behind access control with rate limiting, request quotas, monitoring and security review before exposing it. Restrict provider keys as supported. Never commit credentials. ORS and map tile use is subject to provider terms; the live map uses the public OpenStreetMap tile layer with attribution and no prefetching. For production/high traffic, use a permitted tile provider or your own service.

## Routing and cost methodology

### Fictional demo

`lib/engine.ts` implements Dijkstra's algorithm over an undirected synthetic network. Edges store demonstration distance, speed, toll and maximum length, width, gross weight, height and axle load. An edge is excluded outright if any configured limit is exceeded, or if toll avoidance is enabled and that edge has a fictional toll. Unknown real-world restrictions are not modeled. Multiple stops are visited **in the input order**; the project does not solve fleet VRP, capacity scheduling or optimal stop ordering.

For each selected objective, shortest-path edge weight is time, distance, cost, or an illustrative combined time/cost objective (IDR 140,000 equivalent per hour plus fuel and toll costs). Candidate results are deduplicated. Balanced final ranking uses normalized time (35%), distance (15%), and estimated cost (50%). These are template assumptions, not an industry benchmark or globally optimal solution. The offline Leaflet map uses a planar CRS; coordinates are purely fictional and are not WGS84.

### Live mode

The provider calculates geometry, distance and modeled travel time using HGV inputs. Known provider routing options are requested; there is no independent road-database verification. Missing tags, restrictions that are not modeled, temporary conditions, or inaccurate map data can make results unsuitable. A no-route, timeout, HTTP 429 or provider error stays an error; no synthetic or passenger-car route is silently substituted. Compare mode sends separate preference requests and ranks the available distinct returned geometries; it does not calculate a globally cheapest path.

### Estimated expenses

- Fuel consumption (L) = distance (km) / efficiency (km/L).
- Fuel cost (IDR) = consumption × fuel price.
- Demo toll = sum of synthetic edge tolls. Live toll = one user-entered estimated amount per candidate (zero when toll avoidance requested); no live toll tariff lookup, actual toll class or tariff verification.
- Total trip cost = fuel cost + toll estimate + user-entered other trip costs.
- Cost per tonne = total trip cost / payload tonnes.
- Time estimates do not include driver breaks, waiting, loading/unloading, live traffic or regulatory rest requirements. Include these manually in operational planning.
- Any numerical comparison depends on the supplied assumptions. Input validity checks are not legal vehicle compliance checks.

## Tech stack

- Next.js 15 App Router, React 19, TypeScript.
- Tailwind CSS, custom design tokens and locally customized shadcn/ui-style primitives (Radix, CVA, clsx, tailwind-merge).
- Leaflet 1.9 for geographic and planar maps.
- OpenRouteService / HeiGIT and OpenStreetMap for configured live mode.
- Recharts cost comparison and Lucide icons.
- Framer Motion transitions and Zustand persisted history.
- Optional OpenAI Responses API via server-side fetch.
- Node test runner, tsx, Playwright and GitHub Actions.

## Structure

```text
tronton-routing-engine/
├── app/
│   ├── api/config/route.ts
│   ├── api/geocode/route.ts
│   ├── api/route/route.ts
│   ├── api/insights/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── route-map.tsx
│   ├── workspace.tsx
│   └── ui/
├── lib/
│   ├── engine.ts
│   ├── ors.ts
│   ├── store.ts
│   └── utils.ts
├── docs/screenshots/
├── tests/
├── .env.example
├── .github/workflows/ci.yml
├── package.json
├── package-lock.json
├── README.md
└── LICENSE
```

## Testing

```bash
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Linux CI can install required Chromium dependencies using `npx playwright install --with-deps chromium`. Set `CHROMIUM_EXECUTABLE` to use an existing compatible Chromium. Unit tests cover fictional graph restrictions, no-toll route, ordered waypoints, cost calculation, input validation, ORS request and response adapters, mock provider response deduplication and 429 handling, plus CSV escaping. Browser tests check the real app, offline Leaflet map, filters and waypoint, cost changes, no-route state, CSV, history, integration settings, themes, mobile, and unconfigured provider behavior. Browser test screenshots are regenerated in `docs/screenshots/`.

**Local verification:** TypeScript and production build passed, 12/12 unit tests and 5/5 Chromium end-to-end scenarios passed, including a mocked configured-live UI flow for address lookup, GeoJSON export and explicitly triggered AI explanation. Seven authentic screenshots are included.

No real ORS or OpenAI credentials were supplied to local verification. The ORS adapter is exercised using mocked provider responses; external geocoding/routing and AI calls require the user's credentials and have not been verified against the live services. CI runs without API keys.

## Deploy to Vercel

1. Push the extracted source tree to a new GitHub repository.
2. Import it into Vercel and select the Next.js preset.
3. For public portfolio deployment, omit both keys; the offline demo works without them.
4. For private live deployment, configure the server-side variables in Vercel and protect access. Redeploy after changing environment variables.
5. Open the deployed URL and verify demo / configured live behavior.

## Publish to GitHub

Create an empty repository named `tronton-routing-engine`. From the extracted project directory:

```bash
git init
git add .
git commit -m "Initial release: Tronton Route Lab"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tronton-routing-engine.git
git push -u origin main
```

Keep the screenshot directory and all dotfiles including .github and .env.example. Do not commit .env.local, node_modules or .next.

## References

- [HeiGIT API](https://api.heigit.org/)
- [OpenRouteService interactive API reference](https://playground.heigit.org/)
- [ORS routing options](https://giscience.github.io/openrouteservice/api-reference/endpoints/directions/routing-options)
- [Leaflet GeoJSON tutorial](https://leafletjs.com/examples/geojson/)
- [OpenStreetMap tile usage policy](https://operations.osmfoundation.org/policies/tiles/)
- [OpenAI API documentation](https://platform.openai.com/docs/)

## License

MIT. See [LICENSE](LICENSE). External APIs, map data, base maps and dependencies retain their respective licenses and usage terms.
