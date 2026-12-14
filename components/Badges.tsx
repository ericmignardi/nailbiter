import { gameStatusDisplay, type GameStatusDisplay } from "@/lib/format";
import { LEAGUES } from "@/lib/leagues";
import type { Game, LeagueId } from "@/lib/types";

// Full class names (not built from strings) so Tailwind can find them.
const LEAGUE_CLASSES: Record<
  LeagueId,
  { text: string; bg: string; dot: string }
> = {
  nfl: {
    text: "text-league-nfl",
    bg: "bg-league-nfl-bg",
    dot: "bg-league-nfl",
  },
  nba: {
    text: "text-league-nba",
    bg: "bg-league-nba-bg",
    dot: "bg-league-nba",
  },
  nhl: {
    text: "text-league-nhl",
    bg: "bg-league-nhl-bg",
    dot: "bg-league-nhl",
  },
  mlb: {
    text: "text-league-mlb",
    bg: "bg-league-mlb-bg",
    dot: "bg-league-mlb",
  },
  ncaaf: {
    text: "text-league-cfb",
    bg: "bg-league-cfb-bg",
    dot: "bg-league-cfb",
  },
  ncaam: {
    text: "text-league-cbb",
    bg: "bg-league-cbb-bg",
    dot: "bg-league-cbb",
  },
};

export function LeagueBadge({
  league,
  size = "sm",
}: {
  league: LeagueId;
  size?: "sm" | "md";
}) {
  const c = LEAGUE_CLASSES[league];
  return (
    <span
      className={`inline-flex flex-none items-center gap-1.5 rounded-sm font-display font-bold tracking-[0.08em] ${c.bg} ${c.text} ${
        size === "md" ? "h-7 px-2.5 text-[15px]" : "h-5 px-1.5 text-[13px]"
      }`}
    >
      <span className={`size-1.5 rounded-full ${c.dot}`} aria-hidden="true" />
      {LEAGUES[league].label}
    </span>
  );
}

const TAG_CLASSES: Record<GameStatusDisplay["kind"], string> = {
  live: "bg-live-bg text-live",
  overtime: "bg-ink-1 text-bg",
  break: "bg-surface-3 text-ink-2",
};

/** "● LIVE  Q4 · 2:14", "OT  OT · 3:41", "HALFTIME". */
export function StatusTag({
  game,
  size = "sm",
}: {
  game: Pick<
    Game,
    "league" | "status" | "period" | "displayClock" | "baseball"
  >;
  size?: "sm" | "md";
}) {
  const s = gameStatusDisplay(game);
  const md = size === "md";
  return (
    <span className="inline-flex items-center gap-2 font-display font-bold tabular-nums">
      <span
        className={`inline-flex items-center gap-1.5 rounded-sm tracking-[0.08em] ${TAG_CLASSES[s.kind]} ${
          md ? "h-6 px-2 text-[14px]" : "h-5 px-1.5 text-[13px]"
        }`}
      >
        {s.kind === "live" && (
          <span className="size-1.5 rounded-full bg-live" aria-hidden="true" />
        )}
        {s.tag}
      </span>
      {s.clock && (
        <span
          className={`tracking-[0.04em] text-ink-1 ${md ? "text-[22px]" : "text-[15px]"}`}
        >
          {s.clock}
        </span>
      )}
    </span>
  );
}
