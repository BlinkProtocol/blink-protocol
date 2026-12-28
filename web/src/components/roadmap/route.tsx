"use client";
// The roadmap drawn as a bridge route: four stations on one rail. A copper capsule rides the finished segment
// (scroll-driven) and stops at "Now"; everything after it is dashed. Counts come from the proof and assets data.
import { useMotionValueEvent, useScroll, useSpring } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { StockLogo } from "@/components/stock-logo";
import { COMING } from "@/lib/stocks";
import { LIVE_CHAINS, LIVE_TICKERS, ROUTE_CAP } from "@/components/landing/data";
import { useReduced } from "@/components/landing/gate";
import type { RoadmapCounts } from "./counts";
import { REPO_URL, REVIEW_URL } from "./links";


type Tick = "done" | "now" | "planned";
type Item = { s: Tick; t: ReactNode; extra?: ReactNode };
type Phase = { n: string; title: string; status: "Done" | "Now" | "Next" | "Later"; note?: string; line: string; meta?: string; items: Item[] };

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

function A({ href, children }: { href: string; children: ReactNode }) {
  const ext = href.startsWith("http");
  return (
    <a href={href} {...(ext ? { target: "_blank", rel: "noreferrer" } : {})} className="text-cream-hi underline decoration-copper underline-offset-4 hover:text-copper">
      {children}
    </a>
  );
}

function Logos({ tickers, title }: { tickers: { ticker: string; name: string }[]; title: string }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2" aria-label={title}>
      {tickers.map((t) => (
        <li key={t.ticker} title={t.name} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-sage">
          <StockLogo ticker={t.ticker} size={20} />
          {t.ticker}
          <span className="sr-only"> ({t.name})</span>
        </li>
      ))}
    </ul>
  );
}

function phases(c: RoadmapCounts): Phase[] {
  const chains = LIVE_CHAINS.map((x) => x.label);
  const tickers = LIVE_TICKERS.map((t) => t.ticker);
  return [
    {
      n: "01", title: "Launch", status: "Done", note: "Dec 2026",
      line: `Live on ${chains.length} destination chains with ${tickers.length} stock tokens, both ways.`,
      meta: `${c.contracts} contracts · ${c.unique} addresses · ${c.networks} networks`,
      items: [
        { s: "done", t: "Lockbox and Sender live on Robinhood Chain" },
        { s: "done", t: `Receipts and vaults on ${list(chains)}` },
        { s: "done", t: `${tickers.length} stock tokens: ${list(tickers)}`, extra: <Logos tickers={LIVE_TICKERS} title="Live stock tokens" /> },
        { s: "done", t: "One-signature bridge, both ways: lock and send out, redeem home" },
        { s: "done", t: <>Deployment proof page with live checks: <A href="/proof">/proof</A></> },
        { s: "done", t: <>Open-source contracts and web on <A href={REPO_URL}>GitHub</A></> },
      ],
    },
    {
      n: "02", title: "More routes", status: "Now",
      line: "More EVM destinations and stock tokens, caps raised with volume.",
      items: [
        { s: "now", t: "More EVM destinations" },
        { s: "now", t: `${COMING.length} more stock tokens in line`, extra: <Logos tickers={COMING} title="Stock tokens coming" /> },
        { s: "planned", t: `Per-route caps raised as volume grows (${ROUTE_CAP} per route today)` },
      ],
    },
    {
      n: "03", title: "Credit", status: "Next",
      line: "Price relays live, USDC supplied, borrow against bvTICKER.",
      items: [
        { s: "planned", t: "Price relays live" },
        { s: "planned", t: `USDC liquidity in the isolated credit markets (${c.markets} already deployed, one per ticker per chain)` },
        { s: "planned", t: "Borrow USDC against bvTICKER" },
        { s: "planned", t: "Repay never blocked, through pauses and stale prices" },
      ],
    },
    {
      n: "04", title: "Hardening", status: "Later", note: "ongoing",
      line: "Safe multisig admin, external audit, Lockbox v2.",
      items: [
        { s: "planned", t: "Admin moved to a Safe multisig" },
        { s: "planned", t: "External audit before the borrow side is funded" },
        { s: "planned", t: "Lockbox v2 with the review fixes" },
        { s: "planned", t: <>Public security review: <A href={REVIEW_URL}>security-review-2026-12.md</A></> },
      ],
    },
  ];
}

