// RSS 2.0 feed of the roadmap, built from lib/roadmap.data.ts. Static: prerendered at build time.
import { FOOTNOTE } from "@/lib/roadmap.data";
import { FEED_PATH, SITE_URL, SORTED, itemId } from "@/lib/roadmap";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc822 = (d: string) => new Date(`${d}T00:00:00Z`).toUTCString();

export async function GET() {
  const items = [...SORTED].reverse();
  const shipped = items.filter((i) => i.status === "shipped");
  const last = shipped[0]?.date ?? items[0]?.date ?? "2026-12-08";
  const body = items
    .map((it) => {
      const link = `${SITE_URL}/roadmap${it.status === "shipped" ? "?tab=changelog" : ""}#${itemId(it)}`;
      const label = it.status === "shipped" ? "Shipped" : "Planned";
      return `    <item>
      <title>${esc(`${label}: ${it.title}`)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">blink-roadmap-${itemId(it)}</guid>
      <pubDate>${rfc822(it.date)}</pubDate>
      <category>${esc(it.product)}</category>
      <category>${label}</category>
      <description>${esc(it.status === "planned" ? `${it.body} Target date. ${FOOTNOTE}` : it.body)}</description>
    </item>`;
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Blink Protocol roadmap</title>
    <link>${SITE_URL}/roadmap</link>
    <atom:link href="${SITE_URL}${FEED_PATH}" rel="self" type="application/rss+xml" />
    <description>What Blink has shipped and what comes next. ${esc(FOOTNOTE)}</description>
    <language>en</language>
    <lastBuildDate>${rfc822(last)}</lastBuildDate>
${body}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
