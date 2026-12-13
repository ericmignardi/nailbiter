import Link from "next/link";

/** US-7: make it impossible to mistake the replay for live scores. */
export function DemoBanner() {
  return (
    <aside
      aria-label="Demo mode"
      className="relative flex items-center gap-4 overflow-hidden rounded-lg border border-demo/40 bg-demo-bg py-3 pr-4 pl-6"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-2"
        style={{
          backgroundImage:
            "repeating-linear-gradient(135deg, #6FA8FF 0 6px, transparent 6px 12px)",
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="w-fit rounded-sm bg-demo px-2 font-display text-[14px] leading-6 font-bold tracking-[0.12em] text-bg">
          DEMO
        </span>
        <p className="text-[15px] font-semibold text-ink-1">
          Demo mode: replaying a saved game night
        </p>
        <p className="text-[13px] text-ink-2">These scores are not live.</p>
      </div>
      <Link
        href="/"
        className="flex-none text-[15px] font-semibold text-ink-1 underline decoration-2 underline-offset-4 hover:text-white"
      >
        Exit demo
      </Link>
    </aside>
  );
}
