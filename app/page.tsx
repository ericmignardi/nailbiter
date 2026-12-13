import { cookies } from "next/headers";
import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { AppLoading, NailbiterApp } from "@/components/NailbiterApp";
import { REFRESH_MS } from "@/lib/config";
import { getInitialGames } from "@/lib/initial-games";
import { FILTER_COOKIE, parseLeaguesCookie } from "@/lib/league-filter";

// The skeleton is the prerendered static shell. The ranked list is rendered
// on the server at request time and streamed into it, so the first HTML
// response already holds the "Watch this now" card. The browser then
// hydrates it and polls /api/games for updates.
export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <Suspense fallback={<AppLoading />}>
        <RankedApp searchParams={searchParams} />
      </Suspense>
      <Footer refreshSeconds={Math.round(REFRESH_MS / 1000)} />
    </>
  );
}

async function RankedApp({
  searchParams,
}: Pick<PageProps<"/">, "searchParams">) {
  const [params, jar] = await Promise.all([searchParams, cookies()]);
  const demo = params.demo === "1";
  const initialLeagues = parseLeaguesCookie(jar.get(FILTER_COOKIE)?.value);
  const initialData = await getInitialGames(demo);
  return (
    <NailbiterApp
      demo={demo}
      initialData={initialData}
      initialLeagues={initialLeagues}
    />
  );
}
