// Pure helpers over roadmap.data.ts (no "use client"; safe in server pages, the feed route and client views).
import { ITEMS, type RoadmapItem } from "@/lib/roadmap.data";

export const SITE_URL = "https://blinkprotocol.tech";
export const FEED_PATH = "/roadmap/feed.xml";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = MONTHS.map((m) => m.slice(0, 3));

const parts = (d: string) => d.split("-").map(Number) as [number, number, number];

/** "8 Dec" */
export const dayLabel = (d: string) => { const [, m, day] = parts(d); return `${day} ${SHORT[m - 1]}`; };
/** "8 Dec 2026" */
export const fullLabel = (d: string) => `${dayLabel(d)} ${parts(d)[0]}`;
/** "2026-12" */
export const monthKey = (d: string) => d.slice(0, 7);
export const monthName = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];
export const quarterOf = (key: string) => `Q${Math.ceil(Number(key.slice(5, 7)) / 3)}`;
export const yearOf = (key: string) => key.slice(0, 4);

/** Oldest first, stable on equal dates (keeps the file's order). */
export const byDate = (items: RoadmapItem[]) => items.map((it, i) => [it, i] as const).sort((a, b) => a[0].date.localeCompare(b[0].date) || a[1] - b[1]).map(([it]) => it);

export const SORTED = byDate(ITEMS);
export const SHIPPED_NEWEST = [...SORTED].filter((i) => i.status === "shipped").reverse();
export const PLANNED = SORTED.filter((i) => i.status === "planned");

/** Earliest planned date at or after `today` (YYYY-MM-DD), or null. */
export const nextUp = (today: string) => PLANNED.find((i) => i.date >= today)?.date ?? null;

export type MonthGroup = { key: string; items: RoadmapItem[] };
export function groupByMonth(items: RoadmapItem[]): MonthGroup[] {
  const out: MonthGroup[] = [];
  for (const it of items) {
    const k = monthKey(it.date);
    const last = out[out.length - 1];
    if (last && last.key === k) last.items.push(it); else out.push({ key: k, items: [it] });
  }
  return out;
}

/** Stable id per item, used for anchors and RSS guids. */
export const itemId = (it: RoadmapItem) => `${it.date}-${it.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}`;
