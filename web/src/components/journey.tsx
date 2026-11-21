"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, useState } from "react";

const STAGES = [
  { x: 60, y: 300, t: "In your wallet", d: "Sits idle on Robinhood Chain" },
  { x: 250, y: 265, t: "Locked", d: "Held 1:1 in BlinkLockbox" },
  { x: 440, y: 200, t: "Receipt", d: "bTICKER minted via CCIP" },
  { x: 630, y: 120, t: "In a vault", d: "Auto-deposited as bvTICKER" },
  { x: 820, y: 40, t: "Working", d: "Borrow USDC against it" },
];
const CURVE = "M0 320 C 120 315, 180 290, 250 265 S 380 225, 440 200 S 560 150, 630 120 S 760 60, 900 30";

function Stage({ s, i, p, on, set }: { s: (typeof STAGES)[number]; i: number; p: MotionValue<number>; on: boolean; set: (n: number | null) => void }) {
  const at = 0.06 + (s.x / 900) * 0.86;
  const o = useTransform(p, [at - 0.05, at], [0, 1]);
  const r = useTransform(p, [at - 0.05, at, at + 0.04], [0, i === 4 ? 12 : 9, i === 4 ? 7 : 5]);
  const stem = useTransform(p, [at - 0.05, at], [0, 1]);
  const hot = i >= 3;
  return (
    <g data-hot className="cursor-pointer" onPointerEnter={() => set(i)} onPointerLeave={() => set(null)} onClick={() => set(i)}>
      <circle cx={s.x} cy={s.y} r="30" fill="transparent" />
      <motion.circle cx={s.x} cy={s.y} fill="none" stroke="var(--copper)" animate={{ r: on ? 20 : 0, opacity: on ? 1 : 0 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} />
      <motion.line x1={s.x} x2={s.x} y1={340} y2={s.y + 22} stroke="var(--rule-strong)" style={{ pathLength: stem }} />
      <motion.circle cx={s.x} cy={s.y} r={r} fill={hot ? "var(--copper)" : "var(--cream)"} />
      <motion.text style={{ opacity: o }} x={s.x} y={s.y - 18} textAnchor="middle" fontSize="13" fill="var(--cream-hi)" fontWeight="500">{s.t}</motion.text>
      <motion.text style={{ opacity: o }} x={s.x} y={362} textAnchor="middle" fontSize="11.5" fill={i === 4 ? "var(--copper)" : "var(--moss)"}>{s.d}</motion.text>
    </g>
  );
}

/** Scroll-linked: the curve is drawn as you scroll, milestones light up as it passes them. */
export function JourneyChart() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const len = useTransform(scrollYProgress, [0.02, 0.95], [0, 1]);
  const hot = useTransform(scrollYProgress, [0.7, 0.98], [0, 1]);
  const sig = useTransform(scrollYProgress, [0.2, 0.3], [0, 1]);
  const [hov, setHov] = useState<number | null>(null);
  const tip = ["Your official stock token, untouched.", "One signature locks it 1:1 on Robinhood Chain.", "A 192-byte message mints a labelled receipt.", "The receipt goes straight into a Blink vault.", "Borrow USDC in that ticker’s isolated market."];

  return (
    <div ref={ref} className="mt-14 overflow-x-auto">
      <svg viewBox="0 0 900 380" className="w-full min-w-[760px]" aria-label="Journey: wallet, locked, receipt, vault, working">
        <line x1="0" x2="900" y1="340" y2="340" stroke="var(--rule-strong)" />
        <motion.path d={CURVE} fill="none" stroke="var(--sage)" strokeWidth="1.5" style={{ pathLength: len }} />
        <motion.path d="M630 120 S 760 60, 900 30" fill="none" stroke="var(--copper)" strokeWidth="2.5" style={{ pathLength: hot }} />
        {STAGES.map((s, i) => <Stage key={s.t} s={s} i={i} p={scrollYProgress} on={hov === i} set={setHov} />)}
        {hov !== null && (
          <motion.g key={hov} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} pointerEvents="none">
            <rect x={Math.min(Math.max(STAGES[hov].x - 130, 0), 640)} y={STAGES[hov].y + 30} width="260" height="34" fill="var(--cream)" />
            <text x={Math.min(Math.max(STAGES[hov].x - 130, 0), 640) + 130} y={STAGES[hov].y + 52} textAnchor="middle" fontSize="12" fill="var(--forest)">{tip[hov]}</text>
          </motion.g>
        )}
        <motion.g style={{ opacity: sig }}>
          <line x1="250" x2="250" y1="0" y2="340" stroke="var(--copper)" strokeDasharray="2 4" opacity=".6" />
          <text x="258" y="14" fontSize="11" fill="var(--copper)" fontFamily="var(--font-mono)" letterSpacing="1.5">ONE SIGNATURE HERE</text>
        </motion.g>
      </svg>
    </div>
  );
}
