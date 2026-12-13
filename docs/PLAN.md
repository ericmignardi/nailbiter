# Nailbiter: Build Plan

_Version 1.0 · 2026-12-13 · Total budget: 4–8 hours · See [PRD.md](PRD.md) for requirements._

## 1. Architecture overview

```
┌──────────── Browser (mobile-first, dark UI) ────────────┐
│  app/page.tsx (partial prerender)                        │
│   ├─ static shell: header + skeleton (from the CDN)      │
│   └─ streamed: ranking rendered on the server            │
│      (lib/initial-games.ts → getRankedGames, cached 20s; │
│       saved filter read from the "nailbiter-leagues"     │
│       cookie), then hydrated in the browser:             │
│   ├─ useSportFilter()  → localStorage "nailbiter:leagues"│
│   │                      + cookie mirror for the server  │
│   ├─ useGames()        → SWR, fallbackData = server data,│
│   │                      refreshInterval 30s, paused     │
│   │                      when tab hidden                 │
│   └─ HeroCard / GameCard list (motion layout animation)  │
└───────────────┬──────────────────────────────────────────┘
                │ GET /api/games            (?demo=1)
┌───────────────▼──────── Vercel (Node.js, Fluid Compute) ─┐
│  app/api/games/route.ts                                  │
│   Cache-Control: public, s-maxage=20, stale-while-revalidate=40
│   └─ lib/games.ts  getRankedGames({ demo })              │
│        1. source  : lib/espn/fetch.ts (5 leagues in parallel,
│                     4s timeout, URL allowlist)           │
│                     or lib/demo.ts (fixtures/demo/*.json)│
│        2. adapter : lib/espn/adapter.ts  ESPN JSON → Game[]
│        3. score   : lib/scoring/score.ts  pure function   │
│        4. rank    : lib/scoring/rank.ts   sort + filter   │
└───────────────┬──────────────────────────────────────────┘
                │ fixed list of HTTPS URLs
        site.api.espn.com/apis/site/v2/sports/{sport}/{league}/scoreboard
```

**Design rules**
- **One-way data flow:** source → adapter → score → rank → JSON. Only `lib/espn/*` knows ESPN exists. Changing providers means writing a new adapter.
- **Pure core:** `scoreGame` and `rankGames` make no network calls and never read the current time, so they're fully unit-testable.
- **One pipeline for live and demo:** demo mode only swaps the *source* step, so the demo tests the real code.
- **Config, not code:** every league number lives in `lib/leagues.ts`.

## 2. Finalized stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js (latest, App Router) + React** | UI and API route in one project. Recognized portfolio stack. Deploys to Vercel with no configuration. |
| Language | **TypeScript (strict)** | ESPN's JSON is large and messy. Typing a clean `Game` once keeps the scoring code safe. |
| Styling | **Tailwind CSS** | Fast and consistent. The dark theme is easy to set up with design tokens. |
| Data fetching (client) | **SWR** | `refreshInterval`, pauses when the tab is hidden, keeps the previous data on error. Very small. |
| Animation | **motion** (Framer Motion) | `layout` prop gives the card-reorder animation in one line. Respects `useReducedMotion`. |
| Testing | **Vitest** | Fast, works with TypeScript out of the box, works on Windows. |
| Lint/format | ESLint (create-next-app default) + Prettier | Standard. |
| Hosting | **Vercel Hobby** | Free. Preview deploys on every push. CDN caches the API response. |
| Runtime | Node.js 22+ (24 LTS recommended locally) | Required by current Next.js. Vercel's default Node runtime. |
| Data | ESPN public scoreboard JSON (unofficial) | Free, no key, one format for all 5 leagues, includes season type and broadcasts. |
| Storage / auth | **None** | Live, read-only data. Filter lives in localStorage. |

## 3. Folder structure

