import { LeagueBadge, StatusTag } from "./Badges";
import { HeatMeter } from "./HeatMeter";
import { ArrowUpRightIcon, TvIcon } from "./icons";
import { TeamRow } from "./TeamRow";
import { gameStatusDisplay, leagueLabel } from "@/lib/format";
import type { ScoredGame } from "@/lib/types";

/** -1 away leads, 0 tied, 1 home leads. */
export const leader = (g: ScoredGame) => Math.sign(g.home.score - g.away.score);

export function Teams({
  game,
  variant = "card",
}: {
  game: ScoredGame;
  variant?: "card" | "hero";
}) {
  const lead = leader(game);
  return (
    <div className={`flex flex-col ${variant === "hero" ? "gap-4" : "gap-2"}`}>
      <TeamRow
        team={game.away}
        leading={lead < 0}
        trailing={lead > 0}
        variant={variant}
      />
      <TeamRow
        team={game.home}
        leading={lead > 0}
        trailing={lead < 0}
        variant={variant}
      />
    </div>
  );
}

export function Networks({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-ink-2">
      <TvIcon size={14} />
      <span className="truncate">
        <span className="sr-only">Watch on </span>
        {names.join(" · ")}
      </span>
    </span>
  );
}

/** Everything a screen reader needs, since the whole card is one link. */
export function describeGame(game: ScoredGame, rank: number): string {
  const status = gameStatusDisplay(game).spoken;
  const parts = [
    `#${rank}, ${leagueLabel(game.league)}`,
    `${game.away.shortName} ${game.away.score} at ${game.home.shortName} ${game.home.score}`,
    status,
    `watchability ${game.score}`,
  ];
  let text = `${parts.join(", ")}. ${game.reasons.join(", ")}.`;
  if (game.broadcasts.length) text += ` On ${game.broadcasts.join(", ")}.`;
  return text;
}

export function GameCard({
  game,
  rank,
  movedBy,
}: {
  game: ScoredGame;
  rank: number;
  /** Places gained since the last refresh, when it rose 2 or more. */
  movedBy?: number;
}) {
  const body = (
    <>
      <div className="flex items-center gap-2">
        <span className="font-display text-[22px] leading-none font-extrabold text-ink-2 tabular-nums">
          #{rank}
        </span>
        <LeagueBadge league={game.league} />
        {movedBy ? (
          <span className="rounded-sm bg-warn-bg px-1.5 font-display text-[13px] leading-5 font-bold tracking-[0.06em] text-heat-2">
            ▲{movedBy}
          </span>
        ) : null}
        <span className="ml-auto">
          <StatusTag game={game} />
        </span>
      </div>

      <Teams game={game} />

      <div className="flex items-center gap-3 border-t border-line pt-3">
        <HeatMeter score={game.score} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-[14px] leading-[1.35] font-medium text-ink-1">
            {game.reasons.join(" · ")}
          </p>
          <Networks names={game.broadcasts} />
        </div>
        {game.espnUrl && (
          // "Stretched link": the ::after overlay makes the whole card
          // clickable, while the link itself has no visible text, so its
          // accessible name can't disagree with what's on screen (WCAG 2.5.3).
          <a
            href={game.espnUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open on ESPN: ${game.away.shortName} at ${game.home.shortName}`}
            className="self-end text-ink-3 after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none"
          >
            <ArrowUpRightIcon size={14} />
          </a>
        )}
      </div>
    </>
  );

  // content-visibility: the browser skips style, layout and paint for
  // off-screen cards until they scroll near the viewport, so a 50-card list
  // stays cheap to render. It's on the card itself because containment would
  // clip a descendant's focus outline and "moved" glow, but not its own.
  return (
    <article
      aria-label={describeGame(game, rank)}
      className={`relative [contain-intrinsic-size:auto_220px] [content-visibility:auto] flex h-full flex-col gap-3 rounded-lg border bg-surface-1 p-4 transition-[border-color,box-shadow] duration-400 ease-out has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-white ${
        movedBy ? "border-heat-2 shadow-moved" : "border-line"
      } ${game.espnUrl ? "hover:border-line-control" : ""}`}
    >
      {body}
    </article>
  );
}
