"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";
import { LEAGUES } from "@/lib/leagues";
import {
  closeness,
  IMPORTANCE,
  lateness,
  OVERTIME_BONUS,
  scoreGame,
} from "@/lib/scoring/score";
import type { Game, LeagueConfig } from "@/lib/types";

// Every number in this dialog is computed by the real scoring functions, so
// the explanation can't drift from the formula.

const fmt = (n: number, digits = 2) => Number(n.toFixed(digits)).toString();
const fmt1 = (n: number) => n.toFixed(1);

/** Closeness bars, shown for a lead allowance of 3.5 possessions. */
const ILLUSTRATION: LeagueConfig = {
  ...LEAGUES.nfl,
  tolEarly: 3.5,
  tolLate: 3.5,
};
const CLOSENESS_BARS = [1, 2, 3, 4].map((poss) => ({
  poss,
  value: closeness(poss, 0.5, ILLUSTRATION),
}));
const BAR_COLORS = ["bg-heat-5", "bg-heat-3", "bg-heat-2", "bg-heat-1"];

/** The worked example: a tied NFL playoff game, 1:00 left in the 4th. */
const EXAMPLE: Game = {
  id: "example",
  league: "nfl",
  status: "live",
  period: 4,
  clockSeconds: 60,
  displayClock: "1:00",
  statusDetail: "1:00 - 4th",
  home: { id: "h", abbr: "HOM", shortName: "Home", score: 20 },
  away: { id: "a", abbr: "AWY", shortName: "Away", score: 20 },
  seasonType: "post",
  isChampionship: false,
  broadcasts: [],
  startTime: "2026-01-01T00:00:00Z",
};
const EXAMPLE_SCORE = scoreGame(EXAMPLE, LEAGUES.nfl);

