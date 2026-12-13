"use client";

import { useSyncExternalStore } from "react";
import { ReplayIcon, Spinner, WarningIcon } from "./icons";
import { formatAgo } from "@/lib/format";

export type StatusBarState =
  | { kind: "loading" }
  | { kind: "live"; lastUpdated?: number; refreshing: boolean; empty: boolean }
  | { kind: "demo" }
  | { kind: "refresh-failed" }
  | { kind: "failed" };

function subscribeToClock(onTick: () => void) {
  const id = setInterval(onTick, 1000);
  return () => clearInterval(id);
}
/** Whole seconds, so repeated reads within a tick return the same value. */
const readClock = () => Math.floor(Date.now() / 1000) * 1000;
/** The server's clock isn't the viewer's: render no time until hydrated. */
const readServerClock = () => null;

/** The current time, ticking every second; null during server render and hydration. */
function useNow(): number | null {
  return useSyncExternalStore(subscribeToClock, readClock, readServerClock);
}

function Ago({ since, verb }: { since?: number; verb: string }) {
  const now = useNow();
  if (since === undefined || now === null) return null;
  return (
    <>
      {" · "}
      {verb} {formatAgo(now - since)}
    </>
  );
}

const LABEL = "font-display font-bold tracking-[0.08em]";

/** "● LIVE · Updated 12s ago", "Updating…", "Couldn't refresh, retrying…". */
export function StatusBar({ state }: { state: StatusBarState }) {
  // role=status, but the ticking time is aria-hidden so it isn't re-announced.
  switch (state.kind) {
    case "loading":
      return (
        <p
          role="status"
          className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-2"
        >
          <Spinner />
          Updating…
        </p>
      );
    case "live":
      return (
        <p className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-2 tabular-nums">
          {state.refreshing ? (
            <span className="text-ink-2">
              <Spinner size={12} />
            </span>
          ) : (
            <span
              className="nb-pulse size-2 flex-none rounded-full bg-live"
              aria-hidden="true"
            />
          )}
          <span>
            <span className={`${LABEL} text-[14px] text-live`}>LIVE</span>
            <span aria-hidden="true">
              <Ago
                since={state.lastUpdated}
                verb={state.empty ? "Checked" : "Updated"}
              />
            </span>
          </span>
        </p>
      );
    case "demo":
      return (
        <p className="inline-flex items-center gap-2 text-[13px] font-medium text-ink-2">
          <span className="text-demo">
            <ReplayIcon size={14} />
          </span>
          <span>
            <span className={`${LABEL} text-[14px] text-demo`}>REPLAY</span> ·
            Saved game night
          </span>
        </p>
      );
    case "refresh-failed":
    case "failed":
      return (
        <p
          role="status"
          className="inline-flex items-center gap-2 rounded-full bg-warn-bg px-3 py-1 text-[13px] font-semibold text-warn"
        >
          <WarningIcon size={14} />
          {state.kind === "failed"
            ? "Couldn’t load scores"
            : "Couldn’t refresh, retrying…"}
        </p>
      );
  }
}
