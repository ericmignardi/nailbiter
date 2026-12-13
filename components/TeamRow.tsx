"use client";

import { useState } from "react";
import { LeaderMark } from "./icons";
import type { Team } from "@/lib/types";

/** ESPN logo, falling back to the abbreviation if it is missing or fails. */
function TeamLogo({ team, size }: { team: Team; size: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <span
      className="grid flex-none place-items-center overflow-hidden rounded-full bg-surface-3 font-display font-bold text-ink-2"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.3) }}
      aria-hidden="true"
    >
      {team.logoUrl && !failed ? (
        // Plain <img> with a fixed size: the adapter already points logos at
        // ESPN's resizer (128 px, ~5 KB), so next/image would add nothing.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={team.logoUrl}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          // Decorative: never compete with the hero score for bandwidth.
          fetchPriority="low"
          decoding="async"
          className="size-[78%] object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        team.abbr.slice(0, 4)
      )}
    </span>
  );
}

export function TeamRow({
  team,
  leading,
  trailing,
  variant = "card",
}: {
  team: Team;
  /** This team is ahead: bright score plus the leader mark. */
  leading: boolean;
  /** This team is behind: dimmed score. A tie is neither. */
  trailing: boolean;
  variant?: "card" | "hero";
}) {
  const hero = variant === "hero";
  return (
    <div className="flex items-center gap-3">
      <TeamLogo team={team} size={hero ? 44 : 30} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2">
          <span
            className={`font-display leading-none font-extrabold tracking-[0.02em] ${
              hero ? "text-[34px]" : "text-[24px]"
            } ${trailing ? "text-ink-2" : "text-ink-1"}`}
          >
            {team.abbr}
          </span>
          <span
            className={`truncate font-medium text-ink-2 ${hero ? "text-[16px]" : "text-[14px]"}`}
          >
            {team.shortName}
          </span>
        </span>
        {team.record && (
          <span className="text-[12px] font-medium tracking-[0.08em] text-ink-3 tabular-nums">
            {team.record}
          </span>
        )}
      </div>
      <span
        className={`flex items-center gap-2 ${trailing ? "text-ink-2" : "text-ink-1"}`}
      >
        <span
          className={`font-display leading-[0.9] font-extrabold tabular-nums ${
            hero ? "text-[60px]" : "text-[34px]"
          }`}
        >
          {team.score}
        </span>
        <span className={leading ? "" : "invisible"}>
          <LeaderMark />
        </span>
      </span>
    </div>
  );
}
