"use client";
// Network globe + stock coins sections (3D on capable desktops, 2D otherwise). Per-chain counts come from the assets data.
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { StockLogo } from "@/components/stock-logo";
import { COMING } from "@/lib/stocks";
import { LIVE_CHAINS, LIVE_TICKERS, SOON_CHAINS } from "./data";
import { use3D, useInView, useReduced } from "./gate";

const Globe3D = dynamic(() => import("./globe-3d"), { ssr: false });
const Coins3D = dynamic(() => import("./coins-3d"), { ssr: false });

function GlobeFallback({ hot }: { hot: number | null }) {
  const n = LIVE_CHAINS.length;
  const pts = LIVE_CHAINS.map((c, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return { ...c, x: 200 + Math.cos(a) * 150, y: 170 + Math.sin(a) * 105 };
  });
  return (
    <svg viewBox="0 0 400 340" className="h-full w-full" aria-hidden>
      <ellipse cx="200" cy="170" rx="150" ry="105" fill="none" stroke="#34483c" />
      <ellipse cx="200" cy="170" rx="192" ry="140" fill="none" stroke="#24342b" strokeDasharray="3 5" />
      {pts.map((p, i) => <path key={p.key} d={`M200 170 Q ${(200 + p.x) / 2} ${(170 + p.y) / 2 - 40} ${p.x} ${p.y}`} fill="none" stroke={hot === i ? "#de9e76" : "#34483c"} strokeWidth="1.5" />)}
      <circle cx="200" cy="170" r="42" fill="#2f4539" />
      <circle cx="200" cy="170" r="50" fill="none" stroke="#de9e76" />
      {[188, 212].map((x) => <g key={x} className="blinkeye"><ellipse cx={x} cy="162" rx="7" ry="9" fill="#f6f3e9" /><ellipse cx={x + 1} cy="164" rx="3" ry="4" fill="#0e1913" /></g>)}
      {pts.map((p, i) => (
        <g key={p.key}>
          <circle cx={p.x} cy={p.y} r="9" fill={hot === i ? "#de9e76" : "#e9e6da"} />
          <text x={p.x} y={p.y - 15} textAnchor="middle" fontSize="11" fontFamily="ui-monospace, monospace" fill={hot === i ? "#de9e76" : "#e9e6da"}>{p.label.toUpperCase()}</text>
        </g>
      ))}
    </svg>
  );
}

export function Network() {
  const can3D = use3D();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const [hot, setHot] = useState<number | null>(null);
  const shown = hot ?? 0;
  const c = LIVE_CHAINS[shown];
  return (
    <section id="chains" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 pb-16 pt-24 lg:grid-cols-[0.75fr_1.25fr] lg:px-20">
        <div className="lg:pb-8">
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">One home, <span className="italic text-copper">{LIVE_CHAINS.length} live vaults</span></h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream">
            Every bridge starts at the Lockbox on Robinhood Chain. Point at a chain to read what is open there today; the faint ones are on the rail but not live yet.
          </p>
          <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">Selected</p>
          <div className="mt-2 border-t border-rule pt-4" aria-live="polite">
            <div className="font-serif text-3xl text-cream-hi">{c.label}</div>
            <div className="mt-1 font-mono text-sm text-copper">{c.tickers.length} {c.tickers.length === 1 ? "ticker" : "tickers"} live</div>
            <div className="mt-1 font-mono text-xs text-sage">{c.tickers.join(" · ")}</div>
          </div>
          <table className="mt-8 w-full border-t border-rule text-left text-sm">
            <caption className="sr-only">Live chains and the tickers open on each</caption>
            <tbody>
              {LIVE_CHAINS.map((x, i) => (
                <tr key={x.key} onMouseEnter={() => setHot(i)} onMouseLeave={() => setHot(null)} onClick={() => setHot(i)} className={`cursor-default border-b border-rule ${hot === i ? "text-copper" : "text-cream"}`}>
                  <th scope="row" className="py-2.5 font-normal">{x.label}</th>
                  <td className="py-2.5 text-right font-mono text-xs">{x.tickers.length === 1 ? `${x.tickers[0]} only` : `${x.tickers.length} tickers`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 font-mono text-[11px] text-moss">On the rail, not live: {SOON_CHAINS.join(", ")}.</p>
        </div>
        <div ref={box} className="relative h-[380px] sm:h-[500px] lg:-my-8 lg:h-auto lg:min-h-[600px]">
          {can3D ? (
            <Globe3D live={LIVE_CHAINS.map((x) => x.label)} soon={SOON_CHAINS} hot={hot} active={inView} onHot={setHot} />
          ) : (
            <GlobeFallback hot={hot} />
          )}
        </div>
      </div>
    </section>
  );
}

export function Coins() {
  const can3D = use3D();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box);
  const reduced = useReduced();
  const [flip, setFlip] = useState<number | null>(null);
  const tickers = LIVE_TICKERS.map((t) => t.ticker);
  return (
    <section id="stocks" className="scroll-mt-16 border-b border-rule">
      <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">{LIVE_TICKERS.length} stock tokens, <span className="italic text-copper">one receipt each</span></h2>
          <p className="max-w-sm text-sage">Point at a coin to turn it over. The back is what you hold on the other side: a bvTICKER Blink receipt, redeemable 1:1.</p>
        </div>
        <div ref={box} className="mt-12">
          {can3D ? (
            <div className="h-[230px]"><Coins3D tickers={tickers} flipped={flip} active={inView} onFlip={setFlip} /></div>
          ) : (
            <div className="grid grid-cols-3 gap-y-6 sm:grid-cols-6" aria-hidden>
              {LIVE_TICKERS.map((t, i) => (
                <button key={t.ticker} tabIndex={-1} onClick={() => setFlip((f) => (f === i ? null : i))} className="flex flex-col items-center gap-2">
                  {flip === i
                    ? <span className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-2 border-copper bg-forest-2 font-mono text-xs text-copper">bv{t.ticker}</span>
                    : <StockLogo ticker={t.ticker} size={72} />}
                </button>
              ))}
            </div>
          )}
        </div>
        <ul className="mt-6 grid grid-cols-1 border-t border-rule sm:grid-cols-3 lg:grid-cols-6">
          {LIVE_TICKERS.map((t, i) => (
            <li key={t.ticker} onMouseEnter={() => { if (!reduced) setFlip(i); }} onMouseLeave={() => setFlip(null)} className="border-b border-rule py-4 pr-4 lg:border-b-0 lg:text-center">
              <div className={`font-mono text-sm ${flip === i ? "text-copper" : "text-cream-hi"}`}>{t.token} <span className="text-moss">/ bv{t.ticker}</span></div>
              <div className="mt-1 text-xs leading-relaxed text-sage">{t.name}{t.ticker === "ANT" ? " · deposit only" : ""}</div>
              <div className="mt-1 font-mono text-[11px] leading-relaxed text-moss">{t.chains.join(" · ")}</div>
            </li>
          ))}
        </ul>
        <p className="mt-6 font-mono text-[11px] text-moss">{COMING.length} more stock tokens coming.</p>
      </div>
    </section>
  );
}
