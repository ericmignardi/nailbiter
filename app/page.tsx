import { Suspense } from "react";
import { Footer } from "@/components/Footer";
import { AppLoading, NailbiterApp } from "@/components/NailbiterApp";
import { REFRESH_MS } from "@/lib/config";

// The page shell is prerendered. The app itself runs only in the browser
// (it suspends on the server), so the prerendered HTML is the loading skeleton.
export default function Home() {
  return (
    <>
      <Suspense fallback={<AppLoading />}>
        <NailbiterApp />
      </Suspense>
      <Footer refreshSeconds={Math.round(REFRESH_MS / 1000)} />
    </>
  );
}