```
nailbiter/
├─ app/
│  ├─ layout.tsx              # fonts, <html class="dark">, metadata
│  ├─ page.tsx                # main ranked list (client component shell)
│  ├─ globals.css             # Tailwind + design tokens
│  └─ api/games/route.ts      # GET → GamesResponse, Cache-Control headers
├─ components/
│  ├─ HeroCard.tsx            # "Watch this now" (#1)
│  ├─ GameCard.tsx            # ranked card
│  ├─ HeatMeter.tsx           # 0–100 bar + number
│  ├─ TeamRow.tsx
│  ├─ SportFilter.tsx         # chips with counts, aria-pressed
│  ├─ StatusBar.tsx           # "Updated 12s ago", refresh error indicator
│  ├─ DemoBanner.tsx
│  ├─ EmptyState.tsx          # no live games + next game + Try demo
│  ├─ FilteredEmptyState.tsx
│  ├─ ErrorState.tsx          # total failure + Retry
│  ├─ LeagueErrorNotice.tsx   # partial failure
│  ├─ SkeletonCard.tsx
│  ├─ HowItWorksDialog.tsx
│  └─ Footer.tsx              # ESPN disclaimer
├─ hooks/
│  ├─ useGames.ts
│  └─ useSportFilter.ts
├─ lib/
│  ├─ types.ts                # Game, ScoredGame, GamesResponse, LeagueConfig
│  ├─ leagues.ts              # LEAGUES config (5 leagues)
│  ├─ games.ts                # getRankedGames pipeline
│  ├─ demo.ts                 # loads fixtures/demo/*.json
│  ├─ espn/
│  │  ├─ fetch.ts             # allowlisted fetch with timeout
│  │  ├─ adapter.ts           # ESPN event → Game
│  │  └─ espn-types.ts        # minimal types for the ESPN fields we use
│  └─ scoring/
│     ├─ score.ts             # scoreGame(game, config) → {score, breakdown, reasons}
│     ├─ elapsed.ts           # fraction of regulation played
│     ├─ reasons.ts           # breakdown → human strings
│     └─ rank.ts              # filter live/break, sort, tie-break, cap 50
├─ fixtures/
│  ├─ espn/                   # raw captures used by adapter tests
│  └─ demo/                   # busy game night snapshot (one file per league)
├─ scripts/
│  └─ capture-fixtures.mjs    # Node script, works in PowerShell
├─ tests/
│  ├─ adapter.test.ts
│  ├─ elapsed.test.ts
│  ├─ score.test.ts           # includes PRD §8 sanity checks
│  ├─ rank.test.ts
│  └─ games.test.ts           # pipeline over demo fixtures
├─ docs/.kickoff-decisions.md
├─ .env.example
├─ PRD.md · PLAN.md · README.md · DESIGN-PROMPT.md
└─ package.json · tsconfig.json · vitest.config.ts · next.config.ts
```

## 4. Phased build plan

Each phase ends with something that runs. You can stop after any phase and still have a working app.

---

### Phase 0: Scaffold and deploy (≈ 30 min)

**Delivers:** the foundation for all stories, plus a live URL from the first hour.

**Tasks**
1. Install the prerequisites: Node 22+ (`node -v`), Git, and a GitHub account linked to Vercel.
2. Scaffold. `create-next-app` won't run in a folder that already has files (our docs are here), so scaffold into a temporary subfolder and move the files up. In PowerShell, from the project root:
   ```powershell
   npx create-next-app@latest _scaffold --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --yes
   Get-ChildItem _scaffold -Force | Where-Object { $_.Name -ne 'README.md' } | Move-Item -Destination . -Force
   Remove-Item _scaffold -Recurse -Force
   ```
   Then set `"name": "nailbiter"` in `package.json`.
