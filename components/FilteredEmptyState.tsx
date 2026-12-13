import { FilterIcon } from "./icons";
import { BUTTON_PRIMARY, StatePanel } from "./StatePanel";
import { joinWords, leagueLabel } from "@/lib/format";
import { LEAGUE_IDS } from "@/lib/leagues";
import type { LeagueId } from "@/lib/types";

/** US-3: the filter hides every live game. Say what's on elsewhere. */
export function FilteredEmptyState({
  selected,
  counts,
  onShowAll,
}: {
  selected: readonly LeagueId[];
  counts: Record<LeagueId, number>;
  onShowAll: () => void;
}) {
  const others = LEAGUE_IDS.filter((id) => counts[id] > 0);
  const total = others.reduce((sum, id) => sum + counts[id], 0);
  const breakdown = others.map((id) => `${counts[id]} ${leagueLabel(id)}`);
  const games = total === 1 ? "game is" : "games are";

  return (
    <StatePanel
      icon={<FilterIcon size={24} />}
      title={`No live ${joinWords(selected.map(leagueLabel))} games`}
      actions={
        <button type="button" onClick={onShowAll} className={BUTTON_PRIMARY}>
          Show all {total} {total === 1 ? "game" : "games"}
        </button>
      }
    >
      <p>
        {total} {games} live in other leagues: {breakdown.join(", ")}.
      </p>
    </StatePanel>
  );
}
