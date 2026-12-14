"use client";
// "One signature, four stations": one object travels the line and morphs coin -> capsule -> receipt -> vault ticket, driven by scroll.
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";
import { useReduced } from "./gate";

const STATIONS = [
  { k: "Lock", d: "Your TSLA goes into the Lockbox on Robinhood Chain. One signature starts the whole trip." },
  { k: "Carry", d: "A 256-byte CCIP message carries the deposit to the chain you picked." },
  { k: "Mint", d: "The destination adapter mints bTSLA 1:1, a Blink receipt for the locked token." },
  { k: "Vault", d: "The receipt goes straight into the vault and you hold bvTSLA, redeemable home 1:1." },
];

/** The four shapes of the traveller, cross-faded by station. */
function Shape({ i, p }: { i: number; p: MotionValue<number> }) {
  const c = i / 3;
  const o = useTransform(p, [c - 0.2, c - 0.08, c + 0.08, c + 0.2], [0, 1, 1, 0]);
  const s = useTransform(p, [c - 0.2, c, c + 0.2], [0.6, 1, 0.6]);
  const r = useTransform(p, [c - 0.2, c + 0.2], [-30, 30]);
  return (
    <motion.g style={{ opacity: o, scale: s, rotate: r }}>
      {i === 0 && (<><circle r="34" fill="#c98a63" /><circle r="27" fill="#f4f1e8" /><text y="5" textAnchor="middle" fontSize="15" fontFamily="ui-monospace, monospace" fill="#0e1913">TSLA</text></>)}
      {i === 1 && (<><rect x="-46" y="-20" width="92" height="40" rx="20" fill="#f6f3e9" /><rect x="-6" y="-20" width="12" height="40" fill="#de9e76" /></>)}
      {i === 2 && (<><rect x="-44" y="-28" width="88" height="56" fill="#f6f3e9" /><path d="M-44 28 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l8 6 l8 -6" fill="none" stroke="#0e1913" strokeWidth="2" /><text y="2" textAnchor="middle" fontSize="15" fontFamily="ui-monospace, monospace" fill="#0e1913">bTSLA</text></>)}
      {i === 3 && (<><rect x="-50" y="-30" width="100" height="60" fill="#13211a" stroke="#de9e76" strokeWidth="2" /><circle cx="-50" r="9" fill="#0e1913" /><circle cx="50" r="9" fill="#0e1913" /><text y="5" textAnchor="middle" fontSize="16" fontFamily="ui-monospace, monospace" fill="#de9e76">bvTSLA</text></>)}
    </motion.g>
  );
}

function Line({ p }: { p: MotionValue<number> }) {
  const x = useTransform(p, [0, 1], [90, 910]);
  const y = useTransform(p, [0, 0.33, 0.66, 1], [120, 90, 120, 120]);
  return (
    <svg viewBox="0 0 1000 220" className="w-full" aria-hidden>
      <line x1="90" y1="120" x2="910" y2="120" stroke="#34483c" strokeWidth="2" />
      <motion.line x1="90" y1="120" x2="910" y2="120" stroke="#de9e76" strokeWidth="2" style={{ pathLength: p }} />
      {STATIONS.map((s, i) => (
        <g key={s.k} transform={`translate(${90 + i * (820 / 3)} 120)`}>
          <rect x="-7" y="-7" width="14" height="14" fill="#0e1913" stroke="#93a49a" strokeWidth="1.5" />
          <text y="62" textAnchor="middle" fontSize="13" letterSpacing="3" fontFamily="ui-monospace, monospace" fill="#93a49a">{`0${i + 1} ${s.k.toUpperCase()}`}</text>
        </g>
      ))}
      <motion.g style={{ x, y }}>
        {[0, 1, 2, 3].map((i) => <Shape key={i} i={i} p={p} />)}
      </motion.g>
    </svg>
  );
}

export function Stations() {
  const reduced = useReduced();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.4 });
  const [at, setAt] = useState(0);
  useMotionValueEvent(p, "change", (v) => setAt(Math.min(3, Math.max(0, Math.round(v * 3)))));

  const head = (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">One signature, <span className="italic text-copper">four stations</span></h2>
      <p className="max-w-sm text-sage">You sign once on Robinhood Chain. Everything after that runs on its own and shows up in one tracker.</p>
    </div>
  );
  const list = (
    <ol className="mt-10 grid gap-x-10 border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
      {STATIONS.map((s, i) => (
        <li key={s.k} className={`border-b border-rule py-5 lg:border-b-0 ${!reduced && i !== at ? "text-moss" : ""}`}>
          <div className={`font-mono text-[11px] uppercase tracking-[0.2em] ${reduced || i === at ? "text-copper" : "text-moss"}`}>{`0${i + 1}`} {s.k}</div>
          <p className={`mt-2 text-sm leading-relaxed ${reduced || i === at ? "text-cream" : "text-moss"}`}>{s.d}</p>
        </li>
      ))}
    </ol>
  );

  if (reduced) {
    return (
      <section id="how" className="scroll-mt-16 border-b border-rule">
        <div className="mx-auto max-w-[1440px] px-6 py-24 lg:px-20">{head}{list}</div>
      </section>
    );
  }
  return (
    <section id="how" className="scroll-mt-16 border-b border-rule">
      <div ref={ref} className="relative h-[260vh]">
        <div className="sticky top-16 flex min-h-[calc(100svh-64px)] flex-col justify-center">
          <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-20">
            {head}
            <div className="mt-10"><Line p={p} /></div>
            {list}
          </div>
        </div>
      </div>
    </section>
  );
}
