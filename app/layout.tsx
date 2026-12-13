import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Condensed display face for scores, ranks, team abbreviations and labels.
const barlow = Barlow_Condensed({
  variable: "--font-barlow",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
});

const description =
  "Which game should you watch right now? Live NFL, NBA, NHL and college games ranked 0–100 by how close, how late and how big they are.";

export const metadata: Metadata = {
  // Resolves the Open Graph image to an absolute URL. Vercel sets this for
  // production; preview and local builds fall back to the public URL.
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://nailbiter.vercel.app",
  ),
  title: "Nailbiter: which game should you watch right now?",
  description,
  applicationName: "Nailbiter",
  openGraph: {
    type: "website",
    siteName: "Nailbiter",
    title: "Nailbiter: which game should you watch right now?",
    description,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "Nailbiter: which game should you watch right now?",
    description,
  },
};

export const viewport: Viewport = {
  themeColor: "#0B0C0E",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${barlow.variable} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Team logos come from ESPN's CDN: open that connection while the JS
            loads. React hoists this <link> into <head> in the static shell. */}
        <link rel="preconnect" href="https://a.espncdn.com" />
        {children}
      </body>
    </html>
  );
}
