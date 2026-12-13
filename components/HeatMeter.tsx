import { heatLevel, meterSegments } from "@/lib/format";

// Full class names so Tailwind can find them.
export const HEAT_TEXT = [
  "",
  "text-heat-1",
  "text-heat-2",
  "text-heat-3",
  "text-heat-4",
  "text-heat-5",
] as const;
export const HEAT_BG = [
  "",
  "bg-heat-1",
  "bg-heat-2",
  "bg-heat-3",
  "bg-heat-4",
  "bg-heat-5",
] as const;

/** Ten segments, lit left to right in the score's heat colour. */
function Segments({ score, hero }: { score: number; hero: boolean }) {
  const lit = meterSegments(score);
  const color = HEAT_BG[heatLevel(score).level];
  return (
    <span
      className={`flex w-full ${hero ? "gap-1" : "gap-0.5"}`}
      aria-hidden="true"
    >
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className={`flex-1 transition-colors duration-300 ease-out motion-reduce:transition-none ${
            hero ? "h-2 rounded-[2px]" : "h-1.5 rounded-[2px]"
          } ${i < lit ? color : "bg-surface-3"}`}
          style={{ transitionDelay: `${i * 20}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * The watchability score. The number is always shown, so the meter never
 * carries meaning by colour alone.
 */
export function HeatMeter({
  score,
  variant = "card",
}: {
  score: number;
  variant?: "card" | "hero";
}) {
  const heat = heatLevel(score);
  const text = HEAT_TEXT[heat.level];

  if (variant === "hero") {
    return (
      <div className="flex flex-col gap-3">
        <span className="font-display text-[13px] font-bold tracking-[0.12em] text-ink-3">
          WATCHABILITY
        </span>
        <div className="flex items-end gap-3">
          <span
            className={`font-display text-[84px] leading-[0.82] font-extrabold tabular-nums md:text-[104px] ${text}`}
          >
            <span className="sr-only">Watchability </span>
            {score}
          </span>
          <span
            className={`pb-1 font-display text-[22px] leading-none font-bold tracking-[0.1em] uppercase ${text}`}
          >
            {heat.label}
          </span>
          <span className="ml-auto pb-1 font-display text-[16px] leading-none font-bold tracking-[0.06em] text-ink-2">
            / 100
          </span>
        </div>
        <Segments score={score} hero />
      </div>
    );
  }

  return (
    <div className="flex w-[76px] flex-none flex-col gap-1.5">
      <span
        className={`font-display text-[34px] leading-[0.9] font-extrabold tabular-nums ${text}`}
      >
        {score}
      </span>
      <Segments score={score} hero={false} />
    </div>
  );
}
