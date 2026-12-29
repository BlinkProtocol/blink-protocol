import type { Metadata } from "next";
import { SiteFooter, SiteNav } from "@/components/site-chrome";
import { RoadmapView } from "@/components/roadmap/roadmap-view";
import { DESCRIPTION } from "@/lib/roadmap.data";
import { FEED_PATH, SITE_URL } from "@/lib/roadmap";

const TITLE = "Roadmap · Blink";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/roadmap", siteName: "Blink Protocol", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  alternates: { types: { "application/rss+xml": [{ url: FEED_PATH, title: "Blink Protocol changelog" }] } },
};

export default function RoadmapPage() {
  return (
    <>
      <SiteNav current="/roadmap" />
      <main className="overflow-x-clip">
        <RoadmapView />
      </main>
      <SiteFooter />
    </>
  );
}