const TICK_SR: Record<Tick, string> = { done: "Done: ", now: "In progress: ", planned: "Planned: " };

export function TickMark({ s }: { s: Tick }) {
  return (
    <svg viewBox="0 0 14 14" width="14" height="14" className="mt-[3px] shrink-0" aria-hidden>
      {s === "done" && (<><rect x="0.5" y="0.5" width="13" height="13" fill="#de9e76" /><path d="M3.4 7.3l2.3 2.3 4.9-5.2" fill="none" stroke="#0e1913" strokeWidth="1.7" /></>)}
      {s === "now" && (<><rect x="0.5" y="0.5" width="13" height="13" fill="none" stroke="#f6f3e9" /><rect x="0.5" y="0.5" width="6.5" height="13" fill="#f6f3e9" /></>)}
      {s === "planned" && <rect x="0.5" y="0.5" width="13" height="13" fill="none" stroke="#93a49a" strokeDasharray="2 2" />}
    </svg>
  );
}

/** Copper capsule, same family as the "four stations" traveller: cream pill with a copper band. */
function Capsule() {
  return (
    <svg viewBox="0 0 56 24" width="56" height="24" aria-hidden className="block">
      <rect x="1.5" y="1.5" width="53" height="21" rx="10.5" fill="#f6f3e9" stroke="#0e1913" strokeWidth="3" />
      <rect x="24" y="3" width="8" height="18" fill="#de9e76" />
    </svg>
  );
}

const STATUS_CLS: Record<Phase["status"], string> = { Done: "text-copper", Now: "text-cream-hi", Next: "text-sage", Later: "text-moss" };

