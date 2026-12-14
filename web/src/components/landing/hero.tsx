"use client";
// Hero "The Crossing": 3D scene on capable desktops, a composed SVG elsewhere. Headline + CTAs overlay the scene.
import dynamic from "next/dynamic";
import { useCallback, useRef, useState } from "react";
import { formatUnits, pad, zeroAddress } from "viem";
import { useReadContract } from "wagmi";
import { Providers } from "@/components/providers";
import { senderAbi } from "@/lib/abi";
import { A } from "@/lib/onchain";
import { RH } from "@/lib/wagmi";
import { LIVE } from "@/lib/dests";
import { ETA, LIVE_CHAINS, ROUTE_CAP } from "./data";
import { use3D, useInView, useReduced } from "./gate";

const Crossing3D = dynamic(() => import("./crossing-3d"), { ssr: false });
const CHAINS = LIVE_CHAINS.map((c) => ({ key: c.key, label: c.label, short: c.name }));

/** Live CCIP fee for a TSLA deposit on the chosen route (same quoteDeposit call as /app, amount-independent). */
function FeeValue({ route }: { route: number }) {
  const d = LIVE[route];
  const q = useReadContract({
    address: A.sender, abi: senderAbi, functionName: "quoteDeposit", chainId: RH,
    args: [d.selector, { vault: d.vault, beneficiary: pad(zeroAddress), amount: BigInt(1), minimumShares: BigInt(0), packedFlags: BigInt(0), corrId: pad("0x01") }],
    query: { refetchInterval: 60_000 },
  });
  if (q.data) return <>{Number(formatUnits(q.data[0], 18)).toLocaleString("en-US", { maximumFractionDigits: 6 })} ETH</>;
  return <span className="text-moss">{q.isError ? "Unavailable" : "Reading"}</span>;
}

