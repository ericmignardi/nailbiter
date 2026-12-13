"use client";

import { useSearchParams } from "next/navigation";
import { use, useEffect, useState, type ReactNode } from "react";
import { browser } from "react-dom";
import { DemoBanner } from "./DemoBanner";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { FilteredEmptyState } from "./FilteredEmptyState";
import { GameList } from "./GameList";
import { Header } from "./Header";
import { HowItWorksDialog } from "./HowItWorksDialog";
import { LeagueErrorNotice } from "./LeagueErrorNotice";
import { SkeletonCard, SkeletonHero } from "./SkeletonCard";
import { SportFilter } from "./SportFilter";
import { StatusBar, type StatusBarState } from "./StatusBar";
import { useGames } from "@/hooks/useGames";
import { useSportFilter } from "@/hooks/useSportFilter";
import { rankMoves } from "@/lib/rank-changes";
import type { ScoredGame } from "@/lib/types";

const NO_GAMES: ScoredGame[] = [];
/** Moved highlight: 1.6 s hold + 400 ms fade (design: Motion). */
const MOVED_HOLD_MS = 1600;

function Layout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-4 px-4 pt-3 pb-8 md:gap-6 md:px-8 md:pt-8">
      {children}
    </main>
  );
}

function SkeletonBody() {
  return (
    <>
      <SkeletonHero />
      <span className="nb-sk block h-4 w-24 rounded-sm" aria-hidden="true" />
      <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </>
  );
}

const noop = () => {};

/** Prerendered HTML and first paint, before the app runs in the browser. */
export function AppLoading() {
  return (
    <Layout>
      <Header status={<StatusBar state={{ kind: "loading" }} />} />
      <SportFilter selected={[]} onToggle={noop} onShowAll={noop} />
      <SkeletonBody />
    </Layout>
  );
}

/**
 * Games that climbed 2+ places on the last refresh. Compared across the full
 * ranking, so changing the filter never looks like a move.
 */
function useRankMoves(games: ScoredGame[]) {
  const [previous, setPrevious] = useState(games);
  const [moves, setMoves] = useState<Record<string, number>>({});
  if (games !== previous) {
    setPrevious(games);
    setMoves(previous.length ? rankMoves(previous, games) : {});
  }
  useEffect(() => {
    if (Object.keys(moves).length === 0) return;
    const id = setTimeout(() => setMoves({}), MOVED_HOLD_MS);
    return () => clearTimeout(id);
  }, [moves]);
  return moves;
}

/** Text for the polite live region: only when the #1 game changes. */
function useTopGameAnnouncement(top: ScoredGame | undefined) {
  const [previousId, setPreviousId] = useState(top?.id);
  const [message, setMessage] = useState("");
  if (top?.id !== previousId) {
    setPreviousId(top?.id);
    if (previousId !== undefined && top) {
      setMessage(
        `New top game: ${top.away.shortName} at ${top.home.shortName}, watchability ${top.score}.`,
      );
    }
  }
  return message;
}

export function NailbiterApp() {
  // Browser-only: the saved filter lives in localStorage and the scores are
  // fetched by the client, so the server sends the loading skeleton instead.
  use(
    browser(
      "Reads the saved league filter and polls live scores in the browser.",
    ),
  );

  const demo = useSearchParams().get("demo") === "1";
  const filter = useSportFilter();
  const { data, error, isLoading, isValidating, lastUpdated, retry } =
    useGames(demo);
  const [howOpen, setHowOpen] = useState(false);

  const all = data?.games ?? NO_GAMES;
  const visible = filter.isAll
    ? all
    : all.filter((g) => filter.selected.includes(g.league));
  const moves = useRankMoves(all);
  const announcement = useTopGameAnnouncement(visible[0]);

  let status: StatusBarState;
  if (!data) status = error ? { kind: "failed" } : { kind: "loading" };
  else if (error) status = { kind: "refresh-failed" };
  else if (demo) status = { kind: "demo" };
  else
    status = {
      kind: "live",
      lastUpdated,
      refreshing: isValidating,
      empty: all.length === 0,
    };

  let body: ReactNode;
  if (!data && (isLoading || !error)) body = <SkeletonBody />;
  else if (!data)
    body = <ErrorState onRetry={retry} retrying={isValidating} demo={demo} />;
  else if (all.length === 0) body = <EmptyState nextGame={data.nextGame} />;
  else if (visible.length === 0)
    body = (
      <FilteredEmptyState
        selected={filter.selected}
        counts={data.counts}
        onShowAll={filter.showAll}
      />
    );
  else body = <GameList games={visible} moves={moves} />;

  return (
    <Layout>
      <Header
        status={<StatusBar state={status} />}
        onHowItWorks={() => setHowOpen(true)}
      />
      {demo && <DemoBanner />}
      {data && <LeagueErrorNotice errors={data.errors} />}
      <SportFilter
        selected={filter.selected}
        counts={data?.counts}
        unavailable={data?.errors.map((e) => e.league)}
        onToggle={filter.toggle}
        onShowAll={filter.showAll}
      />
      {body}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
      <HowItWorksDialog open={howOpen} onClose={() => setHowOpen(false)} />
    </Layout>
  );
}