export function Roadmap({ counts, compact = false }: { counts: RoadmapCounts; compact?: boolean }) {
  const ps = phases(counts);
  const nowAt = ps.findIndex((p) => p.status === "Now");
  const rail = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLOListElement>(null);
  const first = useRef<HTMLLIElement>(null);
  const reduced = useReduced();
  // Desktop: progress over the whole station grid (the rail is pinned above it). Mobile: over the first station only.
  const wide = useScroll({ target: grid, offset: compact ? ["start 85%", "start 40%"] : ["start 72%", "end 85%"] });
  const narrow = useScroll({ target: first, offset: compact ? ["start 85%", "end 55%"] : ["start 70%", "end 60%"] });
  const pw = useSpring(wide.scrollYProgress, { stiffness: 90, damping: 22, mass: 0.5 });
  const pn = useSpring(narrow.scrollYProgress, { stiffness: 90, damping: 22, mass: 0.5 });
  const clamp = (v: number) => String(reduced ? 1 : Math.min(1, Math.max(0, v)));
  const setW = (v: number) => rail.current?.style.setProperty("--p", clamp(v));
  const setN = (v: number) => rail.current?.style.setProperty("--pm", clamp(v));
  useMotionValueEvent(pw, "change", setW);
  useMotionValueEvent(pn, "change", setN);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setW(pw.get()); setN(pn.get()); }, [reduced]);

  const marker = (i: number) => {
    const done = i < nowAt, isNow = i === nowAt;
    return (
      <>
        {isNow && <span className="rm-pulse absolute inset-0 border border-copper" />}
        <span className={`absolute inset-0 ${done ? "bg-copper" : isNow ? "border-[3px] border-copper bg-cream-hi" : "border border-moss bg-forest"}`} />
      </>
    );
  };

  return (
    <div ref={rail} style={{ ["--p" as string]: 1, ["--pm" as string]: 1 }}>
      {/* desktop rail: one track, pinned while the station lists scroll under it */}
      <div aria-hidden className={`relative z-20 hidden bg-forest lg:block ${compact ? "" : "sticky top-16 -mx-4 border-b border-rule px-4"}`}>
        <div className="relative h-24">
          {/* track: finished (solid, filled by the capsule) then dashed */}
          <span className="absolute left-0 top-[66px] h-[3px] w-1/4 -translate-y-1/2 bg-rule-strong">
            <span className="absolute inset-0 origin-left bg-copper [transform:scaleX(var(--p))]" />
            <span className="absolute left-[calc(9px+var(--p)*(100%-41px))] top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"><Capsule /></span>
          </span>
          <span className="absolute left-1/4 right-0 top-[66px] -translate-y-1/2 border-t-2 border-dashed border-rule-strong" />
          {ps.map((ph, i) => (
            <span key={ph.n}>
              <span className={`absolute top-5 font-mono text-[11px] uppercase tracking-[0.2em] ${i < nowAt ? "text-copper" : i === nowAt ? "text-cream-hi" : "text-moss"}`} style={{ left: `${i * 25}%` }}>{ph.n}{compact ? "" : ` ${ph.title}`}</span>
              <span className="absolute top-[66px] h-[18px] w-[18px] -translate-y-1/2" style={{ left: `${i * 25}%` }}>{marker(i)}</span>
            </span>
          ))}
        </div>
      </div>

      <ol ref={grid} className={`relative grid lg:grid-cols-4 ${compact ? "lg:pt-4" : "lg:pt-8"}`}>
        {ps.map((ph, i) => {
          const done = i < nowAt;
          const isNow = i === nowAt;
          return (
            <li key={ph.n} ref={i === 0 ? first : undefined} className={`relative pl-11 ${i < ps.length - 1 ? "pb-14" : "pb-10"} lg:pb-0 lg:pl-0 lg:pr-10`}>
              {/* mobile rail: a vertical segment from this station down to the next */}
              <span aria-hidden className={`absolute bottom-0 left-[8px] top-[18px] w-0 lg:hidden ${done ? "border-l-[3px] border-rule-strong" : "border-l-2 border-dashed border-rule-strong"}`}>
                {done && (
                  <>
                    <span className="absolute -left-[3px] top-0 h-full w-[3px] origin-top bg-copper [transform:scaleY(var(--pm))]" />
                    {i === nowAt - 1 && (
                      <span className="absolute -left-[1.5px] top-[calc(14px+var(--pm)*(100%-46px))] z-10 -translate-x-1/2 -translate-y-1/2 rotate-90"><Capsule /></span>
                    )}
                  </>
                )}
              </span>
              <span aria-hidden className="absolute left-0 top-0 h-[18px] w-[18px] lg:hidden">{marker(i)}</span>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.2em]">
                <span className="text-moss lg:hidden">Phase {ph.n}</span>
                <span className={STATUS_CLS[ph.status]}>{ph.status}</span>
                {ph.note && <span className="text-moss">{ph.note}</span>}
                {isNow && <span className="text-copper">You are here</span>}
              </div>
              {compact ? (
                <>
                  <h3 className="mt-3 font-serif text-2xl text-cream-hi sm:text-3xl">{ph.title}</h3>
                  <p className="mt-2 max-w-xs text-sm leading-relaxed text-sage">{ph.line}</p>
                </>
              ) : (
                <>
                  <h3 className="mt-3 flex items-baseline gap-3 font-serif text-cream-hi">
                    <span className={`text-5xl leading-none ${done ? "italic text-copper" : isNow ? "italic text-cream-hi" : "text-rule-strong"}`}>{ph.n}</span>
                    <span className="text-3xl leading-tight">{ph.title}</span>
                  </h3>
                  {ph.meta && <p className="mt-3 flex flex-wrap gap-x-2 font-mono text-xs leading-relaxed text-sage">{ph.meta.split(" · ").map((m, k, all) => <span key={m} className="whitespace-nowrap">{m}{k < all.length - 1 ? " ·" : ""}</span>)}</p>}
                  <ul className="mt-6 border-b border-rule">
                    {ph.items.map((it, k) => (
                      <li key={k} className="flex gap-3 border-t border-rule py-3.5">
                        <TickMark s={it.s} />
                        <div className={`min-w-0 text-[15px] leading-snug ${it.s === "done" ? "text-cream" : it.s === "now" ? "text-cream-hi" : "text-sage"}`}>
                          <span className="sr-only">{TICK_SR[it.s]}</span>
                          {it.t}
                          {it.extra}
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Tick legend for the full page. */
export function Legend() {
  const rows: [Tick, string][] = [["done", "Done"], ["now", "In progress"], ["planned", "Planned"]];
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-[0.2em] text-moss" aria-label="Legend">
      {rows.map(([s, l]) => <li key={s} className="flex items-center gap-2"><TickMark s={s} /><span className="mt-[3px]">{l}</span></li>)}
    </ul>
  );
}
