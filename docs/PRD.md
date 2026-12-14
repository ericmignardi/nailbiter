# Nailbiter — Product Requirements Document

_Version 1.0 · 2026-12-13 · Owner: Eric · Status: Approved for build_

## 1. Summary

Nailbiter is a one-page web app that ranks every live game across major North American sports by a **watchability score** (0–100). The score is based on how close the game is, how late in the game it is, and how much the game matters. Users open the site, see which game to watch right now and why, and switch channels.

## 2. Problem

On a busy sports night, a fan might have 6–15 games live at once across the NFL, NBA, NHL and college sports. Checking each one by flipping channels or opening several score apps is slow, so the fan either gets stuck choosing or misses the close finish. Score apps show every result but don't answer the question that matters: **"Which game should I be watching right now?"**

## 3. Users

**Primary: the multi-sport TV watcher.** Someone who regularly watches live sports on TV, follows more than one league, and is usually holding a phone while watching. They want an answer in seconds, without signing up or setting anything up.

**Secondary: a recruiter or hiring manager** viewing the portfolio piece. They visit at a random time, possibly when no games are live, and spend about 60 seconds deciding whether the work is impressive.

## 4. Goals and non-goals

### Goals
1. Show a ranked list of all live games across 5 leagues, with the best one at the top, within 2 seconds of the page opening.
2. Make every ranking explainable with plain-language reasons on each card.
3. Keep the list current without user action (refreshes about every 30 seconds).
4. Always work as a demo, even when no games are live.
5. Cost $0 to run, and be buildable in 4–8 hours.

### Non-goals (MVP)
- User accounts, sign-in or saved favorite teams
- Rankings of upcoming games before they start ("what to watch tonight")
- Push or email alerts
- Play-by-play, box scores, stats or video
- Betting odds or any gambling features
- MLB, soccer, WNBA and women's college sports
- Light theme
- Native mobile apps

## 5. Scope

**Leagues (MVP):** NFL, NBA, NHL, NCAA football (FBS), NCAA men's basketball (Division I).

**Data source:** ESPN's public, unofficial, keyless scoreboard JSON endpoints, used only from the server and kept behind a single adapter module. The site states that it is not affiliated with ESPN.

## 6. User stories and acceptance criteria

### US-1 · See live games ranked (MVP)
_As a fan, I want to see every live game ranked by how watchable it is right now, so I can choose instantly._
- [ ] The main page lists every in-progress game (including halftime and intermissions) from the 5 MVP leagues.
- [ ] Games that haven't started, have finished, or are postponed or canceled are not listed.
- [ ] Games are sorted by watchability score, highest first. Ties are broken by raw (uncapped) score, then by lateness.
- [ ] The #1 game appears as a larger hero card labeled "Watch this now."
- [ ] While the first load is in progress, a skeleton hero card and skeleton game cards are shown.
- [ ] Each card shows: rank, league badge, both teams (logo, short name, score, and record when available), period and clock (or "Halftime" / "End of 2nd" / "OT"), a watchability score from 0 to 100 with a heat meter, and a status tag ("Live" / "Halftime").
- [ ] The page shows its first content in under 2 seconds on a mid-range phone over 4G.

### US-2 · Understand why a game ranks where it does (MVP)
_As a fan, I want a one-line reason for each score, so I trust the ranking._
- [ ] Each card shows 1–4 short reasons generated from the score's parts, e.g. "One-possession game · 4th qtr, 2:14 left · Playoff · Overtime."
- [ ] The reasons always match the numbers behind the score. They come from the same function, so they can't disagree.

### US-3 · Filter by sport (MVP)
_As a fan, I want to show only the leagues I care about._
- [ ] Filter chips: **All**, NFL, NBA, NHL, CFB, CBB. Several leagues can be selected at once. Selecting **All** clears the other selections.
- [ ] Each chip shows how many games of that league are live, e.g. "NBA 4".
- [ ] The selection is saved in `localStorage` (`nailbiter:leagues`) and restored on the next visit.
- [ ] If the filter hides every live game, a filtered-empty state says how many games are live elsewhere and offers a "Show all" button.
- [ ] The chips can be used with the keyboard and have the correct pressed state (`aria-pressed`).

