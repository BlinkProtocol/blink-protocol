"use client";

import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring } from "motion/react";
import { useRef, useState } from "react";
import { Scramble, Tilt } from "./fx";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- hand-drawn isometric art, one per step ---------- */
function ArtSign() {
  return (
    <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden>
      <polygon points="50,110 130,70 200,105 120,145" fill="#efe9d8" stroke="#0e1913" />
      <polygon points="50,110 120,145 120,152 50,117" fill="#b0bdb5" />
      <path d="M78 112 c 12 -14, 20 4, 30 -8 s 14 6, 26 -6 s 10 4, 22 -4" fill="none" stroke="#b8573a" strokeWidth="2.5" strokeLinecap="round" />
      <polygon points="150,40 160,35 128,100 120,104" fill="#de9e76" />
      <polygon points="120,104 128,100 124,110" fill="#0e1913" />
    </svg>
  );
}
function ArtLock() {
  return (
    <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden>
      <polygon points="60,90 120,60 180,90 120,120" fill="#e9e6da" />
      <polygon points="60,90 120,120 120,165 60,135" fill="#b8573a" />
      <polygon points="120,120 180,90 180,135 120,165" fill="#34483c" />
      <path d="M100 78 v-26 a20 13 0 0 1 40 0 v26" fill="none" stroke="#de9e76" strokeWidth="5" />
      <text x="120" y="96" textAnchor="middle" fontFamily="var(--font-serif)" fontSize="13" fill="#22301f">TSLA</text>
    </svg>
  );
}
function ArtCarry() {
  return (
    <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden>
      <path d="M20 150 C 80 150, 90 40, 220 30" fill="none" stroke="#34483c" strokeWidth="14" strokeLinecap="round" />
      <path d="M20 150 C 80 150, 90 40, 220 30" fill="none" stroke="#b0bdb5" strokeWidth="1" strokeDasharray="4 6" />
      <circle r="8" fill="#de9e76">
        <animateMotion dur="1.6s" repeatCount="indefinite" path="M20 150 C 80 150, 90 40, 220 30" />
      </circle>
      <rect x="10" y="140" width="22" height="22" fill="#b8573a" />
      <rect x="210" y="20" width="22" height="22" fill="#e9e6da" />
      <text x="120" y="172" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="9" fill="#93a49a" letterSpacing="2">192-BYTE MESSAGE</text>
    </svg>
  );
}
function ArtMint() {
  return (
    <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden>
      {[0, 1, 2].map((i) => (
        <polygon key={i} transform={`translate(${i * 8} ${-i * 14})`} points="45,125 135,85 195,115 105,155" fill={i === 2 ? "#efe9d8" : "#b0bdb5"} stroke="#0e1913" />
      ))}
      <text x="135" y="98" fontFamily="var(--font-serif)" fontSize="17" fill="#22301f" transform="rotate(-14 135 98) skewX(22)">bTSLA</text>
    </svg>
  );
}
function ArtVault() {
  return (
    <svg viewBox="0 0 240 180" className="h-full w-full" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${i * 28 - 22} ${i * 4 + 20})`}>
          <polygon points={`70,${80 - i * 12} 100,${65 - i * 12} 130,${80 - i * 12} 100,${95 - i * 12}`} fill={i === 3 ? "#de9e76" : "#e9e6da"} />
          <polygon points={`70,${80 - i * 12} 100,${95 - i * 12} 100,130 70,115`} fill="#b8573a" opacity={0.6 + i * 0.1} />
          <polygon points={`100,${95 - i * 12} 130,${80 - i * 12} 130,115 100,130`} fill="#34483c" />
        </g>
      ))}
    </svg>
  );
}

const STEPS = [
  { k: "Sign", where: "Robinhood Chain", t: "You sign once.", d: "Pick a ticker, an amount and a destination chain. One signature on Robinhood Chain starts the whole trip — no second wallet pop-up later.", status: "SIGNATURE RECEIVED", Art: ArtSign },
  { k: "Lock", where: "BlinkLockbox", t: "The official token stays home.", d: "Your TSLA is held one-for-one in BlinkLockbox on Robinhood Chain. It never leaves; every receipt anywhere is backed by it.", status: "LOCKED ≥ OUTSTANDING + IN-FLIGHT", Art: ArtLock },
  { k: "Carry", where: "Chainlink CCIP", t: "A message crosses, not the stock.", d: "Chainlink CCIP carries a single 192-byte instruction to the chain you chose. The tracker shows it in flight.", status: "MESSAGE IN FLIGHT", Art: ArtCarry },
  { k: "Mint", where: "Base", t: "A receipt, clearly labelled.", d: "The Blink adapter mints bTSLA — a Blink receipt, never presented as TSLA itself or as a Robinhood token.", status: "bTSLA MINTED", Art: ArtMint },
  { k: "Vault", where: "BlinkVault → BlinkCreditMarket", t: "Now it works for you.", d: "The receipt is deposited straight into a Blink vault as bvTSLA. Hold it, or borrow USDC in that ticker’s own isolated market.", status: "bvTSLA IN VAULT · READY TO BORROW", Art: ArtVault },
];

/** Pinned scroll story: the section stays put while the five steps play one by one. */
export function Story() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  const [i, setI] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setI(Math.min(STEPS.length - 1, Math.max(0, Math.floor(v * STEPS.length)))));
  const s = STEPS[i];
  const dir = reduce ? 0 : 1;

  return (
    <section id="how" ref={ref} className="relative scroll-mt-16 border-b border-rule" style={{ height: `${STEPS.length * 90 + 60}vh` }}>
      <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col overflow-hidden">
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-6 pt-12 lg:px-20 lg:pt-16">
          <div className="flex items-end justify-between gap-6">
            <h2 className="font-serif text-4xl font-medium tracking-tight text-cream-hi sm:text-5xl">How one click works</h2>
            <div className="hidden font-mono text-xs tracking-widest text-moss sm:block">
              <span className="text-copper">{String(i + 1).padStart(2, "0")}</span> / {String(STEPS.length).padStart(2, "0")}
            </div>
          </div>

          {/* step rail */}
          <div className="relative mt-8 grid grid-cols-5 border-t border-rule">
            <motion.div className="absolute -top-px left-0 h-[2px] w-full origin-left bg-copper" style={{ scaleX: bar }} />
            {STEPS.map((x, n) => (
              <button key={x.k} onClick={() => { const el = ref.current; if (!el) return; const span = el.offsetHeight - window.innerHeight; window.scrollTo({ top: el.offsetTop + span * ((n + 0.5) / STEPS.length), behavior: "smooth" }); }}
                className={`pt-3 text-left text-sm transition-colors duration-500 hover:text-copper ${n <= i ? "text-cream-hi" : "text-moss/50"}`}>
                <span className={`mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle transition-colors ${n === i ? "bg-copper" : n < i ? "bg-cream" : "bg-rule-strong"}`} />
                {x.k}
              </button>
            ))}
          </div>

          <div className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[1fr_1fr]">
            {/* text swaps */}
            <div className="relative min-h-[260px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={s.k}
                  initial={{ opacity: 0, y: 50 * dir, filter: "blur(8px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -40 * dir, filter: "blur(8px)" }}
                  transition={{ duration: 0.55, ease: EASE }}
                >
                  <div className="font-mono text-xs uppercase tracking-[0.2em] text-copper">{s.where}</div>
                  <h3 className="mt-4 max-w-lg font-serif text-4xl leading-[1.05] text-cream-hi sm:text-6xl">{s.t}</h3>
                  <p className="mt-6 max-w-md text-lg leading-relaxed text-sage">{s.d}</p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* art swaps */}
            <Tilt max={12}><div className="relative h-[42vh] max-h-[440px] min-h-[240px] border border-rule bg-forest-2">
              <div className="absolute left-4 top-3 font-mono text-[10px] uppercase tracking-widest text-moss">Illustration</div>
              <AnimatePresence mode="popLayout">
                <motion.div
                  key={s.k}
                  className="absolute inset-0 p-10"
                  initial={{ opacity: 0, scale: 0.8, rotate: -6, clipPath: "circle(0% at 50% 50%)" }}
                  animate={{ opacity: 1, scale: 1, rotate: 0, clipPath: "circle(75% at 50% 50%)" }}
                  exit={{ opacity: 0, scale: 1.1, rotate: 4 }}
                  transition={{ duration: 0.7, ease: EASE }}
                >
                  <s.Art />
                </motion.div>
              </AnimatePresence>
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 border-t border-rule bg-forest/80 px-4 py-3 font-mono text-[11px] tracking-widest text-cream">
                <span className="h-2 w-2 rounded-full bg-copper blinkdot" />
                <Scramble key={s.status} text={s.status} duration={600} />
              </div>
            </div></Tilt>
          </div>

          <div className="pb-6 text-xs text-moss">Keep scrolling, or click a step. Move your cursor over the illustration.</div>
        </div>
      </div>
    </section>
  );
}
