"use client";
// /roadmap: Roadmap tab (dated timeline with a Today marker + recent shipped) and Changelog tab (all shipped).
// Everything is derived from lib/roadmap.data.ts; `today` (YYYY-MM-DD, UTC) comes from the server page.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FOOTNOTE, PRODUCTS, type Product, type RoadmapItem } from "@/lib/roadmap.data";
import { FEED_PATH, SORTED, dayLabel, groupByMonth, itemId, monthKey, monthName, nextUp, quarterOf, yearOf, type MonthGroup } from "@/lib/roadmap";

type Tab = "roadmap" | "changelog";
type Filter = Product | "All";
const PREVIEW = 6;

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

export function RoadmapView({ today }: { today: string }) {
  const tab = useSyncExternalStore(subscribeTab, readTab, () => "roadmap" as Tab);
  const [filter, setFilter] = useState<Filter>("All");
  const items = filter === "All" ? SORTED : SORTED.filter((i) => i.product === filter);
  const next = nextUp(today);
  const nextItem = next ? SORTED.find((i) => i.date === next) : undefined;

  // deep links like ?tab=changelog#2026-12-09-monad-opens: scroll once the tab has rendered
  useEffect(() => {
    const h = decodeURIComponent(window.location.hash.slice(1));
    if (h) document.getElementById(h)?.scrollIntoView({ block: "start" });
  }, [tab]);

  return (
    <>
      <section className="border-b border-rule">
        <div className="mx-auto max-w-[1440px] px-6 pb-10 pt-16 lg:px-20 lg:pt-24">
          <h1 className="sr-only">Blink Protocol roadmap and changelog</h1>
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div role="tablist" aria-label="View" className="flex flex-wrap items-baseline gap-x-6 gap-y-2 sm:gap-x-8">
              {(["roadmap", "changelog"] as const).map((t) => (
                <button
                  key={t}
                  role="tab"
                  id={`tab-${t}`}
                  aria-selected={tab === t}
                  aria-controls="rm-panel"
                  onClick={() => setTabUrl(t)}
                  className={`border-b-2 pb-1 font-serif text-[34px] font-medium leading-none tracking-[-0.02em] sm:text-[72px] ${tab === t ? "border-copper text-cream-hi" : "border-transparent text-moss hover:text-cream"}`}
                >
                  {t === "roadmap" ? "Roadmap" : "Changelog"}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              {nextItem && (
                <a
                  href={`#${itemId(nextItem)}`}
                  onClick={(e) => { if (tab !== "roadmap") { e.preventDefault(); setTabUrl("roadmap", itemId(nextItem)); } }}
                  className="inline-flex items-center gap-2 border border-rule-strong px-3 py-1.5 font-mono text-[12px] text-cream-hi hover:border-copper"
                >
                  <span className="h-1.5 w-1.5 bg-copper" aria-hidden />
                  Next up <span className="text-copper">{dayLabel(nextItem.date)}</span>
                </a>
              )}
              <CopyFeed />
            </div>
          </div>
          <MonthStrip items={items} today={today} onPick={(k) => { if (tab !== "roadmap") setTabUrl("roadmap", `m-${k}`); else document.getElementById(`m-${k}`)?.scrollIntoView({ block: "start" }); }} />
          <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
            <ProductFilter value={filter} onChange={setFilter} />
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-moss">
              {tab === "roadmap" ? `${items.length} items` : `${items.filter((i) => i.status === "shipped").length} shipped`}
            </p>
          </div>
        </div>
      </section>

      <div id="rm-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={`${tab}-${filter}`}>
        {tab === "roadmap" ? <Timeline items={items} today={today} filter={filter} /> : <Changelog items={items} filter={filter} />}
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

function MonthStrip({ items, today, onPick }: { items: RoadmapItem[]; today: string; onPick: (key: string) => void }) {
  // months come from the full data so the strip keeps its shape while filtering; counts follow the filter
  const months = groupByMonth(SORTED).map((g) => g.key);
  const cur = monthKey(today);
  return (
    <ol className="mt-12 grid grid-cols-2 border-t border-rule lg:grid-cols-4" aria-label="Items per month">
      {months.map((k) => {
        const its = items.filter((x) => monthKey(x.date) === k);
        const s = its.filter((x) => x.status === "shipped").length;
        const p = its.length - s;
        const count = [s && `${s} shipped`, p && `${p} planned`].filter(Boolean).join(" · ") || "Nothing here";
        return (
          <li key={k} className="min-w-0 border-b border-rule even:border-l even:pl-5 lg:border-b-0 lg:border-l lg:pl-6 lg:first:border-l-0 lg:first:pl-0">
            <button type="button" onClick={() => onPick(k)} className="group block w-full py-5 pr-4 text-left">
              <span className="flex items-baseline gap-2">
                <span className="font-serif text-2xl text-cream-hi group-hover:text-copper">{monthName(k)}</span>
                {k === cur && <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper">Now</span>}
              </span>
              <span className="mt-1 block font-mono text-[11px] text-moss">{count}</span>
              <span className="mt-3 flex h-3.5 flex-wrap gap-[3px] overflow-hidden" aria-hidden>
                {its.map((x) => <span key={itemId(x)} className={`h-3.5 w-[5px] ${x.status === "shipped" ? "bg-copper" : "border border-rule-strong"}`} />)}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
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
  const count = (o: Filter) => (o === "All" ? SORTED.length : SORTED.filter((i) => i.product === o).length);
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
        <ul role="listbox" aria-label="Product" className="absolute left-0 top-full z-30 mt-2 min-w-[220px] border border-rule-strong bg-forest-2 py-1">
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

// ---- rows ----

function Tag({ it, status = true }: { it: RoadmapItem; status?: boolean }) {
  return (
    <span className="font-mono text-[11px] text-moss">
      {status && it.status === "shipped" && <span className="mr-3 uppercase tracking-[0.14em] text-copper">Shipped</span>}
      {it.product}
    </span>
  );
}

function Row({ it, index, newDate, first, collapsible, anchor }: { it: RoadmapItem; index: number; newDate: boolean; first: boolean; collapsible: boolean; anchor: boolean }) {
  const [open, setOpen] = useState(!collapsible);
  const bodyId = `b-${itemId(it)}${anchor ? "" : "-p"}`;
  return (
    <li
      id={anchor ? itemId(it) : undefined}
      className={`rm-in grid scroll-mt-24 grid-cols-[64px_minmax(0,1fr)] sm:grid-cols-[88px_minmax(0,1fr)] ${newDate && !first ? "border-t border-rule" : ""}`}
      style={{ animationDelay: `${Math.min(index, 14) * 35}ms` }}
    >
      <div className="pt-[18px] font-mono text-[12px] text-sage">{newDate ? dayLabel(it.date) : ""}</div>
      <div className={`min-w-0 ${newDate ? "" : "border-t border-rule"}`}>
        {collapsible ? (
          <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((o) => !o)} className="group flex w-full items-start gap-4 py-4 text-left">
            <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <span className={`text-[16px] leading-snug group-hover:text-copper ${it.status === "shipped" ? "text-cream" : "text-cream-hi"}`}>{it.title}</span>
              <Tag it={it} />
            </span>
            <Chevron open={open} className="mt-1.5 text-sage group-hover:text-copper" />
          </button>
        ) : (
          <div className="flex flex-col gap-1 pt-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
            <span className="text-[16px] leading-snug text-cream-hi">{it.title}</span>
            <Tag it={it} status={false} />
          </div>
        )}
        <div id={bodyId} className="rm-body" data-open={open} inert={!open}>
          <div>
            <p className={`max-w-2xl text-[15px] leading-relaxed text-sage ${collapsible ? "pb-5 pr-8" : "pb-6 pt-2"}`}>{it.body}</p>
          </div>
        </div>
      </div>
    </li>
  );
}

function TodayLine({ today }: { today: string }) {
  return (
    <div className="flex items-center gap-3 py-4" role="separator" aria-label={`Today, ${dayLabel(today)}`}>
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden>
        <span className="rm-pulse absolute inset-0 rounded-full bg-copper" />
        <span className="relative h-2.5 w-2.5 rounded-full bg-copper" />
      </span>
      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-copper">Today · {dayLabel(today)}</span>
      <span className="h-px flex-1 bg-copper/50" aria-hidden />
    </div>
  );
}

function MonthBlock({ g, start, collapsible, anchor, todayAt, today }: { g: MonthGroup; start: number; collapsible: boolean; anchor: boolean; todayAt?: number; today: string }) {
  return (
    <div id={anchor ? `m-${g.key}` : undefined} className="grid scroll-mt-20 border-t border-rule lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
      <div className="pb-2 pt-8 lg:pb-10">
        <div className="lg:sticky lg:top-24">
          <p className="font-serif text-[28px] leading-none text-cream-hi">{monthName(g.key)}</p>
          <p className="mt-2 font-mono text-[11px] text-moss">{quarterOf(g.key)} · {yearOf(g.key)}</p>
        </div>
      </div>
      <ol className="pb-6 lg:pt-4">
        {g.items.map((it, i) => (
          <MonthRowWithToday key={itemId(it)} showToday={todayAt === i} today={today}>
            <Row it={it} index={start + i} first={i === 0 || todayAt === i} newDate={i === 0 || todayAt === i || g.items[i - 1].date !== it.date} collapsible={collapsible} anchor={anchor} />
          </MonthRowWithToday>
        ))}
      </ol>
    </div>
  );
}

function MonthRowWithToday({ showToday, today, children }: { showToday: boolean; today: string; children: ReactNode }) {
  if (!showToday) return <>{children}</>;
  return (
    <>
      <li className="list-none"><TodayLine today={today} /></li>
      {children}
    </>
  );
}

function Empty({ filter, what }: { filter: Filter; what: string }) {
  return <p className="border-t border-rule py-12 text-sage">No {what} for {filter === "All" ? "any product" : filter} yet.</p>;
}

// ---- tabs ----

const groupOffsets = (groups: MonthGroup[]) => groups.reduce<number[]>((acc, g, i) => [...acc, i === 0 ? 0 : acc[i - 1] + groups[i - 1].items.length], []);

function Timeline({ items, today, filter }: { items: RoadmapItem[]; today: string; filter: Filter }) {
  const groups = groupByMonth(items);
  // Today goes before the first item dated after today; between months when that item opens its month.
  const firstFuture = items.findIndex((i) => i.date > today);
  const offsets = groupOffsets(groups);
  const shipped = [...items].filter((i) => i.status === "shipped").reverse();
  return (
    <>
      <section aria-label="Timeline">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-20">
          {groups.length === 0 && <Empty filter={filter} what="items" />}
          {groups.map((g, gi) => {
            const s = offsets[gi];
            const local = firstFuture >= s && firstFuture < s + g.items.length ? firstFuture - s : undefined;
            const between = local === 0;
            return (
              <div key={g.key}>
                {between && <TodayLine today={today} />}
                <MonthBlock g={g} start={s} collapsible anchor todayAt={between || local === undefined ? undefined : local} today={today} />
              </div>
            );
          })}
          {groups.length > 0 && firstFuture === -1 && <TodayLine today={today} />}
        </div>
      </section>
      <ShippedSection items={shipped} filter={filter} />
      <Foot />
    </>
  );
}

function ShippedSection({ items, filter }: { items: RoadmapItem[]; filter: Filter }) {
  const [all, setAll] = useState(false);
  const list = all ? items : items.slice(0, PREVIEW);
  return (
    <section aria-labelledby="rm-shipped" className="mt-10 border-t border-rule">
      <div className="mx-auto grid max-w-[1440px] px-6 pb-10 pt-12 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)] lg:px-20">
        <div className="pb-4">
          <div className="lg:sticky lg:top-24">
            <h2 id="rm-shipped" className="font-serif text-[28px] leading-none text-cream-hi">Shipped</h2>
            <p className="mt-2 font-mono text-[11px] text-moss">{items.length} entries, newest first</p>
          </div>
        </div>
        <div>
          {items.length === 0 ? <Empty filter={filter} what="shipped entries" /> : (
            <ol>
              {list.map((it, i) => <Row key={itemId(it)} it={it} index={i} first={i === 0} newDate={i === 0 || list[i - 1].date !== it.date} collapsible={false} anchor={false} />)}
            </ol>
          )}
          {items.length > PREVIEW && (
            <button type="button" onClick={() => setAll((a) => !a)} className="mt-2 border-b border-copper pb-1 text-sm text-cream-hi hover:text-copper">
              {all ? "Show fewer" : `Show all ${items.length}`}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Changelog({ items, filter }: { items: RoadmapItem[]; filter: Filter }) {
  const shipped = items.filter((i) => i.status === "shipped").reverse();
  const groups = groupByMonth(shipped);
  const offsets = groupOffsets(groups);
  return (
    <>
      <section aria-label="Changelog">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-20">
          {groups.length === 0 && <Empty filter={filter} what="shipped entries" />}
          {groups.map((g, gi) => <MonthBlock key={g.key} g={g} start={offsets[gi]} collapsible={false} anchor today="" />)}
        </div>
      </section>
      <Foot />
    </>
  );
}

function Foot() {
  return (
    <div className="mx-auto max-w-[1440px] px-6 pb-20 lg:px-20">
      <p className="flex flex-wrap justify-between gap-x-8 gap-y-2 border-t border-rule pt-5 font-mono text-[11px] text-moss">
        <span>{FOOTNOTE}</span>
        <span>Shipped dates are UTC, from the commit history and the mainnet test records.</span>
      </p>
    </div>
  );
}