### US-4 · Stay up to date automatically (MVP)
_As a fan, I want the list to update by itself while I watch._
- [ ] Data refreshes every 30 seconds while the tab is visible, and refreshing pauses when the tab is hidden.
- [ ] When the ranking changes, cards animate smoothly into their new positions. The animation is turned off when the user has reduced motion enabled.
- [ ] A "Updated 12s ago" indicator shows how fresh the data is.
- [ ] Rank changes are announced politely to screen readers (`aria-live="polite"`), and only for the top game changing, to avoid noise.

### US-5 · Know where to watch (MVP)
_As a TV watcher, I want to see which channel a game is on._
- [ ] Each card shows the TV or streaming networks from the data (e.g. "ESPN · ABC") when they're available. If none are listed, nothing is shown.
- [ ] Each card links to the game's ESPN page in a new tab, with `rel="noopener noreferrer"`.

### US-6 · Handle times with no live games (MVP)
_As a visitor at an off-hour, I want to know when games start and still see what the app does._
- [ ] When no MVP-league games are live, an empty state says so, shows the next scheduled start time in the user's local time zone (e.g. "Next game: Lakers @ Celtics, 7:30 PM"), and shows a **"Try demo mode"** button.

### US-7 · Demo mode (MVP)
_As a recruiter, I want to see the app working on a busy night regardless of when I visit._
- [ ] `?demo=1` loads saved real ESPN snapshots from a busy game night and runs them through the same pipeline (adapter, then scoring, then ranking).
- [ ] A clear banner says "Demo mode: replaying a saved game night" with an "Exit demo" link.
- [ ] The demo URL can be shared.

### US-8 · Learn how scoring works (MVP)
_As a curious user or interviewer, I want to see the formula._
- [ ] A "How scores work" link opens an accessible dialog (traps focus, closes with Esc, returns focus where it was) explaining Closeness, Lateness, Importance and the overtime bonus in plain language with one worked example.

### US-9 · Graceful errors (MVP)
_As a user, I want the app to keep working when part of the data fails._
- [ ] If one league's feed fails, games from the other leagues still appear, and a small notice says e.g. "NHL scores unavailable right now."
- [ ] If every feed fails and there's no cached data, an error state appears with a **Retry** button and a link to demo mode.
- [ ] If a refresh fails while data is already showing, the existing data stays on screen and a "Couldn't refresh, retrying" indicator appears.

### US-10 · Accessible and mobile-first (MVP)
- [ ] Meets WCAG 2.1 AA color contrast on the dark theme.
- [ ] The heat meter always shows the number, so information is never conveyed by color alone.
- [ ] Everything can be done with a keyboard, and focus is always visible.
- [ ] The layout works from 320 px wide up to desktop, and is easy to use one-handed on a phone.
- [ ] Lighthouse scores are 90 or higher for Accessibility and Performance on mobile.

## 7. Feature list by priority

| Feature | Priority | Story |
|---|---|---|
| Live game ranking across 5 leagues | MVP | US-1 |
| Watchability score plus reasons | MVP | US-1, US-2 |
| Hero "Watch this now" card | MVP | US-1 |
| League filter chips (saved locally) | MVP | US-3 |
| Auto-refresh with animated reorder | MVP | US-4 |
| Broadcast networks and ESPN link | MVP | US-5 |
| Empty state with next start time | MVP | US-6 |
| Demo mode | MVP | US-7 |
| "How scores work" dialog | MVP | US-8 |
| Partial or total error handling | MVP | US-9 |
| Accessibility and responsive layout | MVP | US-10 |
| MLB (formula based on inning, outs and runners) | v2 · **done** | — |
| Soccer (clock counts up, draws, stoppage time) | v2 | — |
| WNBA / NCAAW (config only) | v2 | — |
| "Tonight" pre-game rankings | v2 | — |
| Favorite teams boost | v2 | — |
| "Tell me when a game gets close" alerts | v2 | — |
| Excitement signals from play-by-play (lead changes, runs) | v2 | — |
| ESPN win probability as a scoring input | v2 | — |
| Light theme | v2 | — |

## 8. Scoring model

```
raw   = 100 × Closeness × Lateness × Importance + OvertimeBonus
score = min(100, round(raw))
```

