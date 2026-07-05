# Wayfinder

An agentic trip planner. Given a budget, interests, home location, and trip
length, Wayfinder picks a season-aware destination, builds an itinerary via
tool-calling over swappable provider interfaces (flights/stays/activities/
weather), and books it only after an explicit human confirmation step.

## Architecture

- `shared/` — plain TypeScript types and provider interfaces, no build step.
- `server/` — Express API (`tsx`, no build step). Owns all cost/budget math;
  the LLM only makes structural selections (which destination, which flight/
  stay/activity IDs).
- `web/` — React + Vite + Tailwind SPA, built with `vite build` into
  `web/dist`.
- `api/[...path].ts` — Vercel serverless function that re-exports the Express
  app from `server/src/app.ts`.

Flights use a real Duffel test-mode integration when `DUFFEL_TEST_TOKEN` is
set; otherwise a mock provider is used. Stays, activities, and weather are
always mocks behind the same typed interfaces, ready to be swapped for real
providers later. Destination choice and itinerary item selection use Claude
when `ANTHROPIC_API_KEY` is set; otherwise deterministic mock reasoning is
used. The app runs with zero API keys out of the box.

## Local development

```bash
npm install
cp .env.example .env   # optional: add ANTHROPIC_API_KEY / DUFFEL_TEST_TOKEN
npm run dev             # server on :3001, web on :5173 (proxies /api)
```

Before deploying, verify:

```bash
npm run typecheck
npm run build
```

## Deploying to Vercel

Root `vercel.json` drives the build:

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "web/dist",
  "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }]
}
```

When creating the Vercel project, set these explicitly (don't rely on
auto-detected defaults):

- **Root Directory**: blank / repository root (not `server/` or `web/`).
- **Framework Preset**: `Vite` (or `Other`) — not a Node.js/Express preset.
- **Build & Development Settings**: leave the Build Command / Output
  Directory "Override" toggles off so they defer to `vercel.json`.

Set `ANTHROPIC_API_KEY` and/or `DUFFEL_TEST_TOKEN` as environment variables
in the Vercel project if you want real integrations instead of mocks.

## Deploying elsewhere (e.g. Render)

`npm run build && npm start` builds the web app and runs `server/src/index.ts`
as a long-running process, which serves `web/dist` as static files in
addition to the API. This static-serving path is gated off when
`VERCEL` is set, so it never runs inside the Vercel function.
