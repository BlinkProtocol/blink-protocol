// Build-time checks for roadmap.data.ts. Pure, no runtime imports (the data comes in as arguments), so the
// site (lib/roadmap.ts, runs during `next build`) and scripts/gen-roadmap-md.mjs share it. Throws on the first
// report with every problem listed, which fails the build.
import type { Release, RoadmapItem } from "./roadmap.data";

type Input = {
  releases: Release[];
  items: RoadmapItem[];
  versions: readonly string[];
  statuses: readonly string[];
  products: readonly string[];
  publicStrings: string[];
};

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
// Public copy rules: no em dashes, no protocol-token / airdrop / yield-rate language.
const BANNED = [/\u2014/, /\bairdrops?\b/i, /\bAPY\b/, /\bAPR\b/, /\bpartner(ship)?s?\b/i, /\bour token\b/i];
const LEGACY = [...Array.from({ length: 13 }, (_, i) => `S${String(i + 1).padStart(2, "0")}`), ...Array.from({ length: 14 }, (_, i) => `P${String(i + 1).padStart(2, "0")}`)];

const validDate = (d: string) => DATE.test(d) && !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d);

export function validateRoadmap({ releases, items, versions, statuses, products, publicStrings }: Input): void {
  const errs: string[] = [];
  const ids = new Set<string>();
  const refs = new Set<string>();

  if (releases.map((r) => r.id).join() !== versions.join()) errs.push(`releases must be exactly ${versions.join(", ")} in order`);
  for (const r of releases) {
    if (!r.title || !r.summary || !r.gate) errs.push(`${r.id}: title, summary and gate are required`);
    if (!items.some((i) => i.version === r.id)) errs.push(`${r.id}: has no milestones`);
  }

  for (const it of items) {
    const at = it.id || "(missing id)";
    if (!ID.test(it.id)) errs.push(`${at}: id must be kebab-case`);
    if (ids.has(it.id)) errs.push(`${at}: duplicate id`);
    ids.add(it.id);
    if (!versions.includes(it.version)) errs.push(`${at}: unknown version ${it.version}`);
    if (!statuses.includes(it.status)) errs.push(`${at}: unknown status ${it.status}`);
    if (!products.includes(it.product)) errs.push(`${at}: unknown product ${it.product}`);
    if (!it.title?.trim() || !it.body?.trim()) errs.push(`${at}: title and body are required`);
    if (it.status === "shipped") {
      if (!it.shippedAt || !validDate(it.shippedAt)) errs.push(`${at}: shipped entries need a valid shippedAt (YYYY-MM-DD)`);
    } else if (it.shippedAt) errs.push(`${at}: only shipped entries may carry shippedAt`);
    if (it.legacyTargetAt && !validDate(it.legacyTargetAt)) errs.push(`${at}: bad legacyTargetAt`);
    if (it.legacyRef) {
      if (refs.has(it.legacyRef)) errs.push(`${at}: duplicate legacyRef ${it.legacyRef}`);
      refs.add(it.legacyRef);
    }
  }
  for (const it of items) for (const d of it.dependsOn ?? []) if (!ids.has(d)) errs.push(`${it.id}: dependsOn unknown id ${d}`);

  const missing = LEGACY.filter((r) => !refs.has(r));
  if (missing.length) errs.push(`legacy entries without a destination: ${missing.join(", ")}`);

  for (const s of publicStrings) for (const re of BANNED) if (re.test(s)) errs.push(`banned copy ${re} in: ${s.slice(0, 80)}`);

  if (errs.length) throw new Error(`roadmap.data.ts is invalid:\n- ${errs.join("\n- ")}`);
}
