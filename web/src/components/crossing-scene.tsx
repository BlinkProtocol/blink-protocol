"use client";
import { useEffect, useState } from "react";
import { motion, useAnimationFrame, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { logoOf } from "@/lib/stocks";

// Cartoon of one crossing, drawn in the site palette. Out: the stock token walks into the
// lockbox on Robinhood Chain, a pigeon carries the CCIP message over, the vault on the
// destination hands back a receipt. Home: the same story reversed.
// The lockbox and the vault blink, which is where the name comes from.

const C = { forest: "#0e1913", forest2: "#13211a", rule: "#24342b", ruleHi: "#34483c", cream: "#e9e6da", creamHi: "#f6f3e9", sage: "#b0bdb5", moss: "#93a49a", copper: "#de9e76", rust: "#b8573a", orange: "#f08030" };

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ground anchors
const CHEST = { x: 250, y: 214 };
const VAULT = { x: 750, y: 214 };
const PERCH_L = { x: 254, y: 112 };
const PERCH_R = { x: 754, y: 116 };
const CTRL = { x: 500, y: 30 };
const bez = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => ({
  x: (1 - k) ** 2 * a.x + 2 * (1 - k) * k * CTRL.x + k * k * b.x,
  y: (1 - k) ** 2 * a.y + 2 * (1 - k) * k * CTRL.y + k * k * b.y,
});

export type Dir = "out" | "home";

export function CrossingScene({ dir, ticker, token, receipt, chain, amount }: { dir: Dir; ticker: string; token: string; receipt: string; chain: string; amount: string }) {
  const reduce = useReducedMotion();
  const LOOP = reduce ? 20000 : 9000;
  const t = useMotionValue(0);
  useAnimationFrame((time) => t.set((time % LOOP) / LOOP));
  const out = dir === "out";
  // phones: crop the outer shore so the two characters fill the width
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(max-width: 640px)");
    const f = () => setNarrow(m.matches);
    f(); m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const XL = narrow ? 168 : 96;
  const XR = narrow ? 832 : 904;

  // phase for the caption under the drawing
  const [phase, setPhase] = useState(0);
  useMotionValueEvent(t, "change", (v) => {
    const p = v < 0.32 ? 0 : v < 0.74 ? 1 : 2;
    if (p !== phase) setPhase(p);
  });

  // walker: the stock token (out) or the receipt ticket (home), entering a box
  const hop = (k: number) => (reduce ? 0 : -Math.abs(Math.sin(k * Math.PI * 5)) * 16);
  const walkX = useTransform(t, (v) => (out ? lerp(XL, CHEST.x - 6, ease(seg(v, 0.03, 0.22))) : lerp(XR, VAULT.x + 6, ease(seg(v, 0.03, 0.22)))));
  const walkY = useTransform(t, (v) => (out ? CHEST.y - 28 : VAULT.y - 18) + hop(seg(v, 0.03, 0.22)) + 34 * ease(seg(v, 0.22, 0.29)));
  const walkS = useTransform(t, (v) => 1 - 0.55 * seg(v, 0.22, 0.29));
  const walkO = useTransform(t, (v) => (v < 0.22 ? seg(v, 0, 0.03) : 1 - seg(v, 0.25, 0.3)));

  // lockbox lid: out = open, shuts after the token drops in. home = shut, pops open at the end.
  const lid = useTransform(t, (v) => (out ? (v < 0.29 || v > 0.94 ? -38 : -38 + 38 * ease(seg(v, 0.29, 0.33))) : v < 0.74 ? 0 : -38 * ease(seg(v, 0.74, 0.78))));
  const lockS = useTransform<number, number>(t, (v) => (out ? (v > 0.32 && v < 0.94 ? 1 : 0) : v < 0.74 ? 1 : 0));
  // vault door swing
  const door = useTransform(t, (v) => {
    const k = out ? seg(v, 0.74, 0.84) : seg(v, 0.22, 0.32);
    return k === 0 || k === 1 ? 0 : -Math.sin(k * Math.PI) * 70;
  });

  // pigeon with the CCIP envelope
  const from = out ? PERCH_L : PERCH_R;
  const to = out ? PERCH_R : PERCH_L;
  const fly = (v: number) => ease(seg(v, 0.34, 0.72));
  const birdX = useTransform(t, (v) => bez(from, to, fly(v)).x);
  const birdY = useTransform(t, (v) => bez(from, to, fly(v)).y + (v < 0.34 && !reduce ? Math.sin(v * 80) * 1.2 : 0));
  const birdO = useTransform(t, (v) => (v > 0.9 ? 1 - seg(v, 0.9, 0.93) : seg(v, 0, 0.04)));
  const wing = useTransform(t, (v) => (v > 0.33 && v < 0.73 && !reduce ? Math.sin(v * 260) * 32 : 8));
  const env = useTransform<number, number>(t, (v) => (v > 0.31 && v < 0.76 ? 1 : 0));

  // what comes out on the far side
  const popX = useTransform(t, (v) => (out ? lerp(VAULT.x + 10, XR - 8, ease(seg(v, 0.8, 0.92))) : lerp(CHEST.x, XL + 8, ease(seg(v, 0.8, 0.92)))));
  const popY = useTransform(t, (v) => {
    const k = seg(v, 0.8, 0.92);
    return (out ? VAULT.y - 18 : CHEST.y - 28) - Math.sin(k * Math.PI) * 46 + (1 - seg(v, 0.78, 0.8)) * 26;
  });
  const popO = useTransform(t, (v) => (v < 0.78 ? 0 : 1 - seg(v, 0.95, 0.99)));
  const plusO = useTransform(t, (v) => (v < 0.9 ? 0 : 1 - seg(v, 0.96, 0.99)));

  const caps = out
    ? [`${token} walks into BlinkLockbox`, "CCIP carries the message", `b${receipt} lands in bv${receipt} on ${chain}`]
    : [`bv${receipt} walks into the vault on ${chain}`, "CCIP carries the message home", `${token} hops out on Robinhood Chain`];

  return (
    <figure className="relative" aria-label={`Illustration: ${caps.join(", then ")}.`}>
      <svg viewBox={narrow ? "120 60 760 240" : "0 30 1000 270"} className="block h-auto w-full select-none" role="img" aria-hidden>
        {/* the gap and its water */}
        <path d="M330 262 C 400 252, 460 270, 520 260 S 620 252, 672 262" fill="none" stroke={C.ruleHi} strokeWidth="2" strokeDasharray="10 10" className={reduce ? "" : "drift"} />
        <path d="M352 280 C 420 272, 470 288, 540 278 S 620 272, 650 280" fill="none" stroke={C.rule} strokeWidth="2" strokeDasharray="6 12" className={reduce ? "" : "drift-slow"} />
        {/* the faint flight line */}
        <path d={`M${PERCH_L.x} ${PERCH_L.y} Q ${CTRL.x} ${CTRL.y} ${PERCH_R.x} ${PERCH_R.y}`} fill="none" stroke={C.ruleHi} strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />

        {/* left shore: Robinhood Chain */}
        <path d="M0 300 L0 226 C 70 206, 250 200, 330 236 L 352 300 Z" fill={C.forest2} />
        <path d="M0 226 C 70 206, 250 200, 330 236" fill="none" stroke={C.ruleHi} strokeWidth="2" />
        <text x={narrow ? CHEST.x : 40} y={narrow ? 290 : 270} textAnchor={narrow ? "middle" : "start"} fontFamily="var(--font-mono)" fontSize="13" letterSpacing="3" fill={C.moss}>ROBINHOOD CHAIN</text>
        {/* right shore: destination */}
        <path d="M1000 300 L1000 226 C 930 206, 750 200, 670 236 L 648 300 Z" fill={C.forest2} />
        <path d="M1000 226 C 930 206, 750 200, 670 236" fill="none" stroke={C.ruleHi} strokeWidth="2" />
        <text x={narrow ? VAULT.x : 960} y={narrow ? 290 : 270} textAnchor={narrow ? "middle" : "end"} fontFamily="var(--font-mono)" fontSize="13" letterSpacing="3" fill={C.moss}>{chain.toUpperCase()}</text>

        {/* lockbox */}
        <g transform={`translate(${CHEST.x} ${CHEST.y})`}>
          <ellipse cx="0" cy="6" rx="50" ry="6" fill={C.forest} />
          <rect x="-44" y="-50" width="88" height="56" rx="6" fill={C.rust} stroke={C.forest} strokeWidth="3" />
          <rect x="-44" y="-50" width="88" height="10" fill={C.copper} opacity=".35" />
          <Eyes cx={0} cy={-26} />
          <path d="M-8 -12 q 8 6 16 0" fill="none" stroke={C.forest} strokeWidth="2.5" strokeLinecap="round" />
          <motion.g style={{ scale: lockS }}>
            <rect x="-9" y="-6" width="18" height="14" rx="2" fill={C.creamHi} stroke={C.forest} strokeWidth="2" />
            <path d="M-5 -6 v-5 a5 5 0 0 1 10 0 v5" fill="none" stroke={C.forest} strokeWidth="2" />
          </motion.g>
          <motion.g style={{ rotate: lid, originX: 0, originY: 1, transformBox: "fill-box" }}>
            <path d="M-46 -50 L46 -50 L46 -60 Q 0 -82 -46 -60 Z" fill={C.copper} stroke={C.forest} strokeWidth="3" strokeLinejoin="round" />
          </motion.g>
          <text x="0" y="30" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="11" letterSpacing="2" fill={C.sage}>LOCKBOX</text>
        </g>

        {/* vault */}
        <g transform={`translate(${VAULT.x} ${VAULT.y})`}>
          <ellipse cx="0" cy="6" rx="58" ry="6" fill={C.forest} />
          <rect x="-50" y="-78" width="100" height="84" rx="8" fill={C.ruleHi} stroke={C.forest} strokeWidth="3" />
          <Eyes cx={0} cy={-60} light />
          <circle cx="0" cy="-22" r="24" fill={C.forest2} stroke={C.forest} strokeWidth="3" />
          <motion.g style={{ rotate: door, originX: 0, originY: 0.5, transformBox: "fill-box" }}>
            <circle cx="0" cy="-22" r="22" fill={C.cream} stroke={C.forest} strokeWidth="3" />
            <circle cx="0" cy="-22" r="6" fill={C.copper} stroke={C.forest} strokeWidth="2" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <line key={a} x1="0" y1="-22" x2={Math.cos((a * Math.PI) / 180) * 15} y2={-22 + Math.sin((a * Math.PI) / 180) * 15} stroke={C.forest} strokeWidth="2" />
            ))}
          </motion.g>
          <text x="0" y="30" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="11" letterSpacing="2" fill={C.sage}>VAULT</text>
        </g>

        {/* walker going in */}
        <motion.g style={{ x: walkX, y: walkY, scale: walkS, opacity: walkO }}>{out ? <Coin ticker={ticker} walking={!reduce} /> : <Ticket label={`bv${receipt}`} />}</motion.g>

        {/* pigeon */}
        <motion.g style={{ x: birdX, y: birdY, opacity: birdO }}>
          <g transform={out ? "" : "scale(-1 1)"}>
            <Pigeon wing={wing} env={env} />
          </g>
        </motion.g>

        {/* what comes out */}
        <motion.g style={{ x: popX, y: popY, opacity: popO }}>{out ? <Ticket label={`bv${receipt}`} /> : <Coin ticker={ticker} walking={false} />}</motion.g>
        <motion.text style={{ opacity: plusO }} x={out ? XR - 8 : XL + 8} y={out ? 150 : 140} textAnchor="middle" fontFamily="var(--font-serif)" fontSize="22" fill={C.copper}>
          +{amount || "0"} {out ? `bv${receipt}` : token}
        </motion.text>
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-6 gap-y-1 font-mono text-xs tracking-[0.04em] ">
        {caps.map((c, i) => (
          <span key={c} className={i === phase ? "text-copper" : "text-moss"}>
            {i + 1} · {c}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

function Eyes({ cx, cy, light = false }: { cx: number; cy: number; light?: boolean }) {
  return (
    <g className="blinkeye">
      {[-14, 14].map((dx) => (
        <g key={dx}>
          <ellipse cx={cx + dx} cy={cy} rx="8" ry="9" fill={light ? C.cream : C.creamHi} stroke={C.forest} strokeWidth="2" />
          <circle cx={cx + dx + 2} cy={cy + 1} r="3.6" fill={C.forest} />
        </g>
      ))}
    </g>
  );
}

function Coin({ ticker, walking }: { ticker: string; walking: boolean }) {
  return (
    <g>
      <g className={walking ? "legs" : ""}>
        <line x1="-8" y1="22" x2="-11" y2="34" stroke={C.forest} strokeWidth="4" strokeLinecap="round" />
        <line x1="8" y1="22" x2="11" y2="34" stroke={C.forest} strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle r="26" fill="#f4f1e8" stroke={C.forest} strokeWidth="3" />
      <image href={logoOf(ticker)} x="-14" y="-14" width="28" height="28" />
    </g>
  );
}

function Ticket({ label }: { label: string }) {
  return (
    <g>
      <path d="M-40 -18 H40 V-6 a6 6 0 0 0 0 12 V18 H-40 V6 a6 6 0 0 0 0 -12 Z" fill={C.creamHi} stroke={C.forest} strokeWidth="3" strokeLinejoin="round" />
      <line x1="-24" y1="-18" x2="-24" y2="18" stroke={C.copper} strokeWidth="3" strokeDasharray="3 3" />
      <text x="8" y="5" textAnchor="middle" fontFamily="var(--font-serif)" fontSize="15" fill={C.forest}>{label}</text>
    </g>
  );
}

function Pigeon({ wing, env }: { wing: MotionValue<number>; env: MotionValue<number> }) {
  return (
    <g>
      {/* envelope in its feet */}
      <motion.g style={{ opacity: env }}>
        <line x1="-2" y1="10" x2="-2" y2="20" stroke={C.copper} strokeWidth="2" />
        <rect x="-16" y="20" width="28" height="19" rx="2" fill={C.creamHi} stroke={C.forest} strokeWidth="2" />
        <path d="M-16 21 L-2 31 L12 21" fill="none" stroke={C.forest} strokeWidth="2" />
        <circle cx="-2" cy="31" r="3" fill={C.rust} />
      </motion.g>
      <path d="M-30 2 L-16 -4 L-16 8 Z" fill={C.sage} stroke={C.forest} strokeWidth="2" strokeLinejoin="round" />
      <ellipse cx="0" cy="2" rx="20" ry="13" fill={C.cream} stroke={C.forest} strokeWidth="2.5" />
      <circle cx="16" cy="-10" r="10" fill={C.cream} stroke={C.forest} strokeWidth="2.5" />
      <circle cx="19" cy="-12" r="2.4" fill={C.forest} />
      <path d="M25 -9 L34 -6 L25 -4 Z" fill={C.orange} stroke={C.forest} strokeWidth="1.5" strokeLinejoin="round" />
      <motion.g style={{ rotate: wing, originX: 1, originY: 1, transformBox: "fill-box" }}>
        <path d="M-2 -2 C -10 -26, -28 -30, -34 -24 C -24 -16, -14 -8, -2 -2 Z" fill={C.sage} stroke={C.forest} strokeWidth="2.5" strokeLinejoin="round" />
      </motion.g>
    </g>
  );
}
