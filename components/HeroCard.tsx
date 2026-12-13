import { LeagueBadge, StatusTag } from "./Badges";
import { Networks, Teams } from "./GameCard";
import { HEAT_BG, HeatMeter } from "./HeatMeter";
import { ArrowUpRightIcon } from "./icons";
import { heatLevel } from "@/lib/format";
import type { ScoredGame } from "@/lib/types";

/** The #1 game: "Watch this now". */
export function HeroCard({ game }: { game: ScoredGame }) {
  const heat = HEAT_BG[heatLevel(game.score).level];
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden rounded-xl border border-line bg-surface-1 shadow-raised"
    >
      <span
        className={`absolute inset-x-0 top-0 h-1 ${heat}`}
        aria-hidden="true"
      />
      <div className="grid grid-cols-1 gap-5 p-4 pt-6 md:grid-cols-[minmax(0,1fr)_1px_minmax(0,1fr)] md:gap-12 md:p-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span
              className={`h-4 w-1.5 rounded-[2px] ${heat}`}
              aria-hidden="true"
            />
            <h2
              id="hero-heading"
              className="font-display text-[18px] leading-none font-bold tracking-[0.12em] text-ink-1"
            >
              <span className="sr-only">#1, </span>WATCH THIS NOW
            </h2>
            <span className="ml-auto">
              <LeagueBadge league={game.league} size="md" />
            </span>
          </div>
          <StatusTag game={game} size="md" />
          <Teams game={game} variant="hero" />
        </div>

        <span className="hidden bg-line md:block" aria-hidden="true" />

        <div className="flex flex-col gap-4 border-t border-line pt-5 md:border-0 md:pt-0">
          <HeatMeter score={game.score} variant="hero" />
          {game.reasons.length > 0 && (
            <ul className="flex flex-wrap gap-2" aria-label="Why it ranks here">
              {game.reasons.map((r) => (
                <li
                  key={r}
                  className="inline-flex min-h-8 items-center rounded-full bg-surface-3 px-3 text-[14px] font-medium text-ink-1"
                >
                  {r}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto flex flex-col gap-4 md:flex-row md:items-center">
            <Networks names={game.broadcasts} />
            {game.espnUrl && (
              <a
                href={game.espnUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] border border-line-control bg-surface-2 px-5 text-[15px] font-semibold text-ink-1 hover:bg-surface-3 md:ml-auto md:w-auto"
              >
                Open on ESPN
                <span className="sr-only"> (opens in a new tab)</span>
                <ArrowUpRightIcon size={16} />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
