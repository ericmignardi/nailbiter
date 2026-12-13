import Link from "next/link";
import type { ReactNode } from "react";
import { HelpIcon, LogoMark } from "./icons";

/**
 * Logo, tagline (desktop), live status and the "How scores work" button.
 * On phones the status drops to its own line under the logo.
 */
export function Header({
  status,
  onHowItWorks,
}: {
  status: ReactNode;
  onHowItWorks?: () => void;
}) {
  return (
    <header className="flex flex-col gap-1 md:flex-row md:items-center md:gap-6">
      <div className="flex items-center justify-between gap-4 md:contents">
        <div className="flex items-center gap-5">
          <Link
            href="/"
            className="-mx-1 inline-flex min-h-11 items-center gap-2.5 rounded-sm px-1"
          >
            <LogoMark size={24} />
            <span className="font-display text-[22px] md:text-[26px] leading-none font-extrabold tracking-[0.02em] text-ink-1 italic">
              NAILBITER
            </span>
          </Link>
          <span
            className="hidden h-5 w-px bg-line-control md:block"
            aria-hidden="true"
          />
          <h1 className="sr-only text-[15px] text-ink-2 md:not-sr-only">
            Which live game should you watch right now?
          </h1>
        </div>
        <button
          type="button"
          onClick={onHowItWorks}
          aria-haspopup="dialog"
          className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-sm px-1 text-[14px] font-semibold md:text-[15px] text-ink-1 underline decoration-ink-2 decoration-1 underline-offset-[5px] hover:decoration-ink-1 md:order-last"
        >
          <span className="text-ink-2">
            <HelpIcon size={17} />
          </span>
          How scores work
        </button>
      </div>
      <div className="flex min-h-7 items-center md:ml-auto">{status}</div>
    </header>
  );
}