| Part | Range | Definition |
|---|---|---|
| **Closeness** | 0–1 | `possessions = margin / possessionPoints[league]`. If `possessions ≤ 1`, closeness is 1. Otherwise `1 − (possessions − 1) / (allowed − 1)`, limited to 0–1, where `allowed` drops in a straight line from `tolEarly` (start of game) to `tolLate` (end of regulation) as the game goes on. |
| **Lateness** | 0.3–1 | `0.3 + 0.7 × elapsed²`, where `elapsed` is the fraction of regulation time played (0–1; overtime = 1; during a break such as halftime or an intermission = completed periods ÷ total periods). |
| **Importance** | ×1.0 / ×1.2 / ×1.4 | Regular season / postseason (`season.type = 3`) / championship (event notes match a keyword list: "Super Bowl", "NBA Finals", "Stanley Cup Final", "National Championship"). |
| **OvertimeBonus** | +10 | Added when the period number is past regulation. |

**Starting league settings** (all in `lib/leagues.ts`, and tuned in Phase 4):

| League | Periods × length | possessionPoints | tolEarly | tolLate |
|---|---|---|---|---|
| NFL | 4 × 15:00 | 8 | 3 | 1.5 |
| NCAAF | 4 × 15:00 | 8 | 3 | 1.5 |
| NBA | 4 × 12:00 | 3 | 6 | 2.5 |
| NCAAM | 2 × 20:00 | 3 | 6 | 2.5 |
| NHL | 3 × 20:00 | 1 | 3 | 2 |
| MLB (v2) | 9 innings × 6 outs | 1 | 6 | 3 |

**Baseball (v2).** No clock: `elapsed` is outs recorded ÷ 54, using the inning half (top, middle, bottom, end) and the outs. Extra innings count as overtime. Before closeness is worked out, runners on base for a trailing team that is batting come off the lead (each one can score on a single swing), so a 3-run lead with the bases loaded is a one-run game. "World Series" in the event notes marks a championship. Reasons read "Tying run on base", "Tying run at the plate", "One-run game", "Bottom 9th · 2 outs" and "Extra innings · Bot 10th".

**Reasons** come from the same parts, e.g. closeness 1 gives "Tied" or "One-possession game", lateness above 0.8 gives "4th qtr, 2:14 left", importance gives "Playoff" or "Championship", and the bonus gives "Overtime".

**Sanity checks that must hold (unit tests):**
1. A tied NFL game with 1:00 left in the 4th quarter scores higher than a 20-point NBA game in the 2nd quarter.
2. The same margin and time score higher in the postseason than in the regular season.
3. A 1-goal NHL game in the 3rd period scores higher than a 3-goal NHL game in the 3rd.
4. A 10-point NBA lead has a higher **closeness** value in the 1st quarter than with 2:00 left in the 4th, because early leads are less decisive. Lateness pulls the other way, so this test checks closeness on its own.
5. Overtime games always get the bonus, and the displayed score never goes above 100.

## 9. Data model

No database. All data is temporary: built for each request from ESPN, then cached by the CDN.

```ts
type LeagueId = 'nfl' | 'nba' | 'nhl' | 'ncaaf' | 'ncaam';

interface LeagueConfig {
  id: LeagueId;
  label: string;            // "NFL", "CFB", "CBB"
  sport: 'football' | 'basketball' | 'hockey';
  espnPath: string;         // e.g. "football/nfl"
  query?: string;           // e.g. "groups=50&limit=300" for full D-I slates
  periods: number;
  periodSeconds: number;
  possessionPoints: number;
  tolEarly: number;
  tolLate: number;
  periodLabel: (n: number) => string;  // "Q4", "2nd", "OT", "2OT"
}

interface Team {
  id: string;
  abbr: string;
  shortName: string;
  logoUrl?: string;
  score: number;
  record?: string;
}

type GameStatus = 'scheduled' | 'live' | 'break' | 'final' | 'postponed';

interface Game {
  id: string;
  league: LeagueId;
  status: GameStatus;       // 'break' = halftime / intermission / end of period
  period: number;
  clockSeconds: number;     // seconds left in the current period
  displayClock: string;
  statusDetail: string;     // ESPN short detail, e.g. "4th - 2:14"
  home: Team;
  away: Team;
  seasonType: 'pre' | 'regular' | 'post';
  isChampionship: boolean;
  notes?: string;           // e.g. "CFP Quarterfinal - Rose Bowl"
  broadcasts: string[];     // ["ESPN", "ABC"]
  startTime: string;        // ISO
  espnUrl?: string;
}

interface ScoreBreakdown {
  closeness: number;
  lateness: number;
  importance: number;
  overtimeBonus: number;
  raw: number;
}

interface ScoredGame extends Game {
  score: number;            // 0–100, displayed
  breakdown: ScoreBreakdown;
  reasons: string[];
}

interface GamesResponse {
  mode: 'live' | 'demo';
  generatedAt: string;      // ISO
  games: ScoredGame[];      // live + break only, ranked
  counts: Record<LeagueId, number>;
  nextGame?: { league: LeagueId; label: string; startTime: string };
  errors: { league: LeagueId; message: string }[];
}
```

