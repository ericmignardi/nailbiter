"use client";

import { useCallback, useState } from "react";
import { LEAGUE_IDS } from "@/lib/leagues";
import type { LeagueId } from "@/lib/types";

export const FILTER_STORAGE_KEY = "nailbiter:leagues";

/** Selected leagues. An empty list means "All". */
export type LeagueSelection = readonly LeagueId[];

function readSaved(): LeagueSelection {
  // Never touch localStorage outside the browser (server render, tests).
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(FILTER_STORAGE_KEY) ?? "[]",
    );
    if (!Array.isArray(parsed)) return [];
    return LEAGUE_IDS.filter((id) => parsed.includes(id));
  } catch {
    return [];
  }
}

function save(selection: LeagueSelection) {
  try {
    window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Private mode or storage full: the filter still works for this visit.
  }
}

/**
 * Multi-select league filter, saved to localStorage. Picking every league is
 * the same as "All", so it collapses back to the empty selection.
 */
export function useSportFilter() {
  const [selected, setSelected] = useState<LeagueSelection>(readSaved);

  const update = useCallback((next: LeagueSelection) => {
    const normalized = next.length === LEAGUE_IDS.length ? [] : next;
    setSelected(normalized);
    save(normalized);
  }, []);

  const toggle = useCallback(
    (id: LeagueId) =>
      update(
        selected.includes(id)
          ? selected.filter((l) => l !== id)
          : LEAGUE_IDS.filter((l) => l === id || selected.includes(l)),
      ),
    [selected, update],
  );

  const showAll = useCallback(() => update([]), [update]);

  return { selected, isAll: selected.length === 0, toggle, showAll };
}