3. Add dev dependencies: `npm i swr motion` and `npm i -D vitest @vitest/coverage-v8 prettier`. Add the `test`, `test:watch`, `typecheck` and `fixtures:capture` scripts (see README).
4. Replace the starter page with a "Nailbiter: coming soon" header in the dark theme. Add `.env.example` listing the optional `NEXT_PUBLIC_REFRESH_MS=30000`, `API_CACHE_SECONDS=20` and `ESPN_TIMEOUT_MS=4000` (all have defaults in code; see README).
5. `git init`, make the first commit, push to a new GitHub repo, and import it in Vercel. Check that the production URL loads.

**Done when**
- [x] `npm run dev` serves the placeholder at http://localhost:3000 on Windows.
- [x] `npm run build`, `npm run lint` and `npm test` (0 tests, no errors) all pass.
- [x] The public Vercel URL shows the placeholder.

---

### Phase 1: Data adapter and fixtures (≈ 1–1.5 h)

**Delivers:** the data side of US-1, US-5, US-6, US-7 and US-9. This phase reduces the biggest risk (inconsistent ESPN JSON).

**Tasks**
1. `lib/types.ts` and `lib/leagues.ts` with the 5 league configs from PRD §8 (ESPN paths: `football/nfl`, `basketball/nba`, `hockey/nhl`, `football/college-football`, `basketball/mens-college-basketball`).
2. `scripts/capture-fixtures.mjs`: fetch all 5 scoreboards and save them to `fixtures/espn/<league>-<YYYYMMDD-HHmm>.json`. Accept `--demo` to write into `fixtures/demo/` instead. Run it now, and again on a busy night for the demo set.
3. **Check the college slate parameters:** compare how many events come back with and without `groups=50` (NCAAM) and `groups=80` (NCAAF), plus `limit=300`. Record the result in `leagues.ts` and close PRD open question #1.
4. `lib/espn/adapter.ts`: map the ESPN event to a `Game`. Status comes from `status.type.state` (`pre` / `in` / `post`) plus `status.type.name` for halftime, end-of-period and postponed. Period, clock (`status.clock` in seconds), competitors (home/away, score, logo, abbreviation), `season.type`, `notes[0].headline` (championship keywords), `broadcasts[].names`, and the game link. Handle missing fields safely.
5. `lib/espn/fetch.ts`: build the URL only from `LEAGUES` (the allowlist), use `AbortSignal.timeout(ESPN_TIMEOUT_MS ?? 4000)`, and run all 5 with `Promise.allSettled` so one failure becomes an entry in `errors[]`.
6. `lib/demo.ts` + `lib/games.ts` (no scoring yet; return live and break games unranked) + `app/api/games/route.ts` with `Cache-Control: public, s-maxage=${API_CACHE_SECONDS ?? 20}, stale-while-revalidate=40`. Support `?demo=1`.
7. Work out `nextGame`: the earliest `scheduled` game across all leagues.
8. `tests/adapter.test.ts`: for each league fixture, check the status mapping, periods, clock, teams, scores and broadcasts.

**Done when**
- [ ] `fixtures/espn/` contains a real capture for all 5 leagues, including at least one live game. _(All 5 captured 2026-12-13 05:03 ET, but nothing was live at that hour: they hold only scheduled and final games. Run `npm run fixtures:capture` again while games are on.)_
- [x] http://localhost:3000/api/games returns `GamesResponse` JSON with normalized live games from real ESPN data. _(Checked against real ESPN data. No games were live, so `games` was empty and `nextGame` was set.)_
- [x] `/api/games?demo=1` returns games from `fixtures/demo/`. _(These are placeholder files built from real captures, with 28 games rewritten to in-progress states and scores. Each file has a `nailbiterNote` field saying so. Phase 4 task 2 replaces them.)_
- [x] Breaking one league's URL on purpose still returns the other leagues, plus an `errors[]` entry. _(Checked by hand, and covered by `tests/fetch.test.ts`. If every league fails, the API returns 503 with `no-store`.)_
- [x] Adapter tests pass. College `groups` values have been checked and recorded.

---

### Phase 2: Scoring and ranking (≈ 1–1.5 h)

