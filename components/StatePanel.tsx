import type { ReactNode } from "react";

export const BUTTON_PRIMARY =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] bg-ink-1 px-5 text-[15px] font-semibold text-bg hover:bg-white disabled:opacity-70";
export const BUTTON_SECONDARY =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[12px] border border-line-control bg-surface-2 px-5 text-[15px] font-semibold text-ink-1 hover:bg-surface-3";

/** Shared frame for the empty, filtered-empty and error states. */
export function StatePanel({
  icon,
  iconClassName = "text-ink-2",
  title,
  children,
  actions,
}: {
  icon: ReactNode;
  iconClassName?: string;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="state-title"
      className="mx-auto flex w-full max-w-[560px] flex-col items-center gap-4 rounded-xl border border-line bg-surface-1 px-5 py-8 text-center md:px-10 md:py-12"
    >
      <span
        className={`grid size-16 place-items-center rounded-[16px] bg-surface-3 ${iconClassName}`}
      >
        {icon}
      </span>
      <h2
        id="state-title"
        className="font-display text-[34px] leading-none font-extrabold tracking-[0.03em] text-balance text-ink-1 uppercase md:text-[44px]"
      >
        {title}
      </h2>
      <div className="text-[16px] leading-[1.5] text-pretty text-ink-2">
        {children}
      </div>
      {actions && (
        <div className="mt-2 flex w-full flex-col gap-3">{actions}</div>
      )}
    </section>
  );
}
