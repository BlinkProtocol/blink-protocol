"use client";
// /roadmap: Roadmap tab (version sections V1 to V7 with a sticky version nav) and Changelog tab (shipped, newest first).
// Everything is derived from lib/roadmap.data.ts. The roadmap has no dates; only the Changelog shows them.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DATES_NOTE, DESCRIPTION, FOOTNOTE, HEADLINE, ITEMS, PRODUCTS, VERSIONS, VISION, type Product, type RoadmapItem, type Status, type Version } from "@/lib/roadmap.data";
import { Glyph, StatusLabel } from "@/components/roadmap/status";
import {
  CURRENT, FEED_PATH, LEGACY_ANCHORS, STATUS_LABEL, byVersion, dayLabel, fullLabel, groupByMonth, mixLabel, monthName,
  quarterOf, releaseName, releaseStatus, shippedNewest, statusMix, vLabel, yearOf, type MonthGroup, type VersionGroup,
} from "@/lib/roadmap";

type Tab = "roadmap" | "changelog";
type Filter = Product | "All";

// ---- tab state lives in ?tab= so it can be linked and survives reload ----
const TAB_EVENT = "rm-tab";
const subscribeTab = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  window.addEventListener(TAB_EVENT, cb);
  return () => { window.removeEventListener("popstate", cb); window.removeEventListener(TAB_EVENT, cb); };
};
const readTab = (): Tab => (new URLSearchParams(window.location.search).get("tab") === "changelog" ? "changelog" : "roadmap");
function setTabUrl(t: Tab, hash = "") {
  const u = new URL(window.location.href);
  if (t === "changelog") u.searchParams.set("tab", "changelog"); else u.searchParams.delete("tab");
  u.hash = hash;
  window.history.pushState(null, "", u);
  window.dispatchEvent(new Event(TAB_EVENT));
}
/** Scroll to an anchor (old month/date anchors map to the new ones) and open its row. */
function reveal(raw: string) {
  const h = LEGACY_ANCHORS[raw] ?? raw;
  const el = document.getElementById(h);
  if (!el) return;
  if (h !== raw) window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${h}`);
  el.scrollIntoView({ block: "start" });
  const btn = el.querySelector<HTMLButtonElement>(":scope > div > button[aria-expanded='false']");
  btn?.click();
}

export function RoadmapView() {
  const tab = useSyncExternalStore(subscribeTab, readTab, () => "roadmap" as Tab);
  const [filter, setFilter] = useState<Filter>("All");
  const items = filter === "All" ? ITEMS : ITEMS.filter((i) => i.product === filter);
  const groups = byVersion(items);

  // deep links like #v2, #hyperevm-destination or ?tab=changelog#2026-12-09-monad-opens: scroll once the tab has rendered
  useEffect(() => {
    const go = () => { const h = decodeURIComponent(window.location.hash.slice(1)); if (h) reveal(h); };
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [tab]);

  const cur = CURRENT?.id ?? "v1";
  const goVersion = (v: Version) => {
    if (tab !== "roadmap") setTabUrl("roadmap", v);
    else { window.history.replaceState(null, "", `${window.location.pathname}#${v}`); document.getElementById(v)?.scrollIntoView({ block: "start" }); }
  };

  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1440px] px-6 pb-10 pt-16 lg:px-20 lg:pt-24">
          <h1 className="max-w-4xl font-serif text-[36px] font-medium leading-[1.05] tracking-[-0.02em] text-cream-hi sm:text-[56px] lg:text-[64px]">{HEADLINE}</h1>
          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-sage">{DESCRIPTION}</p>
          <p className="mt-3 font-mono text-[12px] text-moss">{VISION}</p>

          <div className="mt-12 flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div role="tablist" aria-label="View" className="flex flex-wrap items-baseline gap-x-6 gap-y-2 sm:gap-x-8">
              {(["roadmap", "changelog"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  id={`tab-${t}`}
                  aria-selected={tab === t}
                  aria-controls="rm-panel"
                  onClick={() => setTabUrl(t)}
                  className={`border-b-2 pb-1 font-serif text-[28px] font-medium leading-none tracking-[-0.02em] sm:text-[40px] ${tab === t ? "border-copper text-cream-hi" : "border-transparent text-moss hover:text-cream"}`}
                >
                  {t === "roadmap" ? "Roadmap" : "Changelog"}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {CURRENT && (
                <a
                  href={`#${CURRENT.id}`}
                  onClick={(e) => { e.preventDefault(); goVersion(cur); }}
                  className="inline-flex items-center gap-2 border border-rule-strong px-3 py-1.5 font-mono text-[12px] text-cream-hi hover:border-copper"
                >
                  <span className="h-1.5 w-1.5 bg-copper" aria-hidden />
                  Next: <span className="text-copper">{releaseName(CURRENT)}</span>
                </a>
              )}
              <CopyFeed />
            </div>
          </div>

          <VersionStrip groups={groups} onPick={goVersion} />

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <ProductFilter value={filter} onChange={setFilter} />
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
              {tab === "roadmap" ? `${items.length} milestones · ${mixLabel(items)}` : `${items.filter((i) => i.status === "shipped").length} shipped`}
            </p>
          </div>
        </div>
      </section>

      <div id="rm-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={`${tab}-${filter}`}>
        {tab === "roadmap" ? <Versions groups={groups} filter={filter} onPick={goVersion} /> : <Changelog items={items} filter={filter} />}
      </div>
    </>
  );
}

// ---- header pieces ----

function CopyFeed() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const copy = async () => {
    const url = `${window.location.origin}${FEED_PATH}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt("Feed URL", url); return; }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button type="button" onClick={copy} className="font-mono text-[12px] text-cream underline decoration-rule-strong underline-offset-4 hover:text-copper hover:decoration-copper" aria-live="polite">
      {copied ? <span className="text-copper">Copied</span> : "Copy feed URL"}
    </button>
  );
}

function VersionStrip({ groups, onPick }: { groups: VersionGroup[]; onPick: (v: Version) => void }) {
  // versions come from the full data so the strip keeps its shape while filtering; counts follow the filter
  return (
    <ol className="mt-12 flex snap-x overflow-x-auto border-t border-rule [scrollbar-width:none] lg:grid lg:grid-cols-7 lg:overflow-visible" aria-label="Milestones per version">
      {groups.map(({ release: r, items: its }) => (
        <li key={r.id} className="w-[168px] shrink-0 snap-start border-l border-rule pl-4 first:border-l-0 first:pl-0 lg:w-auto lg:min-w-0">
          <button type="button" onClick={() => onPick(r.id)} className="group block w-full py-5 pr-3 text-left">
            <span className="flex items-baseline gap-2">
              <span className="font-mono text-[12px] text-copper">{vLabel(r.id)}</span>
              {r.id === CURRENT?.id && <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper">Next</span>}
            </span>
            <span className="mt-1 block font-serif text-[17px] leading-tight text-cream-hi group-hover:text-copper">{r.title}</span>
            <span className="mt-2 flex flex-wrap gap-x-2 font-mono text-[11px] leading-snug text-moss">{its.length ? statusMix(its).map((c) => <span key={c.status} className="whitespace-nowrap">{c.n} {STATUS_LABEL[c.status].toLowerCase()}</span>) : "Nothing here"}</span>
            <span className="mt-3 flex min-h-3.5 flex-wrap gap-[3px]" aria-hidden>
              {its.map((x) => <span key={x.id} className="flex h-3.5 w-[5px] items-center justify-center"><StripMark status={x.status} /></span>)}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
function StripMark({ status }: { status: Status }) {
  if (status === "shipped") return <span className="h-3.5 w-[5px] bg-copper" />;
  if (status === "in_progress") return <span className="h-3.5 w-[5px] border border-copper bg-[linear-gradient(to_top,var(--copper)_50%,transparent_50%)]" />;
  if (status === "exploring") return <span className="h-2 w-[5px] border border-rule-strong" />;
  return <span className="h-3.5 w-[5px] border border-rule-strong" />;
}

function Chevron({ open, className = "" }: { open: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 12 12" className={`rm-chev h-3 w-3 shrink-0 ${open ? "rotate-180" : ""} ${className}`} aria-hidden>
      <path d="M2 4.25 6 8l4-3.75" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function ProductFilter({ value, onChange }: { value: Filter; onChange: (v: Filter) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const opts: Filter[] = ["All", ...PRODUCTS];
  const count = (o: Filter) => (o === "All" ? ITEMS.length : ITEMS.filter((i) => i.product === o).length);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 border-b border-rule-strong pb-1 text-sm text-cream-hi hover:border-copper"
      >
        {value === "All" ? "All products" : value}
        <Chevron open={open} className="text-sage" />
      </button>
      {open && (
        <ul role="listbox" aria-label="Product" className="absolute left-0 top-full z-40 mt-2 min-w-[240px] border border-rule-strong bg-forest-2 py-1">
          {opts.map((o) => (
            <li key={o} role="option" aria-selected={value === o}>
              <button
                type="button"
                onClick={() => { onChange(o); setOpen(false); }}
                className={`flex w-full items-baseline justify-between gap-6 px-4 py-2 text-left text-sm hover:bg-forest hover:text-copper ${value === o ? "text-copper" : "text-cream"}`}
              >
                {o === "All" ? "All products" : o}
                <span className="font-mono text-[11px] text-moss">{count(o)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---- roadmap tab ----

const titleOf = (id: string) => ITEMS.find((i) => i.id === id)?.title ?? id;

function MilestoneRow({ it, index }: { it: RoadmapItem; index: number }) {
  const [open, setOpen] = useState(false);
  const bodyId = `b-${it.id}`;
  return (
    <li id={it.id} className="rm-in scroll-mt-36 border-t border-rule first:border-t-0" style={{ animationDelay: `${Math.min(index, 14) * 30}ms` }}>
      <div>
        <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)} className="group flex w-full items-start gap-4 py-4 text-left">
          <span className="hidden w-[132px] shrink-0 pt-[3px] sm:block"><StatusLabel status={it.status} /></span>
          <span className="flex min-w-0 flex-1 flex-col gap-1.5 md:flex-row md:items-baseline md:justify-between md:gap-6">
            <span className="sm:hidden"><StatusLabel status={it.status} /></span>
            <span className={`text-[16px] leading-snug group-hover:text-copper ${it.status === "shipped" ? "text-cream" : "text-cream-hi"}`}>{it.title}</span>
            <span className="shrink-0 font-mono text-[11px] text-moss">
              {it.product}
              {it.shippedAt && <span className="ml-3 text-sage">{fullLabel(it.shippedAt)}</span>}
            </span>
          </span>
          <Chevron open={open} className="mt-1.5 text-sage group-hover:text-copper" />
        </button>
      </div>
      <div id={bodyId} className="rm-body" data-open={open} inert={!open}>
        <div>
          <div className="max-w-2xl pb-5 pr-8 sm:pl-[148px]">
            <p className="text-[15px] leading-relaxed text-sage">{it.body}</p>
            {it.dependsOn?.length ? <p className="mt-2 font-mono text-[11px] text-moss">After: {it.dependsOn.map(titleOf).join(", ")}</p> : null}
          </div>
        </div>
      </div>
    </li>
  );
}

function VersionNav({ groups, onPick }: { groups: VersionGroup[]; onPick: (v: Version) => void }) {
  const [active, setActive] = useState<Version>(groups[0].release.id);
  useEffect(() => {
    // every version section is always rendered (empty ones say so), so observe the fixed id list once
    const els = VERSIONS.map((v) => document.getElementById(v)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id as Version);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return (
    <nav aria-label="Versions" className="sticky top-16 z-30 border-b border-rule bg-forest">
      <ol className="mx-auto flex max-w-[1440px] overflow-x-auto px-6 [scrollbar-width:none] lg:px-20">
        {groups.map(({ release: r }) => (
          <li key={r.id} className="shrink-0">
            <a
              href={`#${r.id}`}
              aria-current={active === r.id ? "true" : undefined}
              onClick={(e) => { e.preventDefault(); onPick(r.id); }}
              className={`flex h-12 items-center gap-2 border-b-2 px-3 text-sm first:pl-0 xl:px-4 ${active === r.id ? "border-copper text-cream-hi" : "border-transparent text-moss hover:text-cream"}`}
            >
              <span className={`font-mono text-[12px] ${active === r.id ? "text-copper" : ""}`}>{vLabel(r.id)}</span>
              <span className="hidden whitespace-nowrap xl:inline">{r.title}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function VersionSection({ g, start }: { g: VersionGroup; start: number }) {
  const { release: r, items } = g;
  const all = byVersion()[Number(r.id.slice(1)) - 1].items; // status of the version comes from all its milestones
  return (
    <section id={r.id} aria-labelledby={`${r.id}-h`} className="scroll-mt-28 border-t border-rule first:border-t-0">
      <div className="mx-auto grid max-w-[1440px] gap-x-16 px-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:px-20">
        <div className="pb-4 pt-10 lg:pb-12">
          <div className="lg:sticky lg:top-36">
            <div className="flex items-center gap-4">
              <span className="font-serif text-[44px] leading-none text-copper">{vLabel(r.id)}</span>
              <StatusLabel status={releaseStatus(all)} />
            </div>
            <h2 id={`${r.id}-h`} className="mt-3 font-serif text-[28px] leading-tight text-cream-hi">{r.title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-sage">{r.summary}</p>
            {r.note && <p className="mt-3 text-[13px] leading-relaxed text-moss">{r.note}</p>}
            <p className="mt-5 font-mono text-[11px] text-moss">
              {items.length} {items.length === 1 ? "milestone" : "milestones"}
            </p>
            {items.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5" aria-label="Status mix">
                {statusMix(items).map((c) => (
                  <li key={c.status} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-sage">
                    <Glyph status={c.status} /> {c.n} {STATUS_LABEL[c.status].toLowerCase()}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="min-w-0 pb-8 lg:pt-6">
          {items.length === 0 ? (
            <p className="py-6 text-sage">No milestones for this product in {vLabel(r.id)}.</p>
          ) : (
            <ol>{items.map((it, i) => <MilestoneRow key={it.id} it={it} index={start + i} />)}</ol>
          )}
        </div>
      </div>
    </section>
  );
}

function Versions({ groups, filter, onPick }: { groups: VersionGroup[]; filter: Filter; onPick: (v: Version) => void }) {
  const starts = groups.reduce<number[]>((acc, g, i) => [...acc, i === 0 ? 0 : acc[i - 1] + groups[i - 1].items.length], []);
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <VersionNav groups={groups} onPick={onPick} />
      {total === 0 && <div className="mx-auto max-w-[1440px] px-6 lg:px-20"><Empty filter={filter} what="milestones" /></div>}
      {groups.map((g, i) => <VersionSection key={g.release.id} g={g} start={starts[i]} />)}
      <div className="mx-auto max-w-[1440px] px-6 lg:px-20">
        <p className="border-t border-rule py-8">
          <a
            href="/roadmap?tab=changelog"
            onClick={(e) => { e.preventDefault(); setTabUrl("changelog"); window.scrollTo({ top: 0 }); }}
            className="border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper"
          >
            Full changelog, newest first &rarr;
          </a>
        </p>
      </div>
      <Foot />
    </>
  );
}

// ---- changelog tab (date-based, unchanged) ----

function LogRow({ it, index, newDate, first }: { it: RoadmapItem; index: number; newDate: boolean; first: boolean }) {
  const d = it.shippedAt ?? "";
  return (
    <li
      id={it.id}
      className={`rm-in grid scroll-mt-24 grid-cols-[64px_minmax(0,1fr)] sm:grid-cols-[88px_minmax(0,1fr)] ${newDate && !first ? "border-t border-rule" : ""}`}
      style={{ animationDelay: `${Math.min(index, 14) * 35}ms` }}
    >
      <div className="pt-[18px] font-mono text-[12px] text-sage">{newDate ? dayLabel(d) : ""}</div>
      <div className={`min-w-0 ${newDate ? "" : "border-t border-rule"}`}>
        <div className="flex flex-col gap-1 pt-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <span className="text-[16px] leading-snug text-cream-hi">{it.title}</span>
          <span className="font-mono text-[11px] text-moss">{it.product}<span className="ml-3 text-sage">{vLabel(it.version)}</span></span>
        </div>
        <p className="max-w-2xl pb-6 pt-2 text-[15px] leading-relaxed text-sage">{it.body}</p>
      </div>
    </li>
  );
}

function MonthBlock({ g, start }: { g: MonthGroup; start: number }) {
  return (
    <div id={`m-${g.key}`} className="grid scroll-mt-20 border-t border-rule lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
      <div className="pb-2 pt-8 lg:pb-10">
        <div className="lg:sticky lg:top-24">
          <p className="font-serif text-[28px] leading-none text-cream-hi">{monthName(g.key)}</p>
          <p className="mt-2 font-mono text-[11px] text-moss">{quarterOf(g.key)} · {yearOf(g.key)}</p>
        </div>
      </div>
      <ol className="pb-6 lg:pt-4">
        {g.items.map((it, i) => <LogRow key={it.id} it={it} index={start + i} first={i === 0} newDate={i === 0 || g.items[i - 1].shippedAt !== it.shippedAt} />)}
      </ol>
    </div>
  );
}

function Empty({ filter, what }: { filter: Filter; what: string }) {
  return <p className="border-t border-rule py-12 text-sage">No {what} for {filter === "All" ? "any product" : filter} yet.</p>;
}

function Changelog({ items, filter }: { items: RoadmapItem[]; filter: Filter }) {
  const groups = groupByMonth(shippedNewest(items));
  const offsets = groups.reduce<number[]>((acc, g, i) => [...acc, i === 0 ? 0 : acc[i - 1] + groups[i - 1].items.length], []);
  return (
    <>
      <section aria-label="Changelog">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-20">
          {groups.length === 0 && <Empty filter={filter} what="shipped entries" />}
          {groups.map((g, gi) => <MonthBlock key={g.key} g={g} start={offsets[gi]} />)}
        </div>
      </section>
      <Foot />
    </>
  );
}

function Foot() {
  return (
    <div className="mx-auto max-w-[1440px] px-6 pb-20 lg:px-20">
      <div className="grid gap-x-12 gap-y-3 border-t border-rule pt-5 font-mono text-[11px] leading-relaxed text-moss lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <p>{FOOTNOTE}</p>
        <p className="lg:text-right">{DATES_NOTE}</p>
      </div>
    </div>
  );
}
