import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { RoadmapView } from "@/components/roadmap/roadmap-view";
import { FEED_PATH, SITE_URL } from "@/lib/roadmap";

const TITLE = "Roadmap · Blink";
const DESCRIPTION = "What Blink plans to ship through March 2027, and what has shipped.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/roadmap", siteName: "Blink Protocol", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  alternates: { types: { "application/rss+xml": [{ url: FEED_PATH, title: "Blink Protocol roadmap" }] } },
};

/** Today's date (UTC), refreshed hourly, so the Today marker and Next up move without a redeploy. */
async function todayUTC() {
  "use cache";
  cacheLife("hours");
  return new Date().toISOString().slice(0, 10);
}

export default async function RoadmapPage() {
  const today = await todayUTC();
  return (
    <>
      <SiteNav current="/roadmap" />
      <main className="overflow-x-clip">
        <RoadmapView today={today} />
      </main>
      <SiteFooter />
    </>
  );
}