function Readouts({ route }: { route: number }) {
  const cells: [string, React.ReactNode][] = [
    [`CCIP fee to ${CHAINS[route].label}`, <Providers key="f"><FeeValue route={route} /></Providers>],
    ["ETA", ETA],
    ["Route cap", `${ROUTE_CAP} per ticker`],
    ["Receipt", "1 TSLA = 1 bvTSLA"],
  ];
  return (
    <dl className="grid grid-cols-2 border-t border-rule font-mono text-xs lg:grid-cols-4">
      {cells.map(([k, v], i) => (
        <div key={k} className={`min-w-0 border-rule px-6 py-4 lg:px-8 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
          <dt className="truncate uppercase tracking-[0.16em] text-moss">{k}</dt>
          <dd className="mt-1.5 text-sm text-cream-hi">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Static composition for phones, reduced motion and no-WebGL. Slow SVG motion unless reduced. */
function Fallback({ route, animate }: { route: number; animate: boolean }) {
  const tw = CHAINS.map((c, i) => ({ ...c, x: 520 + (i % 2) * 110 - Math.abs(i - 2.5) * 18, y: 70 + i * 52 }));
  const rail = (t: { x: number; y: number }) => `M 196 196 C 300 40, 420 ${t.y - 40}, ${t.x - 26} ${t.y}`;
  return (
    <svg viewBox="0 0 800 420" className="h-full w-full" aria-hidden preserveAspectRatio="xMidYMid meet">
      {tw.map((t, i) => <path key={t.key} d={rail(t)} fill="none" stroke={i === route ? "#b0bdb5" : "#34483c"} strokeWidth={i === route ? 2 : 1.2} />)}
      {animate && (
        <circle r="7" fill="#f6f3e9" stroke="#de9e76" strokeWidth="3">
          <animateMotion dur="5s" repeatCount="indefinite" path={rail(tw[route])} />
        </circle>
      )}
      <g>
        <rect x="70" y="150" width="130" height="120" fill="#2f4539" />
        <rect x="82" y="160" width="106" height="100" fill="#3a5245" />
        <rect x="105" y="144" width="60" height="4" fill="#0e1913" />
        {[118, 152].map((x) => (
          <g key={x} className={animate ? "blinkeye" : ""}>
            <ellipse cx={x} cy="190" rx="11" ry="14" fill="#f6f3e9" />
            <ellipse cx={x + 2} cy="193" rx="5" ry="6" fill="#0e1913" />
          </g>
        ))}
        <circle cx="135" cy="232" r="13" fill="#de9e76" />
        <text x="135" y="300" textAnchor="middle" fill="#b0bdb5" fontSize="15" fontFamily="ui-monospace, monospace" letterSpacing="2">ROBINHOOD CHAIN</text>
      </g>
      {tw.map((t, i) => (
        <g key={t.key}>
          <rect x={t.x - 20} y={t.y - 4} width="40" height="26" fill="#2f4539" />
          <rect x={t.x - 24} y={t.y - 8} width="48" height="6" fill={i === route ? "#de9e76" : "#3a5245"} />
          <text x={t.x + 34} y={t.y + 14} fill={i === route ? "#de9e76" : "#e9e6da"} fontSize="17" fontFamily="ui-monospace, monospace" letterSpacing="1.5">{t.short.toUpperCase()}</text>
        </g>
      ))}
    </svg>
  );
}

export function Hero() {
  const can3D = use3D();
  const reduced = useReduced();
  const box = useRef<HTMLDivElement>(null);
  const inView = useInView(box, "0px");
  const [focus, setFocus] = useState<number | null>(null);
  const [route, setRoute] = useState(0);
  const pick = useCallback((i: number) => { setFocus((f) => (f === i ? null : i)); setRoute(i); }, []);
  const onLoop = useCallback(() => { if (focus === null) setRoute((r) => (r + 1) % CHAINS.length); }, [focus]);

  return (
    <section className="relative border-b border-rule" aria-labelledby="hero-h">
      <div ref={box} className="relative overflow-hidden lg:h-[min(860px,calc(100svh-64px))] lg:min-h-[640px]">
        {can3D && (
          // below 1024px the scene stacks under the headline; from lg it sits behind it, shifted right
          <div className="absolute inset-x-0 bottom-14 top-auto h-[440px] lg:inset-0 lg:h-auto">
            <Crossing3D chains={CHAINS.map((c) => ({ key: c.key, label: c.short }))} focus={focus} route={route} active={inView} onPick={pick} onLoop={onLoop} />
          </div>
        )}
        <p className="sr-only">
          Illustration: the Robinhood Chain Lockbox, a safe with blinking eyes, takes a TSLA coin. A message capsule travels a curved CCIP rail to one of six destination vaults
          ({CHAINS.map((c) => c.label).join(", ")}), where a bvTSLA receipt rises.
        </p>
        <div className={`pointer-events-none relative z-10 mx-auto max-w-[1440px] px-6 pt-12 lg:px-20 lg:pt-16 ${can3D ? "pb-[470px] lg:pb-0" : ""}`}>
          <div className="max-w-xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-copper">The crossing</p>
            <h1 id="hero-h" className="mt-4 font-serif text-[44px] font-medium leading-[1.02] tracking-[-0.02em] text-cream-hi sm:text-[68px]">
              Bridge your stock tokens <span className="italic text-copper">into multichain vaults.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-cream sm:text-lg">
              Sign once on Robinhood Chain. The token stays in the Lockbox, and a Blink receipt (bTICKER, held as bvTICKER) lands in a vault on the chain you pick, redeemable 1:1.
            </p>
            <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-x-8 gap-y-3 text-[15px] font-medium">
              <a href="/app" className="bg-cream px-5 py-3 text-forest hover:bg-copper">Open the bridge</a>
              <a href="/proof" className="link-u text-cream-hi">See the proof</a>
            </div>
          </div>
        </div>
        {!can3D && (
          <div className="relative mt-6 h-[300px] px-2 md:h-[400px] lg:absolute lg:inset-y-24 lg:left-[36%] lg:right-4 lg:mt-0 lg:h-auto">
            <Fallback route={route} animate={!reduced} />
          </div>
        )}
        <div className="relative z-10 lg:absolute lg:inset-x-0 lg:bottom-0">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-6 pb-5 lg:px-20" role="group" aria-label="Fly to a destination vault">
            <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.2em] text-moss">Route to</span>
            {CHAINS.map((c, i) => (
              <button
                key={c.key}
                onClick={() => pick(i)}
                aria-pressed={focus === i}
                className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] ${i === route ? "border-copper text-copper" : "border-rule-strong text-cream"} ${focus === i ? "bg-forest-2" : "bg-forest/80"} hover:border-copper hover:text-copper`}
              >
                {c.label}
              </button>
            ))}
            {focus !== null && <button onClick={() => setFocus(null)} className="ml-1 px-2 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-moss hover:text-copper">All vaults</button>}
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1440px] lg:px-12"><Readouts route={route} /></div>
    </section>
  );
}
