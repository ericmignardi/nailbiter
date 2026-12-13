import { LEAGUE_IDS, LEAGUES } from "@/lib/leagues";
import type { LeagueId } from "@/lib/types";
import type { LeagueSelection } from "@/hooks/useSportFilter";

function Chip({
  label,
  count,
  pressed,
  unavailable,
  onClick,
}: {
  label: string;
  count?: number;
  pressed: boolean;
  unavailable?: boolean;
  onClick: () => void;
}) {
  const muted = !pressed && (unavailable || count === 0);
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 flex-none items-center gap-2.5 rounded-full border px-4 font-display text-[17px] font-bold tracking-[0.08em] transition-colors ${
        pressed
          ? "border-ink-1 bg-ink-1 text-bg"
          : `border-line-control bg-surface-2 hover:bg-surface-3 ${muted ? "text-ink-3" : "text-ink-1"}`
      }`}
    >
      {label}
      {(count !== undefined || unavailable) && (
        <span
          className={`grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[14px] tabular-nums ${
            pressed ? "bg-bg text-ink-1" : "bg-surface-3 text-ink-2"
          }`}
        >
          {unavailable ? (
            <>
              <span aria-hidden="true">–</span>
              <span className="sr-only">unavailable</span>
            </>
          ) : (
            <>
              {count}
              <span className="sr-only"> live</span>
            </>
          )}
        </span>
      )}
    </button>
  );
}

/**
 * All / NFL / NBA / NHL / CFB / CBB. Several leagues can be on at once;
 * "All" clears them. Counts are omitted while the first load is in flight.
 */
export function SportFilter({
  selected,
  counts,
  unavailable = [],
  onToggle,
  onShowAll,
}: {
  selected: LeagueSelection;
  counts?: Record<LeagueId, number>;
  unavailable?: readonly LeagueId[];
  onToggle: (id: LeagueId) => void;
  onShowAll: () => void;
}) {
  const total = counts
    ? LEAGUE_IDS.reduce((sum, id) => sum + counts[id], 0)
    : undefined;
  return (
    <div
      role="group"
      aria-label="Filter by league"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0"
    >
      <Chip
        label="ALL"
        count={total}
        pressed={selected.length === 0}
        onClick={onShowAll}
      />
      {LEAGUE_IDS.map((id) => (
        <Chip
          key={id}
          label={LEAGUES[id].label}
          count={counts?.[id]}
          unavailable={unavailable.includes(id)}
          pressed={selected.includes(id)}
          onClick={() => onToggle(id)}
        />
      ))}
    </div>
  );
}