function LatenessCurve() {
  const w = 320;
  const h = 64;
  const points = Array.from({ length: 41 }, (_, i) => {
    const x = i / 40;
    const y = (lateness(x) - 0.3) / 0.7; // 0..1
    return `${(x * w).toFixed(1)},${(h - 4 - y * (h - 8)).toFixed(1)}`;
  });
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-16 w-full"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <line
        x1="0"
        y1={h - 1}
        x2={w}
        y2={h - 1}
        stroke="#2C3037"
        strokeWidth="2"
      />
      <polyline
        points={points.join(" ")}
        fill="none"
        stroke="#FF922E"
        strokeWidth="3"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Panel({
  title,
  range,
  children,
}: {
  title: string;
  range: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-line bg-surface-2 p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-[22px] leading-none font-extrabold tracking-[0.04em] text-ink-1">
          {title}
        </h3>
        <span className="font-display text-[16px] font-bold tracking-[0.04em] text-ink-2">
          {range}
        </span>
      </div>
      {children}
    </section>
  );
}

const BODY = "text-[14px] leading-[1.45] text-ink-2";

export function HowItWorksDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  // Native <dialog> + showModal(): the page behind becomes inert (focus is
  // trapped) and Esc closes it. Focus goes back to the opener on close.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    onClose();
    returnFocus.current?.focus();
    returnFocus.current = null;
  };

  const b = EXAMPLE_SCORE.breakdown;

  return (
    <dialog
      ref={ref}
      aria-labelledby="how-title"
      onClose={handleClose}
      onClick={(e) => {
        // A click on the backdrop lands on the <dialog> element itself.
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="nb-dialog mx-0 mt-auto mb-0 max-h-[92dvh] w-full max-w-full overflow-y-auto overscroll-contain rounded-t-xl border border-line bg-surface-1 p-0 text-ink-1 shadow-dialog md:m-auto md:max-h-[90dvh] md:max-w-[840px] md:rounded-xl"
    >
      <div className="flex flex-col gap-4 p-4 md:gap-5 md:p-7">
        <span
          className="mx-auto h-1 w-10 rounded-full bg-line-control md:hidden"
          aria-hidden="true"
        />
        <div className="flex items-start justify-between gap-4">
          <h2
            id="how-title"
            className="font-display text-[34px] leading-none font-extrabold tracking-[0.03em] md:text-[36px]"
          >
            HOW SCORES WORK
          </h2>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="grid size-11 flex-none place-items-center rounded-[12px] border border-line bg-surface-2 text-ink-1 hover:bg-surface-3"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <p className="text-[16px] leading-[1.5] text-ink-2">
          Every live game gets a watchability score from 0 to 100. Three parts
          are multiplied together, then overtime adds a bonus.
        </p>

        <p className="rounded-md bg-surface-2 px-3 py-2.5 font-display text-[18px] font-bold tracking-[0.04em]">
          100 × CLOSENESS × LATENESS × IMPORTANCE{" "}
          <span className="text-heat-2">+ OT BONUS</span>
        </p>

        <div className="grid gap-4 md:grid-cols-2">
          <Panel title="CLOSENESS" range="0 – 1">
            <p className={BODY}>
              How many possessions separate the teams (
              {LEAGUES.nfl.possessionPoints} pts in football,{" "}
              {LEAGUES.nba.possessionPoints} in basketball,{" "}
              {LEAGUES.nhl.possessionPoints} goal in hockey,{" "}
              {LEAGUES.mlb.possessionPoints} run in baseball, where runners on
              base for the trailing team come off the lead). Early leads are
              forgiven more than late ones.
            </p>
            <div className="grid grid-cols-4 items-end gap-2" role="list">
              {CLOSENESS_BARS.map((bar, i) => (
                <div
                  key={bar.poss}
                  role="listitem"
                  className="flex flex-col items-center gap-1"
                >
                  <span
                    className="flex h-11 w-full items-end"
                    aria-hidden="true"
                  >
                    <span
                      className={`w-full rounded-t-[3px] ${BAR_COLORS[i]}`}
                      style={{ height: `${Math.max(8, bar.value * 100)}%` }}
                    />
                  </span>
                  <span className="font-display text-[16px] font-bold tabular-nums">
                    {fmt1(bar.value)}
                  </span>
                  <span className="text-[12px] text-ink-3">
                    {bar.poss === 1
                      ? "≤1 poss."
                      : bar.poss === 4
                        ? "4+ poss."
                        : `${bar.poss} poss.`}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[12px] text-ink-3">
              Shown for a lead allowance of 3.5 possessions. The allowance
              shrinks as the game goes on.
            </p>
          </Panel>

          <Panel
            title="LATENESS"
            range={`${fmt(lateness(0))} – ${fmt(lateness(1))}`}
          >
            <p className={BODY}>
              How far into the game it is. The end counts most, so the curve
              climbs fastest near the final whistle.
            </p>
            <LatenessCurve />
            <p className="flex justify-between text-[12px] text-ink-3 tabular-nums">
              <span>Start · {fmt(lateness(0))}</span>
              <span>Half · {fmt(lateness(0.5))}</span>
              <span>End · {fmt1(lateness(1))}</span>
            </p>
          </Panel>

          <Panel
            title="IMPORTANCE"
            range={`×${fmt1(IMPORTANCE.regular)} – ${fmt1(IMPORTANCE.championship)}`}
          >
            <p className={BODY}>Bigger games get a boost.</p>
            <ul className="grid grid-cols-3 gap-2">
              {(
                [
                  [IMPORTANCE.regular, "Regular season"],
                  [IMPORTANCE.post, "Playoff"],
                  [IMPORTANCE.championship, "Championship"],
                ] as const
              ).map(([value, label]) => (
                <li
                  key={label}
                  className="flex flex-col rounded-md bg-surface-3 px-2.5 py-2"
                >
                  <span className="font-display text-[22px] leading-none font-extrabold tabular-nums">
                    ×{fmt1(value)}
                  </span>
                  <span className="text-[12px] text-ink-2">{label}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="OVERTIME" range={`+${OVERTIME_BONUS}`}>
            <p className={BODY}>
              Any game past regulation, extra innings included, gets a bonus.
            </p>
            <p className="flex items-center gap-3 text-[14px] text-ink-2">
              <span className="rounded-sm bg-ink-1 px-2 font-display text-[14px] leading-6 font-bold tracking-[0.08em] text-bg">
                OT
              </span>
              <span className="font-display text-[26px] leading-none font-extrabold text-heat-2">
                +{OVERTIME_BONUS}
              </span>
              Score never shows above 100.
            </p>
          </Panel>
        </div>

        <section className="flex flex-col gap-2 rounded-lg border border-dashed border-line-control p-4">
          <h3 className="font-display text-[14px] font-bold tracking-[0.12em] text-ink-3">
            WORKED EXAMPLE
          </h3>
          <p className="text-[16px] font-semibold">
            Tied NFL playoff game, 1:00 left in the 4th
          </p>
          <p className="font-display text-[24px] leading-tight font-extrabold tabular-nums">
            100 × <span className="text-heat-5">{fmt1(b.closeness)}</span> ×{" "}
            <span className="text-heat-3">{fmt(b.lateness)}</span> ×{" "}
            <span className="text-heat-2">{fmt1(b.importance)}</span> ={" "}
            {Math.round(b.raw)} <span aria-label="capped to">→</span>{" "}
            <span className="text-heat-5">{EXAMPLE_SCORE.score}</span>
          </p>
          <p className="text-[14px] text-ink-2">
            Closeness × Lateness × Playoff, capped at 100.
          </p>
        </section>

        <div className="flex md:justify-end">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-[12px] bg-ink-1 px-5 text-[15px] font-semibold text-bg hover:bg-white md:w-auto"
          >
            Got it
          </button>
        </div>
      </div>
    </dialog>
  );
}
