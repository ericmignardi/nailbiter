"use client";

import Link from "next/link";
import { LeagueBadge } from "./Badges";
import { PlayIcon, TvOffIcon } from "./icons";
import { BUTTON_PRIMARY, StatePanel } from "./StatePanel";
import { useHydrated } from "@/hooks/useHydrated";
import { dayLabel, timeParts } from "@/lib/format";
import type { NextGame } from "@/lib/types";

function NextGameCard({ game }: { game: NextGame }) {
  // The time is shown in the viewer's time zone, which the server doesn't
  // know: until hydration, hold the space with an invisible placeholder.
  const hydrated = useHydrated();
  const start = new Date(game.startTime);
  if (Number.isNaN(start.getTime())) return null;
  const { time, period } = hydrated
    ? timeParts(start)
    : { time: "0:00", period: "PM" };
  const day = hydrated ? dayLabel(start, new Date()) : "Today";
  const hide = hydrated ? "" : " invisible";
  return (
    <div className="flex w-full items-center gap-4 rounded-lg border border-line bg-surface-2 p-4 text-left">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-center gap-2">
          <span className="font-display text-[13px] font-bold tracking-[0.12em] text-ink-3">
            NEXT UP
          </span>
          <LeagueBadge league={game.league} />
        </span>
        <span className="text-[17px] font-semibold text-ink-1">
          {game.label}
        </span>
        <span className={`text-[13px] text-ink-3${hide}`}>{day}</span>
      </div>
      <div className={`flex flex-none flex-col items-end${hide}`}>
        <span className="font-display text-[34px] leading-[0.9] font-extrabold text-ink-1 tabular-nums">
          {time}
        </span>
        <span className="font-display text-[13px] font-bold tracking-[0.1em] text-ink-2">
          {period ? `${period} · ` : ""}YOUR TIME
        </span>
      </div>
    </div>
  );
}

/** US-6: nothing is live. Show the next start time and offer the demo. */
export function EmptyState({ nextGame }: { nextGame?: NextGame }) {
  return (
    <div className="flex flex-col items-center gap-4">
      <StatePanel
        icon={<TvOffIcon size={26} />}
        title="Nothing live right now"
        actions={
          <Link href="/?demo=1" className={BUTTON_PRIMARY}>
            <PlayIcon size={16} />
            Try demo mode
          </Link>
        }
      >
        <p>No NFL, NBA, NHL or college games are on at the moment.</p>
        {nextGame ? (
          <div className="mt-5">
            <NextGameCard game={nextGame} />
          </div>
        ) : (
          <p className="mt-2">Nothing else is scheduled yet today.</p>
        )}
      </StatePanel>
      <p className="text-center text-[14px] text-ink-2">
        Replay a busy game night to see Nailbiter in action.
      </p>
    </div>
  );
}
