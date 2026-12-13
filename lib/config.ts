// Client-visible settings. NEXT_PUBLIC_ values are inlined at build time.

const DEFAULT_REFRESH_MS = 30_000;
const MIN_REFRESH_MS = 5_000;

function readRefreshMs(): number {
  const n = Number(process.env.NEXT_PUBLIC_REFRESH_MS);
  return Number.isFinite(n) && n >= MIN_REFRESH_MS ? n : DEFAULT_REFRESH_MS;
}

/** How often the browser polls /api/games. */
export const REFRESH_MS = readRefreshMs();
