"use client";

import { useCallback, useEffect, useState } from "react";
import { LEAGUE_IDS } from "@/lib/leagues";
import {
  FILTER_COOKIE,
  FILTER_STORAGE_KEY,
  normalizeLeagues,
  sameSelection,
  serializeLeaguesCookie,
  type LeagueSelection,
} from "@/lib/league-filter";
import type { LeagueId } from "@/lib/types";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** The saved selection, or null when nothing has been saved in this browser. */
function readSaved(): LeagueSelection | null {
  try {
    const raw = window.localStorage.getItem(FILTER_STORAGE_KEY);
    return raw === null ? null : normalizeLeagues(JSON.parse(raw));
  } catch {
    return null;
  }
}

function save(selection: LeagueSelection) {
  try {
    window.localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(selection));
  } catch {
    // Private mode or storage full: the filter still works for this visit.
  }
  // The cookie lets the server render the same filtered list next time.
  document.cookie = `${FILTER_COOKIE}=${serializeLeaguesCookie(selection)}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
}

/**
 * Multi-select league filter, saved to localStorage (mirrored to a cookie).
 * `initial` is what the server read from the cookie, so the first render
 * matches the server HTML. Picking every league is the same as "All".
 */
export function useSportFilter(initial: LeagueSelection = []) {
  const [selected, setSelected] = useState<LeagueSelection>(initial);

  // localStorage is the browser's source of truth. If it disagrees with the
  // cookie (a selection saved before the cookie existed, or a cleared
  // cookie), adopt it once and repair the cookie.
  useEffect(() => {
    const saved = readSaved();
    if (saved === null) {
      if (initial.length) save(initial);
      return;
    }
    if (!sameSelection(saved, initial)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync with browser storage after hydration
      setSelected(saved);
      save(saved);
    }
    // Only on mount: later changes go through update().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = useCallback((next: LeagueSelection) => {
    const normalized = normalizeLeagues(next);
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
