// Pure helpers over roadmap.data.ts (no "use client"; safe in server pages, the feed route and client views).
// Importing this module validates the data, so a bad edit fails `next build`.
import {
  DATES_NOTE, DESCRIPTION, FOOTNOTE, HEADLINE, ITEMS, PRODUCTS, RECEIPT_NOTE, RELEASES, STATUSES, VERSIONS, VISION,
  type Release, type RoadmapItem, type Status, type Version,
} from "@/lib/roadmap.data";
import { validateRoadmap } from "@/lib/roadmap.validate";

validateRoadmap({
  releases: RELEASES,
  items: ITEMS,
  versions: VERSIONS,
  statuses: STATUSES,
  products: PRODUCTS,
  publicStrings: [HEADLINE, DESCRIPTION, VISION, FOOTNOTE, DATES_NOTE, RECEIPT_NOTE, ...RELEASES.flatMap((r) => [r.title, r.summary, r.note ?? "", r.gate]), ...ITEMS.flatMap((i) => [i.title, i.body])],
});

export const SITE_URL = "https://blinkprotocol.tech";
export const FEED_PATH = "/roadmap/feed.xml";

// ---- dates (Changelog only; the roadmap itself has no dates) ----
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = MONTHS.map((m) => m.slice(0, 3));
const parts = (d: string) => d.split("-").map(Number) as [number, number, number];
/** "8 Dec" */
export const dayLabel = (d: string) => { const [, m, day] = parts(d); return `${day} ${SHORT[m - 1]}`; };
/** "8 Dec 2026" */
export const fullLabel = (d: string) => `${dayLabel(d)} ${parts(d)[0]}`;
export const monthName = (key: string) => MONTHS[Number(key.slice(5, 7)) - 1];
export const quarterOf = (key: string) => `Q${Math.ceil(Number(key.slice(5, 7)) / 3)}`;
export const yearOf = (key: string) => key.slice(0, 4);

// ---- statuses ----
export const STATUS_LABEL: Record<Status, string> = { shipped: "Shipped", in_progress: "In progress", planned: "Planned", exploring: "Exploring", blocked: "Blocked" };
/** Display order for status mixes. */
export const STATUS_ORDER: Status[] = ["shipped", "in_progress", "planned", "exploring", "blocked"];

export type StatusCount = { status: Status; n: number };
export const statusMix = (items: RoadmapItem[]): StatusCount[] =>
  STATUS_ORDER.map((status) => ({ status, n: items.filter((i) => i.status === status).length })).filter((c) => c.n > 0);
export const mixLabel = (items: RoadmapItem[]) => statusMix(items).map((c) => `${c.n} ${STATUS_LABEL[c.status].toLowerCase()}`).join(" · ");

/** A version's status, derived from its milestones (never hard-coded). */
export function releaseStatus(items: RoadmapItem[]): Status {
  if (items.length && items.every((i) => i.status === "shipped")) return "shipped";
  if (items.some((i) => i.status === "shipped" || i.status === "in_progress")) return "in_progress";
  if (items.length && items.every((i) => i.status === "exploring")) return "exploring";
  return "planned";
}

// ---- versions ----
export const vLabel = (v: Version) => v.toUpperCase();
/** A version's milestones: by status (shipped, in progress, planned, exploring, blocked), then file order. */
export const itemsOf = (v: Version, items: RoadmapItem[] = ITEMS) =>
  items.filter((i) => i.version === v).map((it, i) => [it, i] as const).sort((a, b) => STATUS_ORDER.indexOf(a[0].status) - STATUS_ORDER.indexOf(b[0].status) || a[1] - b[1]).map(([it]) => it);
export type VersionGroup = { release: Release; items: RoadmapItem[] };
export const byVersion = (items: RoadmapItem[] = ITEMS): VersionGroup[] => RELEASES.map((release) => ({ release, items: itemsOf(release.id, items) }));

/** The first version that is not fully shipped (the active upcoming release), and the one after it. */
const currentIdx = RELEASES.findIndex((r) => releaseStatus(itemsOf(r.id)) !== "shipped");
export const CURRENT: Release | null = currentIdx >= 0 ? RELEASES[currentIdx] : null;
export const AFTER: Release | null = currentIdx >= 0 ? RELEASES[currentIdx + 1] ?? null : null;
export const LAST_SHIPPED_RELEASE: Release | null = [...RELEASES].reverse().find((r) => releaseStatus(itemsOf(r.id)) === "shipped") ?? null;
export const releaseName = (r: Release) => `${vLabel(r.id)} · ${r.title}`;

// ---- shipped (Changelog, feed) ----
const byShipped = (items: RoadmapItem[]) =>
  items.map((it, i) => [it, i] as const).sort((a, b) => (a[0].shippedAt ?? "").localeCompare(b[0].shippedAt ?? "") || a[1] - b[1]).map(([it]) => it);
/** Shipped, newest first (same-day entries in reverse file order, as before). */
export const shippedNewest = (items: RoadmapItem[] = ITEMS) => byShipped(items.filter((i) => i.status === "shipped")).reverse();
export const SHIPPED_NEWEST = shippedNewest();

export type MonthGroup = { key: string; items: RoadmapItem[] };
export function groupByMonth(items: RoadmapItem[]): MonthGroup[] {
  const out: MonthGroup[] = [];
  for (const it of items) {
    const k = (it.shippedAt ?? "").slice(0, 7);
    const last = out[out.length - 1];
    if (last && last.key === k) last.items.push(it); else out.push({ key: k, items: [it] });
  }
  return out;
}

/** Link to an item: shipped ones open in the Changelog, the rest in their version section. */
export const itemHref = (it: RoadmapItem) => `/roadmap${it.status === "shipped" ? "?tab=changelog" : ""}#${it.id}`;

// ---- old month-based deep links ----
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
/** Old anchors -> new anchors: planned items were `#<date>-<title>`, months were `#m-YYYY-MM`. */
export const LEGACY_ANCHORS: Record<string, string> = (() => {
  const out: Record<string, string> = {};
  const months: Record<string, Version> = {};
  for (const it of ITEMS) {
    const date = it.shippedAt ?? it.legacyTargetAt;
    if (it.legacyTargetAt) out[`${it.legacyTargetAt}-${slug(it.legacyTitle ?? it.title)}`] = it.id;
    if (date && it.legacyRef) months[`m-${date.slice(0, 7)}`] ??= it.version;
  }
  for (const [k, v] of Object.entries(months)) out[k] = v;
  return out;
})();
