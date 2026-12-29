#!/usr/bin/env node
// Generates the repository ROADMAP.md from src/lib/roadmap.data.ts, the same data that drives /roadmap,
// so the two never drift. Validates the data first (same checks as the site build).
//
// Usage, from web/:  node scripts/gen-roadmap-md.mjs [output.md]
//   No argument prints to stdout. Needs Node 22.18+ (loads the .ts data with built-in type stripping).
import { writeFileSync } from "node:fs";

// web/package.json has no "type"; silence Node's one-line notice about re-parsing the .ts data as ESM.
const emit = process.emitWarning;
process.emitWarning = (w, ...rest) => (String(w).includes("Module type of") ? undefined : emit.call(process, w, ...rest));
const {
  DATES_NOTE, DESCRIPTION, FOOTNOTE, HEADLINE, ITEMS, PRODUCTS, RECEIPT_NOTE, RELEASES, STATUSES, VERSIONS, VISION,
} = await import("../src/lib/roadmap.data.ts");
const { validateRoadmap } = await import("../src/lib/roadmap.validate.ts");

const SITE = "https://blinkprotocol.tech/roadmap";

validateRoadmap({
  releases: RELEASES,
  items: ITEMS,
  versions: VERSIONS,
  statuses: STATUSES,
  products: PRODUCTS,
  publicStrings: [HEADLINE, DESCRIPTION, VISION, FOOTNOTE, DATES_NOTE, RECEIPT_NOTE, ...RELEASES.flatMap((r) => [r.title, r.summary, r.note ?? "", r.gate]), ...ITEMS.flatMap((i) => [i.title, i.body])],
});

const LABEL = { shipped: "Shipped", in_progress: "In progress", planned: "Planned", exploring: "Exploring", blocked: "Blocked" };
const BOX = { shipped: "[x]", in_progress: "[~]", planned: "[ ]", exploring: "[?]", blocked: "[!]" };
const ORDER = ["shipped", "in_progress", "planned", "exploring", "blocked"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (d) => { const [y, m, dd] = d.split("-").map(Number); return `${dd} ${MONTHS[m - 1]} ${y}`; };
const V = (v) => v.toUpperCase();
const titleOf = (id) => ITEMS.find((i) => i.id === id)?.title ?? id;

const itemsOf = (v) => ITEMS.filter((i) => i.version === v).map((it, i) => [it, i]).sort((a, b) => ORDER.indexOf(a[0].status) - ORDER.indexOf(b[0].status) || a[1] - b[1]).map(([it]) => it);
const mix = (its) => ORDER.map((s) => [s, its.filter((i) => i.status === s).length]).filter(([, n]) => n).map(([s, n]) => `${n} ${LABEL[s].toLowerCase()}`).join(", ");
function releaseStatus(its) {
  if (its.length && its.every((i) => i.status === "shipped")) return "shipped";
  if (its.some((i) => i.status === "shipped" || i.status === "in_progress")) return "in_progress";
  if (its.length && its.every((i) => i.status === "exploring")) return "exploring";
  return "planned";
}

const out = [];
out.push("<!-- Generated from the website roadmap data. Do not edit by hand; edit the data and regenerate. -->", "");
out.push("# Roadmap", "");
out.push(`**${HEADLINE}**`, "");
out.push(DESCRIPTION, "");
out.push(`_${VISION}_`, "");
out.push(`Live version with the changelog: [${SITE.replace("https://", "")}](${SITE})`, "");
out.push(`Legend: ${ORDER.filter((s) => s !== "blocked").map((s) => `\`${BOX[s]}\` ${LABEL[s]}`).join(", ")}.`, "");
out.push("| Version | Name | Status | Milestones |", "|---|---|---|---|");
for (const r of RELEASES) {
  const its = itemsOf(r.id);
  out.push(`| [${V(r.id)}](#${r.id}) | ${r.title} | ${LABEL[releaseStatus(its)]} | ${its.length} (${mix(its)}) |`);
}
out.push("");

for (const r of RELEASES) {
  const its = itemsOf(r.id);
  out.push(`<a id="${r.id}"></a>`, "");
  out.push(`## ${V(r.id)} · ${r.title} · ${LABEL[releaseStatus(its)]}`, "");
  out.push(r.summary, "");
  if (r.note) out.push(r.note, "");
  for (const it of its) {
    const when = it.shippedAt ? ` (${day(it.shippedAt)})` : "";
    const status = it.status === "shipped" ? "" : ` _${LABEL[it.status]}._`;
    const after = it.dependsOn?.length ? ` After: ${it.dependsOn.map(titleOf).join(", ")}.` : "";
    out.push(`- ${BOX[it.status]} **${it.title}**${when}: ${it.body}${status}${after}`);
  }
  out.push("", `Release gate: ${r.gate}`, "");
}

out.push("---", "");
out.push(RECEIPT_NOTE, "");
out.push(DATES_NOTE, "");
out.push(`_${FOOTNOTE}_`, "");

const md = out.join("\n");
const file = process.argv[2];
if (file) { writeFileSync(file, md); console.error(`wrote ${ITEMS.length} milestones in ${RELEASES.length} versions`); } else process.stdout.write(md);
