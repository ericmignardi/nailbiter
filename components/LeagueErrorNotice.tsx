import { WarningIcon } from "./icons";
import { joinWords, leagueLabel } from "@/lib/format";
import type { LeagueError } from "@/lib/types";

/** US-9 partial failure: some leagues failed, the rest are still shown. */
export function LeagueErrorNotice({ errors }: { errors: LeagueError[] }) {
  if (errors.length === 0) return null;
  const names = joinWords(errors.map((e) => leagueLabel(e.league)));
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg border border-warn/30 bg-warn-bg px-4 py-3 text-[14px] leading-[1.4] text-ink-2"
    >
      <span className="mt-0.5 text-warn">
        <WarningIcon size={16} />
      </span>
      <p>
        <strong className="font-semibold text-ink-1">
          {names} scores unavailable right now.
        </strong>{" "}
        Showing the other leagues.
      </p>
    </div>
  );
}