**Delivers:** US-1 (ranking) and US-2 (reasons). The API now returns ranked games.

**Tasks**
1. `lib/scoring/elapsed.ts`: fraction of regulation played. Overtime counts as 1. A break counts as completed periods ÷ total periods.
2. `lib/scoring/score.ts`: implement PRD §8 exactly. Return `{ score, breakdown, reasons }`.
3. `lib/scoring/reasons.ts`: turn the breakdown into strings. Closeness: "Tied", "One-possession game", "Two-possession game", "Down 3 goals". Time: "4th qtr · 2:14 left", "Halftime", "3rd period". Importance: "Playoff", "Championship". Bonus: "Overtime". At most 4 reasons.
4. `lib/scoring/rank.ts`: keep `live` and `break` games, sort by `raw` descending, then by lateness descending. Cap the list at 50.
5. Connect scoring and ranking into `lib/games.ts`, and add `counts` per league.
6. Tests: `elapsed.test.ts` (each league, overtime, break), `score.test.ts` (the 5 PRD sanity checks, the cap of 100, the overtime bonus, the importance multipliers), `rank.test.ts` (ordering, tie-break, filtering), `games.test.ts` (pipeline on demo fixtures returns sorted results with valid scores).

**Done when**
- [x] `/api/games` and `/api/games?demo=1` return ranked games, each with `score`, `breakdown` and `reasons`. _(Checked on the production build. Live mode had no games on at the time, so the ranking was checked on the demo data. `counts` are taken after the 50-game cap so the filter chips match the cards shown.)_
- [x] All 5 PRD §8 sanity checks pass as tests. `npm test` passes. _(101 tests.)_
- [ ] Spot check: the order of the demo response looks right to you. _(Draft order: the three overtime games first, then the late one-score games, halftime games in the middle, and blowouts at 0. Large leads read "3-goal lead" / "21-point lead" rather than "Down 3 goals", which doesn't say which team is behind. College postseason reads "Postseason", because bowls and the NIT aren't playoffs.)_

---

### Phase 3: UI (≈ 1.5–2 h)

**Delivers:** the UI for US-1 to US-9. Use the Claude Design output from [DESIGN-PROMPT.md](DESIGN-PROMPT.md) as the visual reference.

**Tasks**
1. Design tokens in `globals.css` and the Tailwind theme (colors, the condensed display font through `next/font`, spacing, heat-meter gradient). Dark only.
2. `hooks/useGames.ts`: SWR on `/api/games` (with `?demo=1` passed through from the page URL), `refreshInterval` from `NEXT_PUBLIC_REFRESH_MS` (default 30000), `revalidateOnFocus: true`, keeps the previous data on error, and exposes `lastUpdated`.
3. `hooks/useSportFilter.ts`: multi-select state saved to `localStorage` (`nailbiter:leagues`). Reads it safely during server rendering.
4. Components: `HeroCard`, `GameCard`, `TeamRow`, `HeatMeter` (number always visible), `SportFilter` (counts, `aria-pressed`), `StatusBar` ("Updated Ns ago", refresh-failed indicator), `DemoBanner`, `SkeletonCard`.
5. States: `EmptyState` (next game in local time + "Try demo mode"), `FilteredEmptyState` ("Show all"), `ErrorState` (Retry + demo link), `LeagueErrorNotice`.
6. `motion` `layout` on the card list. Turn it off with `useReducedMotion`. Put an `aria-live="polite"` region that announces only when the #1 game changes.
7. `HowItWorksDialog`: accessible dialog (native `<dialog>` or a headless pattern) with a worked example. `Footer` with the ESPN disclaimer.
8. Broadcast names and the "Open on ESPN" link (`target="_blank" rel="noopener noreferrer"`) on each card.

