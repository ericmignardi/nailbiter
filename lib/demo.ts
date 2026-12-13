import { readFile } from "node:fs/promises";
import path from "node:path";
import type { LeagueFetchResult } from "./espn/fetch";
import { LEAGUE_IDS } from "./leagues";

// Demo source: saved ESPN scoreboards in fixtures/demo/<league>.json, in the
// same shape the live fetch returns, so the rest of the pipeline is identical.
// next.config.ts adds these files to the /api/games function bundle.

export const DEMO_DIR = path.join(process.cwd(), "fixtures", "demo");

export async function loadDemoScoreboards(
  dir: string = DEMO_DIR,
): Promise<LeagueFetchResult[]> {
  return Promise.all(
    LEAGUE_IDS.map(async (league): Promise<LeagueFetchResult> => {
      try {
        const text = await readFile(path.join(dir, `${league}.json`), "utf8");
        return { league, ok: true, data: JSON.parse(text) };
      } catch {
        return { league, ok: false, message: "demo data missing" };
      }
    }),
  );
}
