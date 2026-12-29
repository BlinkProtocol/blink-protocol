// RSS 2.0 feed built from lib/roadmap.data.ts. Static: prerendered at build time.
// Lists shipped entries only (each has a real UTC date). Future milestones are versions without dates, so they
// stay on /roadmap; a feed item without a date would look new to readers on every fetch.
import { FOOTNOTE } from "@/lib/roadmap.data";
import { FEED_PATH, SHIPPED_NEWEST, SITE_URL, vLabel } from "@/lib/roadmap";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc822 = (d: string) => new Date(`${d}T00:00:00Z`).toUTCString();

export async function GET() {
  const last = SHIPPED_NEWEST[0]?.shippedAt ?? "2026-12-08";
  const body = SHIPPED_NEWEST.map((it) => `    <item>
      <title>${esc(`Shipped: ${it.title}`)}</title>
      <link>${esc(`${SITE_URL}/roadmap?tab=changelog#${it.id}`)}</link>
      <guid isPermaLink="false">blink-roadmap-${it.id}</guid>
      <pubDate>${rfc822(it.shippedAt!)}</pubDate>
      <category>${esc(it.product)}</category>
      <category>${vLabel(it.version)}</category>
      <category>Shipped</category>
      <description>${esc(it.body)}</description>
    </item>`).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blink Protocol changelog</title>
    <link>${SITE_URL}/roadmap?tab=changelog</link>
    <atom:link href="${SITE_URL}${FEED_PATH}" rel="self" type="application/rss+xml" />
    <description>What Blink has shipped. The version roadmap (V1 to V7) is at ${SITE_URL}/roadmap. ${esc(FOOTNOTE)}</description>
    <language>en</language>
    <lastBuildDate>${rfc822(last)}</lastBuildDate>
${body}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
