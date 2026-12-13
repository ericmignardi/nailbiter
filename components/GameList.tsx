"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { GameCard } from "./GameCard";
import { HeroCard } from "./HeroCard";
import type { ScoredGame } from "@/lib/types";

/** Card reorder: FLIP over 450 ms, all cards together (design: Motion). */
const REORDER = { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] } as const;

export function GameList({
  games,
  moves,
}: {
  /** Visible games, best first. */
  games: ScoredGame[];
  /** Places gained since the last refresh, by game id. */
  moves: Record<string, number>;
}) {
  const reduceMotion = useReducedMotion();
  const [hero, ...rest] = games;
  // The first hero arrives in the server HTML and must be visible at once
  // (it's the page's largest paint). Only a later change of #1 fades in.
  const [firstHeroId] = useState(hero?.id);
  if (!hero) return null;
  const animateIn = !reduceMotion && hero.id !== firstHeroId;

  return (
    <>
      <motion.div
        key={hero.id}
        initial={animateIn ? { opacity: 0, y: 8 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={REORDER}
      >
        <HeroCard game={hero} />
      </motion.div>

      {rest.length > 0 && (
        <section aria-labelledby="up-next" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4 pt-2">
            <h2
              id="up-next"
              className="font-display text-[16px] font-bold tracking-[0.14em] text-ink-2"
            >
              UP NEXT
            </h2>
            <p className="text-[13px] text-ink-3">
              {rest.length} more live
              <span className="hidden md:inline">
                {" "}
                · ranked by watchability
              </span>
            </p>
          </div>
          <ol className="grid gap-3 lg:grid-cols-2 lg:gap-4">
            {rest.map((game, i) => (
              <motion.li
                key={game.id}
                // "position" only: animating size would stretch the text.
                layout={reduceMotion ? false : "position"}
                transition={{ layout: REORDER }}
                className={moves[game.id] ? "relative z-10" : "relative"}
              >
                <GameCard game={game} rank={i + 2} movedBy={moves[game.id]} />
              </motion.li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