Relationships: a `LeagueConfig` has many `Game`s, and each `Game` has exactly two `Team`s. A `ScoredGame` is a `Game` plus the output of `scoreGame(game, config)`.

## 10. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | First content < 2 s on mobile 4G. `/api/games` < 1.5 s on a cache miss (5 fetches in parallel, 4 s timeout each). |
| Freshness | CDN cache `s-maxage=20, stale-while-revalidate=40`. Client polls every 30 s. |
| Accessibility | WCAG 2.1 AA. Numbers shown alongside colors. Keyboard support. Visible focus. `aria-live="polite"`. Reduced motion respected. |
| Security | The server only fetches from a fixed allowlist of ESPN URLs and never builds URLs from user input. No secrets, no user data. |
| Cost | $0 (Vercel Hobby, no paid APIs). |
| Compliance | Footer: "Data from ESPN's public, unofficial endpoints. Not affiliated with ESPN." Logos are loaded from ESPN's URLs, not stored in the repo. No gambling content. |
| Browser support | Latest Chrome, Edge, Safari and Firefox, plus iOS Safari and Android Chrome. |
| Dev environment | Native Windows + PowerShell + VS Code. No bash-only scripts. |

## 11. Success metrics (portfolio)

1. **The ranking makes sense:** on 2 real game nights, the top 3 games match Eric's own judgment in at least 8 of 10 spot checks.
2. **Speed and accessibility:** Lighthouse mobile scores of 90 or higher for Performance and Accessibility.
3. **Reliability:** the demo URL works at any hour, and partial failures still show the other leagues.
4. **Quality signal:** scoring and adapter unit tests pass in CI, and the 5 sanity checks in §8 are written as tests.
5. **Shippable:** public Vercel URL, README with a screenshot or GIF, built in ≤ 8 hours.

## 12. Risks and mitigations

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| ESPN changes or blocks the endpoints | Medium | High | Single adapter module. CDN cache keeps call volume low. Demo mode. Clear error state. |
| ESPN JSON differs by league (clock, overtime, missing fields) | High | Medium | Capture real fixtures for all 5 leagues first (Phase 1). Adapter tests run against them. Missing fields are handled safely. |
| Rankings feel wrong | Medium | Medium | Sanity-check tests. All constants in config. Tuning pass on a live night. |
| No live games when someone visits | High | Medium | Demo mode plus the next start time. |
| College slates are huge or only show ranked teams by default | Medium | Low | Use the `groups` and `limit` query parameters (verify in Phase 1). Cap the list at 50 cards. |
| Time-zone and date rollover (games after midnight ET) | Low | Low | Use ESPN's default "today" scoreboard. Display times in the user's local time zone. |
| Build takes longer than budgeted | Medium | Low | Each phase ends with something that runs, so you can stop after any phase. |

## 13. Open questions

1. ~~Which exact `groups` values give full D-I college slates?~~ **Closed 2026-12-13:** use `groups=50&limit=300` for NCAAM and `groups=80&limit=300` for NCAAF. Without `groups`, NCAAM returned only 14 featured games instead of the full 102-game D-I slate, and NCAAF mixed in FCS games. Recorded in `lib/leagues.ts`.
2. Final tolerance constants. **Tune in Phase 4 on a real game night.**
