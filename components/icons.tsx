// Small inline icons (24-unit grid, stroke = currentColor). All decorative:
// every icon sits next to text that says the same thing.

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function Stroke({ size = 16, children, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="flex-none"
      {...props}
    >
      {children}
    </svg>
  );
}

export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
      className="flex-none"
    >
      <path
        d="M4 2h16a6 6 0 0 0 4.5 4.5A6 6 0 0 0 30 12v14a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 2-4z"
        fill="#272B31"
      />
      <rect x="7" y="18" width="4" height="7" rx="1" fill="#F5B73D" />
      <rect x="14" y="13" width="4" height="12" rx="1" fill="#FF922E" />
      <rect x="21" y="8" width="4" height="17" rx="1" fill="#FF4B45" />
    </svg>
  );
}

export const HelpIcon = (p: IconProps) => (
  <Stroke {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" />
    <path d="M12 17v.5" />
  </Stroke>
);

export const TvIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M8 2l4 4 4-4" />
  </Stroke>
);

export const ArrowUpRightIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M7 17L17 7" />
    <path d="M8 7h9v9" />
  </Stroke>
);

export const WarningIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </Stroke>
);

export const CloudOffIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M2 2l20 20" />
    <path d="M5.8 5.8A7 7 0 0 0 7 19h11a4 4 0 0 0 2.2-.7" />
    <path d="M21.6 15.6A4.5 4.5 0 0 0 17.5 10h-1.3A7 7 0 0 0 9.3 5.1" />
  </Stroke>
);

export const FilterIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M3 4h18l-7 8.5V19l-4 2v-8.5z" />
  </Stroke>
);

export const PlayIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M7 4v16l13-8z" />
  </Stroke>
);

export const RetryIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M21 12a9 9 0 1 1-2.6-6.4" />
    <path d="M21 3v6h-6" />
  </Stroke>
);

export const CloseIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M6 6l12 12" />
    <path d="M18 6L6 18" />
  </Stroke>
);

export const ReplayIcon = (p: IconProps) => (
  <Stroke {...p}>
    <path d="M3 12a9 9 0 1 0 3-6.7" />
    <path d="M3 3v6h6" />
    <path d="M10 9.5v5l4-2.5z" />
  </Stroke>
);

export const TvOffIcon = (p: IconProps) => (
  <Stroke {...p}>
    <rect x="3" y="7" width="18" height="13" rx="2" />
    <path d="M8 3l4 4 4-4" />
  </Stroke>
);

export function Spinner({ size = 14 }: { size?: number }) {
  return (
    <Stroke size={size} className="nb-spin flex-none">
      <path d="M21 12a9 9 0 1 1-6.2-8.6" />
    </Stroke>
  );
}

/** The small "leading" triangle beside the winning score. */
export function LeaderMark() {
  return (
    <svg
      width="8"
      height="10"
      viewBox="0 0 8 10"
      aria-hidden="true"
      focusable="false"
      className="flex-none"
    >
      <path d="M8 0L0 5l8 5z" fill="currentColor" />
    </svg>
  );
}
