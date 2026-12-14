import { CHAMPIONSHIP_KEYWORDS, LEAGUES } from "../leagues";
import type {
  BaseballSituation,
  Game,
  GameStatus,
  InningHalf,
  LeagueId,
  Team,
} from "../types";
import type {
  EspnCompetitor,
  EspnEvent,
  EspnLink,
  EspnScoreboard,
  EspnSituation,
  EspnStatus,
} from "./espn-types";

// ESPN scoreboard JSON -> Game[]. The only place that knows ESPN's shape.

/** Status names that mean the game is not being played and won't be today. */
const NOT_PLAYING = new Set([
  "STATUS_POSTPONED",
  "STATUS_CANCELED",
  "STATUS_CANCELLED",
  "STATUS_SUSPENDED",
  "STATUS_FORFEIT",
  "STATUS_ABANDONED",
]);

/** In-game status names that mean play is stopped between periods. */
const BREAK = new Set([
  "STATUS_HALFTIME",
  "STATUS_END_PERIOD",
  "STATUS_END_OF_PERIOD",
  "STATUS_END_OF_REGULATION",
  "STATUS_INTERMISSION",
]);

export function mapStatus(status: EspnStatus | undefined): GameStatus {
  const name = status?.type?.name?.toUpperCase() ?? "";
  const state = status?.type?.state;
  if (NOT_PLAYING.has(name)) return "postponed";
  if (state === "post" || status?.type?.completed) return "final";
  if (state === "in") return BREAK.has(name) ? "break" : "live";
  return "scheduled";
}

function toNumber(value: unknown, fallback = 0): number {
  const n =
    typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));
  return Number.isFinite(n) ? n : fallback;
}

