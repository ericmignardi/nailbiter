// Which games climbed the ranking between two refreshes. Pure.

/** A game must rise at least this many places to get the "moved" highlight. */
export const MOVED_MIN_PLACES = 2;

/**
 * Map of game id -> places gained, for games present in both lists that rose
 * by MOVED_MIN_PLACES or more. New and dropped games are ignored.
 */
export function rankMoves(
  previous: readonly { id: string }[],
  next: readonly { id: string }[],
): Record<string, number> {
  const before = new Map(previous.map((g, i) => [g.id, i]));
  const moves: Record<string, number> = {};
  next.forEach((g, i) => {
    const was = before.get(g.id);
    if (was !== undefined && was - i >= MOVED_MIN_PLACES) moves[g.id] = was - i;
  });
  return moves;
}
