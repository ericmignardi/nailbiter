# Nailbiter 🏈🏀🏒

[![CI](https://github.com/ericmignardi/nailbiter/actions/workflows/ci.yml/badge.svg)](https://github.com/ericmignardi/nailbiter/actions/workflows/ci.yml)

**Which game should you watch right now?** Nailbiter ranks every live NFL, NBA, NHL, MLB, college football and men's college basketball game by a 0–100 **watchability score** based on how close the game is, how late it is, and how much it matters. You open it and know which channel to switch to.

**Live:** https://nailbiter.vercel.app · **Demo (works any time):** https://nailbiter.vercel.app/?demo=1

<p align="center">
  <img src="docs/screenshots/desktop.webp" alt="Nailbiter on desktop: a tied NHL game in overtime as the 'Watch this now' hero card with a watchability of 100, then ranked cards for an NBA and a college basketball game in overtime." width="68%">
  &nbsp;
  <img src="docs/screenshots/mobile.webp" alt="Nailbiter on a phone: the same hero card stacked vertically, with the league filter chips scrolling sideways above it." width="26%">
</p>

<sub>Screenshots are from demo mode (`?demo=1`), which replays a saved game night.</sub>

## Features

- Live games across 6 leagues, ranked, with a "Watch this now" hero card
- A plain-language reason for each score ("One-possession game · 4th qtr, 2:14 left · Playoff")
- League filter chips, saved in your browser
- Refreshes every 30 seconds, and cards animate into their new order
- TV networks on each card and a link to the game on ESPN
- Demo mode that replays a saved busy night, for off-hours
- Handles errors gracefully: if one league's feed fails, the others still show
- Dark theme, mobile-first, WCAG 2.1 AA

## How the score works

```
score = min(100, 100 × Closeness × Lateness × Importance + OvertimeBonus)
```

- **Closeness:** the margin converted into sport-specific "possessions" (football 8 pts, basketball 3, hockey 1 goal, baseball 1 run). Bigger leads are more acceptable early in a game. In baseball, runners on base for a trailing team that is batting come off the lead, so a 3-run lead with the bases loaded counts as a 1-run game.
- **Lateness:** `0.3 + 0.7 × elapsed²`, so the end of the game matters most. Baseball has no clock, so `elapsed` is outs recorded ÷ 54.
- **Importance:** regular season ×1.0, postseason ×1.2, championship ×1.4.
- **Overtime:** +10 (extra innings count).

**Two worked examples** (numbers from the real `scoreGame`):

| Game | Closeness | Lateness | Importance | Score |
|---|---|---|---|---|
| NFL playoff, tied 20–20, 1:00 left in the 4th | 1.00 | 0.98 | ×1.2 | **100** (raw 117, capped) |
| NFL regular season, 31–10 at halftime | 0.00 | 0.48 | ×1.0 | **0** (a 3-possession lead is past the allowance) |

The app's **How scores work** dialog walks through the same formula with live numbers.

All league constants live in [`lib/leagues.ts`](lib/leagues.ts). The full spec is in [PRD.md §8](docs/PRD.md#8-scoring-model).

## Tech stack

| | |
|---|---|
| Framework | Next.js (App Router), React, TypeScript |
| Styling | Tailwind CSS |
| Rendering | The first ranking is rendered on the server and streamed into a prerendered shell (Next.js partial prerendering), then the browser takes over |
| Client data | SWR (30 s polling) |
| Animation | motion |
| Tests | Vitest |
| Hosting | Vercel (Hobby), with the API response cached on Vercel's CDN for 20 s |
| CI | GitHub Actions: lint, typecheck and tests on every push |
| Data | ESPN public scoreboard JSON (unofficial, no key) |

How a request flows: the page's first HTML already holds the ranking (`page → getRankedGames → fetch 5 ESPN scoreboards in parallel → adapter → scoreGame → rank`), so the "Watch this now" card shows without waiting for JavaScript. After that the browser polls `/api/games`, which runs the same pipeline and returns JSON. The architecture is described in [PLAN.md](docs/PLAN.md).

## Prerequisites (Windows)

- **Node.js 22 or newer.** 24 LTS is recommended. Install from https://nodejs.org or with `winget install OpenJS.NodeJS.LTS`.
- **Git:** `winget install Git.Git`
- **VS Code** (recommended extensions: ESLint, Tailwind CSS IntelliSense, Vitest)
- Optionally, a Vercel account for deploying. Nothing else is needed: no database and no API keys.

Check your setup in PowerShell:

```powershell
node -v   # v22.x or newer
npm -v
git --version
```

## Setup and run

```powershell
git clone https://github.com/ericmignardi/nailbiter.git
cd nailbiter
npm install
Copy-Item .env.example .env.local   # optional; every value has a default
npm run dev
```

Then open:
- http://localhost:3000: live rankings
- http://localhost:3000/?demo=1: demo mode
- http://localhost:3000/api/games: the raw ranked JSON

## Environment variables

Nothing is required. These optional settings go in `.env.local`:

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_REFRESH_MS` | `30000` | How often the browser checks for new data, in milliseconds |
| `API_CACHE_SECONDS` | `20` | `s-maxage` on `/api/games` (how long the CDN caches it) |
| `ESPN_TIMEOUT_MS` | `4000` | Timeout for each league's request to ESPN |

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server on http://localhost:3000 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` (route and layout types) then `tsc --noEmit` |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run fixtures:capture` | Save the current ESPN scoreboards to `fixtures/espn/` |
| `npm run fixtures:capture -- --demo` | Save them to `fixtures/demo/` (the demo-mode data) |

All scripts run in PowerShell or cmd. None of them need bash or WSL.

## Project structure

```
app/            Next.js pages and the /api/games route
components/     UI components (HeroCard, GameCard, HeatMeter, SportFilter, states...)
hooks/          useGames (SWR polling), useSportFilter (localStorage)
lib/
  leagues.ts    Per-league config: periods, clock, scoring constants
  games.ts      Pipeline: source → adapter → score → rank
  espn/         The only code that knows about ESPN (fetch + adapter)
  scoring/      Pure scoring, elapsed time, reasons, ranking
fixtures/       Real ESPN snapshots for tests (espn/) and demo mode (demo/)
scripts/        capture-fixtures.mjs
tests/          Vitest specs
docs/           PRD, plan, design reference, screenshots, kickoff decision log
.github/        CI workflow
```

## Deploying

1. Push the repo to GitHub.
2. In Vercel, go to **Add New → Project**, import the repo and accept the defaults (Next.js is detected automatically).
3. Every push to `main` deploys to production, and other branches get preview URLs.

## Limitations and disclaimer

- Data comes from **ESPN's public, unofficial endpoints. Nailbiter is not affiliated with ESPN.** The endpoints may change without notice. All ESPN-specific code is in `lib/espn/`, so switching providers is a change to one module.
- Team logos are loaded from ESPN's CDN (through ESPN's own image resizer, at 128 px) and are not stored in this repo.
- Soccer and women's leagues aren't included yet (see the v2 list in [PRD.md](docs/PRD.md#7-feature-list-by-priority)).
- No betting or gambling features.

## Docs

- [PRD.md](docs/PRD.md): requirements, user stories, scoring model, data model
- [PLAN.md](docs/PLAN.md): architecture and phased build plan
- [DESIGN-PROMPT.md](docs/DESIGN-PROMPT.md): prompt for creating the UI design