/** Only https URLs on an ESPN-owned host, since these end up in <a href> and <img src>. */
function espnHttpsUrl(value: string | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    const host = url.hostname;
    const ok =
      url.protocol === "https:" &&
      (host === "espn.com" ||
        host.endsWith(".espn.com") ||
        host === "espncdn.com" ||
        host.endsWith(".espncdn.com"));
    return ok ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Logos are shown at 30–44 px, so 128 px covers a 3× screen. */
const LOGO_PX = 128;

/**
 * ESPN's logos are 500 px PNGs (~40 KB). Route ESPN CDN images through ESPN's
 * own resizer ("combiner") so each one is ~5 KB, with no image-optimization
 * cost on our side. Anything else falls back to the plain allowlisted URL.
 */
export function espnLogoUrl(value: string | undefined): string | undefined {
  const safe = espnHttpsUrl(value);
  if (!safe) return undefined;
  const url = new URL(safe);
  // Team logos live under /i/ (most teams) or /guid/ (some college teams,
  // whose originals can be ~140 KB). Both resize fine.
  const resizable = ["/i/", "/guid/"].some((p) => url.pathname.startsWith(p));
  if (url.hostname !== "a.espncdn.com" || !resizable) {
    return safe;
  }
  const params = new URLSearchParams({
    img: url.pathname,
    w: String(LOGO_PX),
    h: String(LOGO_PX),
  });
  return `https://a.espncdn.com/combiner/i?${params.toString().replace(/%2F/g, "/")}`;
}

function adaptTeam(c: EspnCompetitor): Team | null {
  const t = c.team;
  if (!t) return null;
  const id = t.id ?? c.id;
  if (!id) return null;
  const abbr = t.abbreviation ?? t.shortDisplayName ?? t.name ?? "???";
  const overall =
    c.records?.find(
      (r) => r.type === "total" || r.type === "ytd" || r.name === "overall",
    ) ?? c.records?.[0];
  return {
    id,
    abbr,
    shortName: t.shortDisplayName ?? t.name ?? t.displayName ?? abbr,
    logoUrl: espnLogoUrl(t.logo),
    score: toNumber(c.score),
    record: overall?.summary || undefined,
  };
}

/** ESPN sends "2026-12-13T18:00Z"; normalize to a full ISO string ("" if unparseable). */
function toIso(value: string | undefined): string {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : "";
}

function seasonType(type: number | undefined): Game["seasonType"] {
  if (type === 1) return "pre";
  if (type === 3) return "post";
  return "regular";
}

function broadcastNames(
  broadcasts: { market?: string; names?: string[] }[] | undefined,
) {
  // National networks first, then regional ones, without duplicates.
  const sorted = [...(broadcasts ?? [])].sort(
    (a, b) => Number(b.market === "national") - Number(a.market === "national"),
  );
  const names = sorted.flatMap((b) => b.names ?? []).map((n) => n.trim());
  return [...new Set(names.filter(Boolean))];
}

function gameUrl(links: EspnLink[] | undefined): string | undefined {
  const link =
    links?.find(
      (l) => l.rel?.includes("summary") && l.rel.includes("desktop"),
    ) ?? links?.[0];
  return espnHttpsUrl(link?.href);
}

export function isChampionshipNote(note: string | undefined): boolean {
  if (!note) return false;
  const lower = note.toLowerCase();
  return CHAMPIONSHIP_KEYWORDS.some((k) => lower.includes(k.toLowerCase()));
}

/** ESPN puts the half in the status text: "Top 7th", "Bot 7th", "Mid 7th", "Middle 7th", "End 7th". */
const HALF_TEXT: [RegExp, InningHalf][] = [
  [/^top\b/i, "top"],
  [/^bot(?:tom)?\b/i, "bottom"],
  [/^mid(?:dle)?\b/i, "middle"],
  [/^end\b/i, "end"],
];

export function inningHalf(status: EspnStatus | undefined): InningHalf | null {
  const texts = [status?.type?.shortDetail, status?.type?.detail];
  for (const text of texts) {
    const t = text?.trim() ?? "";
    const hit = HALF_TEXT.find(([re]) => re.test(t));
    if (hit) return hit[1];
  }
  return null;
}

/** Undefined unless the game is on and the half can be read. */
function baseballSituation(
  status: EspnStatus | undefined,
  situation: EspnSituation | undefined,
): BaseballSituation | undefined {
  const half = inningHalf(status);
  if (!half) return undefined;
  // Between halves ESPN still sends the last batting side's outs and runners.
  const batting = half === "top" || half === "bottom";
  return {
    half,
    outs: batting
      ? Math.min(3, Math.max(0, Math.trunc(toNumber(situation?.outs))))
      : 0,
    onFirst: batting && situation?.onFirst === true,
    onSecond: batting && situation?.onSecond === true,
    onThird: batting && situation?.onThird === true,
  };
}

/** Map one ESPN event to a Game. Returns null if the event is missing an id or either team. */
export function adaptEvent(event: EspnEvent, league: LeagueId): Game | null {
  const comp = event.competitions?.[0];
  if (!event.id || !comp) return null;

  const competitors = comp.competitors ?? [];
  const homeRaw =
    competitors.find((c) => c.homeAway === "home") ?? competitors[0];
  const awayRaw =
    competitors.find((c) => c.homeAway === "away") ??
    competitors.find((c) => c !== homeRaw);
  if (!homeRaw || !awayRaw || homeRaw === awayRaw) return null;
  const home = adaptTeam(homeRaw);
  const away = adaptTeam(awayRaw);
  if (!home || !away) return null;

  const status = comp.status ?? event.status;
  const notes =
    comp.notes
      ?.map((n) => n.headline?.trim())
      .find((h): h is string => Boolean(h)) ?? undefined;

  let gameStatus = mapStatus(status);
  let baseball: BaseballSituation | undefined;
  if (LEAGUES[league].sport === "baseball" && gameStatus === "live") {
    baseball = baseballSituation(status, comp.situation);
    // ESPN keeps the in-progress status between half-innings.
    if (baseball?.half === "middle" || baseball?.half === "end")
      gameStatus = "break";
  }

  return {
    id: event.id,
    league,
    status: gameStatus,
    period: Math.max(0, Math.trunc(toNumber(status?.period))),
    clockSeconds: Math.max(0, toNumber(status?.clock)),
    displayClock: status?.displayClock ?? "",
    statusDetail: status?.type?.shortDetail ?? status?.type?.detail ?? "",
    home,
    away,
    seasonType: seasonType(event.season?.type),
    isChampionship: isChampionshipNote(notes),
    notes,
    broadcasts: broadcastNames(comp.broadcasts),
    startTime: toIso(comp.date ?? comp.startDate ?? event.date),
    espnUrl: gameUrl(event.links),
    ...(baseball && { baseball }),
  };
}

/** Map a whole scoreboard response. Malformed events are skipped, never thrown. */
export function adaptScoreboard(json: unknown, league: LeagueId): Game[] {
  const events = (json as EspnScoreboard | null)?.events;
  if (!Array.isArray(events)) return [];
  const games: Game[] = [];
  for (const event of events) {
    if (!event || typeof event !== "object") continue;
    const game = adaptEvent(event, league);
    if (game) games.push(game);
  }
  return games;
}
