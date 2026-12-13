"use client";

import useSWR from "swr";
import { REFRESH_MS } from "@/lib/config";
import type { GamesResponse } from "@/lib/types";

export class GamesError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

async function fetchGames(url: string): Promise<GamesResponse> {
  const res = await fetch(url);
  // A 503 means every league failed. Treat it as an error so SWR keeps the
  // last good data on screen instead of replacing it with an empty list.
  if (!res.ok)
    throw new GamesError(`Scores request failed (${res.status})`, res.status);
  return res.json();
}

export interface UseGames {
  data?: GamesResponse;
  error?: Error;
  /** The first load is still in flight. */
  isLoading: boolean;
  /** Any request, first or refresh, is in flight. */
  isValidating: boolean;
  /** When the server built the data on screen (ms since epoch). */
  lastUpdated?: number;
  retry: () => void;
}

/**
 * Polls /api/games every 30 s (NEXT_PUBLIC_REFRESH_MS). SWR pauses polling
 * while the tab is hidden, refreshes on focus, and keeps the previous data
 * when a refresh fails.
 *
 * `initialData` is the ranking the server rendered into the HTML. With it,
 * the first render matches the server and there's no request on mount: the
 * next one happens on the normal 30 s schedule (or on focus).
 */
export function useGames(demo: boolean, initialData?: GamesResponse): UseGames {
  const key = demo ? "/api/games?demo=1" : "/api/games";
  const { data, error, isLoading, isValidating, mutate } = useSWR<
    GamesResponse,
    Error
  >(key, fetchGames, {
    fallbackData: initialData,
    revalidateOnMount: initialData === undefined,
    refreshInterval: REFRESH_MS,
    refreshWhenHidden: false,
    revalidateOnFocus: true,
  });

  const generated = data ? Date.parse(data.generatedAt) : NaN;
  return {
    data,
    error,
    isLoading,
    isValidating,
    lastUpdated: Number.isFinite(generated) ? generated : undefined,
    retry: () => void mutate(),
  };
}