**Done when**
- [ ] Opening the site during live games shows a hero card plus ranked cards with scores, reasons, networks and heat meters. _(Checked on `?demo=1` at 320, 390 and 1440 px against the design artboards. Nothing was live during the build, so check again during real games.)_
- [x] Filtering works, the counts are correct, and the selection survives a reload. _(Checked in headless Edge: `aria-pressed`, card count and `nailbiter:leagues` all update, and the selection is restored after a reload.)_
- [ ] Leaving the tab open shows refreshes every 30 s and animated reordering. _(Polling and the "Updated Ns ago" counter are wired up. The reorder animation and the ▲N "moved" highlight need a real game night, because the demo data doesn't change between refreshes.)_
- [ ] Each state can be reached and looks right: loading, no live games, filtered empty, partial error, total error (test by blocking the network in DevTools), and demo banner. _(Loading, no live games, total error, refresh failed and demo were checked in the browser. Filtered empty and partial error compile and follow the design, but weren't seen: the demo has no league at 0, and a league failure happens on the server.)_
- [x] The dialog opens and closes with the keyboard, and focus returns to where it was. _(Native `<dialog>` with `showModal()`: Enter opens it, Tab stays inside, Esc closes it, and focus returns to "How scores work".)_

---

### Phase 4: Polish, tuning and shipping (≈ 1 h)

**Delivers:** US-10, tuned rankings, and a portfolio-ready repo.

**Tasks**
1. **Tuning pass on a real game night:** compare the top 3 with your own judgment 10 times. Adjust `tolEarly`, `tolLate` and `possessionPoints` in `lib/leagues.ts`, and update the tests if a sanity case changes. Close PRD open question #2.
2. Refresh the demo fixtures from that busy night (`npm run fixtures:capture -- --demo`).
3. Accessibility: run Lighthouse and axe DevTools, check contrast, tab through everything, test with Windows Narrator, and test reduced motion (Windows Settings → Accessibility → Visual effects → Animation effects off).
4. Performance: Lighthouse mobile ≥ 90. Use `next/image` with `remotePatterns` for ESPN logo URLs (`a.espncdn.com`), or plain `<img>` with a fixed width and height.
5. Metadata: title, description, Open Graph image (a screenshot of the hero card), favicon.
6. README: add a screenshot or GIF, the live URL, the demo URL, and a section titled "How the score works."
7. Optional: a GitHub Actions workflow that runs `npm ci`, `npm run lint`, `npm run typecheck` and `npm test` on push.
8. Push to `main`, confirm the Vercel production deploy, and test on a real phone.

**Done when**
- [x] Lighthouse mobile: Performance ≥ 90 and Accessibility ≥ 90. _(One run of Lighthouse 13, mobile, on the local production build, 2026-12-13. Accessibility, Best Practices and SEO scored 100 on both `/` and `?demo=1`. Performance scored 82 on `/` (LCP 3.8 s, TBT 290 ms) and 39 on `?demo=1` (LCP 5.9 s, TBT 6.7 s). The demo TBT looks like noise: most of its long tasks were "Unattributable", and a DevTools trace of the same page with 4× CPU throttling spent only 1.7 s on the main thread in 10 s. The real, structural cost is LCP. The page renders on the client only, so the hero score waits for JS and then `/api/games` (render delay 1.4–3.6 s). Getting to 90 likely meant server-rendering the first ranked list, which is now done: the ranking streams into the prerendered shell, the hero is in the first HTML, and the browser no longer fetches on load. Measured locally (mobile emulation, 4× CPU, slow 4G, 3 runs each), LCP fell from 2.9–4.1 s to 1.2–1.8 s on `?demo=1` and from 2.7–3.5 s to about 0.95 s on `/`. Blocking time is about 550–630 ms on `?demo=1` and 370 ms on `/`, mostly first layout and React hydration. Off-screen cards now use `content-visibility: auto`. Lighthouse 13 (mobile, local production build) after the change: `?demo=1` scored **100** in all four categories (LCP 0.9 s, TBT 50 ms). `/` scored 67 (LCP 3.2 s, TBT 1.5 s). Nearly all of that blocking time was a single 1.4 s "Unattributable" task, the same pattern as the first run's demo result, and it didn't reproduce: a DevTools trace of `/` with a cold server cache had no task over 231 ms. Lighthouse 13 against production afterwards: `/` scored **98** (LCP 2.4 s, TBT 50 ms), so the local 67 was noise. `?demo=1` scored **89** (LCP 3.7 s simulated, about 0.8 s observed, TBT 80 ms): Lighthouse's simulated slow phone counted the four on-screen logos, which Chrome loaded at High priority, against the hero score. Logos are now `fetchPriority="low"` (checked in DevTools: all Low). Final run on production (2026-12-13): `/` Performance **97**, `?demo=1` **90**, Accessibility, Best Practices and SEO **100** on both. The demo page passes with no margin: its simulated LCP (3.5 s) is the weak spot, so expect it to land at 88–92 from run to run. Smaller fixes made after the run: a preconnect to `a.espncdn.com`, and resized logos for ESPN's `/guid/` paths too (one was 143 KB). Run Lighthouse again on production to confirm. axe-core (WCAG 2.1 A/AA + best practices) is clean on `?demo=1` at 1440 px and 390 px and on the live "no games" page. It found one real issue, now fixed: each game card was a single link whose `aria-label` replaced its visible text (WCAG 2.5.3). Cards now use a "stretched link" pattern. Logos go through ESPN's own resizer at 128 px (about 5 KB each instead of 38 KB), so `next/image` isn't needed.)_
- [ ] The top 3 match your judgment in at least 8 of 10 spot checks. _(Needs a real game night. Tasks 1 and 2, the tuning pass and the busy-night demo capture, are still to do, and PRD open question #2 stays open until then.)_
- [ ] The production URL and the `?demo=1` URL both work on a phone. _(Checked with mobile emulation at 390 px; still needs a real phone. Screen reader (Narrator) and Windows reduced-motion checks also still need to be done by hand. `useReducedMotion` is wired up.)_
- [x] The README has a screenshot, live links and setup steps that work on a fresh Windows clone. _(Fresh clone in PowerShell: `npm install`, `npm test` (122 tests) and `npm run build` all pass. Also added: OG image, favicon/SVG/Apple icons, metadata, and a GitHub Actions CI workflow.)_

---

## 5. Story → phase traceability

| Story | Data / API | UI | Done in |
|---|---|---|---|
| US-1 Ranked live games | P1, P2 | P3 | P3 |
| US-2 Reasons | P2 | P3 | P3 |
| US-3 Sport filter | P2 (`counts`) | P3 | P3 |
| US-4 Auto-refresh + animation | P1 (cache headers) | P3 | P3 |
| US-5 Where to watch | P1 (`broadcasts`, `espnUrl`) | P3 | P3 |
| US-6 No live games | P1 (`nextGame`) | P3 | P3 |
| US-7 Demo mode | P1 | P3, P4 (fresh fixtures) | P4 |
| US-8 How scores work | — | P3 | P3 |
| US-9 Graceful errors | P1 (`errors[]`) | P3 | P3 |
| US-10 Accessible + mobile | — | P3 | P4 |

## 6. Time budget

| Phase | Estimate | Running total |
|---|---|---|
| 0 Scaffold + deploy | 0.5 h | 0.5 h |
| 1 Adapter + fixtures | 1–1.5 h | 2 h |
| 2 Scoring + tests | 1–1.5 h | 3.5 h |
| 3 UI | 1.5–2 h | 5.5 h |
| 4 Polish + ship | 1 h | **6.5 h** (≈ 1.5 h buffer before 8 h) |

If you're running late, cut in this order: the GitHub Actions workflow, the Open Graph image, the reorder animation, then the "Updated Ns ago" indicator. Never cut demo mode or the error states.
