import type { Metadata } from "next";
import { cacheLife } from "next/cache";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { RoadmapView } from "@/components/roadmap/roadmap-view";
import { FEED_PATH } from "@/lib/roadmap";

export const metadata: Metadata = {
  title: "Roadmap · Blink Protocol",
  description: "What Blink has shipped, dated from the commit history, and what comes next. Dates are targets, not promises.",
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
