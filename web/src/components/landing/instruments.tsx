"use client";
// 2D instrument sections: balance scale (reserves), collapsing contract stack, route-cap gate.
import { motion, useInView } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useReduced } from "./gate";

/** Balance scale: locked on the heavy side, outstanding + in-flight on the other. Shows the invariant, carries no numbers. */
export function BalanceScale() {
  const reduced = useReduced();
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.4 });
  // beam angle in degrees (negative = locked side, on the left, sits lower); pans follow the beam ends
  const rest = -5;
  const keys = [14, -12, 6, -8, rest];
  const rot = reduced ? rest : seen ? keys : keys[0];
  const dy = (r: number, side: 1 | -1) => side * 150 * Math.sin((r * Math.PI) / 180);
  const pan = (side: 1 | -1, label: string, sub: string, hot: boolean) => (
    <motion.g
      initial={false}
      animate={{ y: reduced ? dy(rest, side) : seen ? keys.map((k) => dy(k, side)) : dy(keys[0], side) }}
      transition={{ duration: 3.2, ease: "easeInOut" }}
    >
      <line x1={200 + side * 150} y1="90" x2={200 + side * 120} y2="190" stroke="#34483c" />
      <line x1={200 + side * 150} y1="90" x2={200 + side * 180} y2="190" stroke="#34483c" />
      <path d={`M ${200 + side * 150 - 50} 190 h 100 l -14 22 h -72 z`} fill={hot ? "#de9e76" : "#2f4539"} />
      <text x={200 + side * 150} y="240" textAnchor="middle" fontSize="13" letterSpacing="2" fontFamily="ui-monospace, monospace" fill={hot ? "#de9e76" : "#e9e6da"}>{label}</text>
      <text x={200 + side * 150} y="258" textAnchor="middle" fontSize="11" fontFamily="ui-monospace, monospace" fill="#93a49a">{sub}</text>
    </motion.g>
  );
  return (
    <svg ref={ref} viewBox="-40 20 480 270" className="w-full max-w-md" role="img" aria-label="Balance scale: locked tokens weigh at least as much as outstanding receipts plus in-flight messages">
      <rect x="194" y="70" width="12" height="190" fill="#2f4539" />
      <rect x="150" y="258" width="100" height="10" fill="#2f4539" />
      <motion.line x1="50" y1="90" x2="350" y2="90" stroke="#e9e6da" strokeWidth="3" style={{ originX: "200px", originY: "90px" }}
        initial={false} animate={{ rotate: rot }} transition={{ duration: 3.2, ease: "easeInOut" }} />
      <circle cx="200" cy="90" r="7" fill="#de9e76" />
      {pan(-1, "LOCKED", "on Robinhood Chain", true)}
      {pan(1, "OUTSTANDING", "+ in-flight", false)}
    </svg>
  );
}

/** Every deployed contract as a tile, collapsing onto its unique address (same deployer + nonce = same address on every chain). */
export function ContractStack({ slots, unique }: { slots: number[]; unique: number }) {
  const reduced = useReduced();
  const ref = useRef<SVGSVGElement>(null);
  const seen = useInView(ref, { once: false, amount: 0.35 });
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    if (reduced) return;
    if (!seen) return;
    const a = setTimeout(() => setCollapsed(true), 900);
    const id = setInterval(() => setCollapsed((c) => !c), 5200);
    return () => { clearTimeout(a); clearInterval(id); };
  }, [seen, reduced]);
  const on = reduced || collapsed;
  const COLS = 20, S = 22, G = 4;
  const UC = 10;
  const ucols = Math.min(UC, unique);
  const urows = Math.ceil(unique / ucols);
  const rows = Math.ceil(slots.length / COLS);
  const W = COLS * (S + G);
  const H = Math.max(rows, urows) * (S + G);
  const ux = (W - ucols * (S + G)) / 2;
  const depth = new Map<number, number>();
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H + 10}`} className="w-full" aria-hidden>
      {slots.map((u, i) => {
        const d = depth.get(u) ?? 0;
        depth.set(u, d + 1);
        const x0 = (i % COLS) * (S + G), y0 = Math.floor(i / COLS) * (S + G);
        const x1 = ux + (u % ucols) * (S + G) + Math.min(d, 4) * 1.2, y1 = Math.floor(u / ucols) * (S + G) - Math.min(d, 4) * 1.2 + 6;
        return (
          <motion.rect
            key={i} width={S} height={S}
            fill={d === 0 ? "#2f4539" : "#13211a"} stroke={d === 0 ? "#de9e76" : "#34483c"} strokeWidth="1"
            initial={false}
            animate={{ x: on ? x1 : x0, y: on ? y1 : y0 }}
            transition={{ duration: reduced ? 0 : 1.1, delay: reduced ? 0 : (on ? i : slots.length - i) * 0.006, ease: [0.65, 0, 0.35, 1] }}
          />
        );
      })}
    </svg>
  );
}

/** Route-cap gate: tokens pass until the daily cap is reached, then the gate closes until the window resets. Numbers are an Example. */
export function CapGate() {
  const reduced = useReduced();
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { amount: 0.3 });
  const [tick, setUsed] = useState(0);
  const used = reduced ? 50 : tick;
  useEffect(() => {
    if (!seen || reduced) return;
    const id = setInterval(() => setUsed((u) => (u >= 60 ? 0 : u + 5)), 520);
    return () => clearInterval(id);
  }, [seen, reduced]);
  const shown = Math.min(used, 50);
  const closed = used >= 50;
  return (
    <div ref={ref}>
      <div className="flex items-baseline justify-between font-mono text-xs">
        <span className="uppercase tracking-[0.18em] text-moss">Route cap <span className="ml-2 border border-rust px-1.5 py-0.5 text-[10px] text-rust">Example</span></span>
        <span className="text-cream-hi">{shown} / 50 per day</span>
      </div>
      <svg viewBox="0 0 400 90" className="mt-4 w-full" aria-hidden>
        <rect x="0" y="40" width="400" height="10" fill="#13211a" stroke="#24342b" />
        <rect x="0" y="40" width={(shown / 50) * 300} height="10" fill={closed ? "#b8573a" : "#de9e76"} />
        <line x1="300" y1="10" x2="300" y2="80" stroke="#34483c" strokeDasharray="3 4" />
        <motion.rect x="296" width="8" height="60" fill={closed ? "#b8573a" : "#e9e6da"} initial={false} animate={{ y: closed ? 15 : -50 }} transition={{ duration: 0.35 }} />
        {!closed && !reduced && [0, 1, 2].map((k) => (
          <motion.circle key={`${used}-${k}`} r="5" cy="45" fill="#f6f3e9" initial={{ cx: 20 + k * 40, opacity: 0 }} animate={{ cx: 380, opacity: [0, 1, 1, 0] }} transition={{ duration: 1.2, delay: k * 0.12 }} />
        ))}
      </svg>
      <p className="mt-2 font-mono text-[11px] text-moss" aria-live="polite">{closed ? "Cap reached: new deposits on this route wait for the next window." : "Deposits pass while the route has room today."}</p>
    </div>
  );
}
