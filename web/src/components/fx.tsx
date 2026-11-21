"use client";

import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "motion/react";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ------------------------------------------------------------------ */
/* Words — each word rises out of its own mask, slight tilt, staggered */
/* ------------------------------------------------------------------ */
export function Words({ text, accent, delay = 0 }: { text: string; accent?: string; delay?: number }) {
  const reduce = useReducedMotion();
  const words = [
    ...text.split(" ").filter(Boolean).map((w) => ({ w, a: false })),
    ...(accent ? accent.split(" ").filter(Boolean).map((w) => ({ w, a: true })) : []),
  ];
  return (
    <motion.span
      aria-label={[text, accent].filter(Boolean).join(" ")}
      initial={reduce ? false : "hide"}
      whileInView="show"
      viewport={{ once: true, amount: 0.6 }}
      variants={{ show: { transition: { staggerChildren: 0.07, delayChildren: delay } } }}
    >
      {words.map(({ w, a }, i) => (
        <span key={i} aria-hidden>
          <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
            <motion.span
              className={`inline-block origin-bottom-left ${a ? "text-copper" : ""}`}
              variants={{
                hide: { y: "115%", rotate: 8 },
                show: { y: "0%", rotate: 0, transition: { duration: 1, ease: EASE } },
              }}
            >
              {w}
            </motion.span>
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Scramble — text decodes from random glyphs, like a terminal feed     */
/* ------------------------------------------------------------------ */
const GLYPHS = "▚▞▟▙░▒#$%&*+<>/\\=0123456789ABCDEF";
export function Scramble({ text, className = "", duration = 900, delay = 0 }: { text: string; className?: string; duration?: number; delay?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.8 });
  const reduce = useReducedMotion();
  const [out, setOut] = useState(text);

  useEffect(() => {
    if (!inView || reduce) return;
    let raf = 0;
    let start = 0;
    const tick = (t: number) => {
      if (!start) start = t + delay;
      const p = Math.max(0, Math.min(1, (t - start) / duration));
      const shown = Math.floor(p * text.length);
      setOut(
        text
          .split("")
          .map((c, i) => (i < shown || c === " " ? c : GLYPHS[(Math.random() * GLYPHS.length) | 0]))
          .join(""),
      );
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce, text, duration, delay]);

  return (
    <span ref={ref} className={className} aria-label={text}>
      <span aria-hidden>{out}</span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Section — a copper signal runs along the top rule, then content     */
/* resolves out of a blur behind a rising clip.                        */
/* ------------------------------------------------------------------ */
export function Section({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  if (reduce) return <>{children}</>;
  return (
    <motion.div className="relative" initial="hide" whileInView="show" viewport={{ once: true, amount: 0.12 }}>
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-10 h-px w-full origin-left bg-copper"
        variants={{ hide: { scaleX: 0, opacity: 1 }, show: { scaleX: 1, opacity: 0, transition: { scaleX: { duration: 1.1, ease: EASE }, opacity: { delay: 1.1, duration: 0.6 } } } }}
      />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -top-[5px] left-0 z-10 h-[11px] w-[11px] rounded-full bg-copper shadow-[0_0_18px_4px_rgba(222,158,118,.6)]"
        variants={{ hide: { left: "0%", opacity: 0 }, show: { left: ["0%", "calc(100% - 11px)"], opacity: [1, 1, 0], transition: { duration: 1.1, ease: EASE } } }}
      />
      <motion.div
        variants={{
          hide: { clipPath: "inset(0 0 100% 0)", filter: "blur(10px)", y: 60 },
          show: { clipPath: "inset(0 0 0% 0)", filter: "blur(0px)", y: 0, transition: { duration: 1.2, ease: EASE, delay: 0.15 } },
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Blocks — each child is wiped in by a copper shutter, staggered       */
/* ------------------------------------------------------------------ */
export function Blocks({ children, className = "", step = 0.14 }: { children: ReactNode; className?: string; step?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : "hide"}
      whileInView="show"
      viewport={{ once: true, amount: 0.2 }}
      variants={{ show: { transition: { staggerChildren: step, delayChildren: 0.4 } } }}
    >
      {Children.map(children, (c) => (
        <motion.div className="relative h-full overflow-hidden" variants={{ hide: {}, show: {} }}>
          <motion.div
            className="h-full"
            variants={{ hide: { opacity: 0 }, show: { opacity: 1, transition: { delay: 0.45, duration: 0.01 } } }}
          >
            {c}
          </motion.div>
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-copper"
            variants={{ hide: { x: "-101%" }, show: { x: ["-101%", "0%", "0%", "101%"], transition: { duration: 1, times: [0, 0.42, 0.5, 1], ease: "easeInOut" } } }}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Parallax — content drifts against the scroll                         */
/* ------------------------------------------------------------------ */
export function Parallax({ children, speed = 0.25, className = "" }: { children: ReactNode; speed?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["0%", `${speed * 100}%`]);
  const rot = useTransform(scrollYProgress, [0, 1], [0, -4]);
  return (
    <motion.div ref={ref} style={{ y, rotate: rot }} className={className}>
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Tilt — 3D tilt toward the pointer + a moving copper glare           */
/* ------------------------------------------------------------------ */
export function Tilt({ children, className = "", max = 10 }: { children: ReactNode; className?: string; max?: number }) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), { stiffness: 200, damping: 18 });
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), { stiffness: 200, damping: 18 });
  const gx = useTransform(mx, [0, 1], ["0%", "100%"]);
  const gy = useTransform(my, [0, 1], ["0%", "100%"]);
  const glare = useTransform([gx, gy], ([x, y]) => `radial-gradient(400px circle at ${x} ${y}, rgba(222,158,118,.16), transparent 45%)`);
  const [on, setOn] = useState(false);
  return (
    <div style={{ perspective: 900 }} className={className}>
      <motion.div
        className="relative h-full [transform-style:preserve-3d]"
        style={{ rotateX: rx, rotateY: ry }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width);
          my.set((e.clientY - r.top) / r.height);
        }}
        onPointerEnter={() => setOn(true)}
        onPointerLeave={() => { setOn(false); mx.set(0.5); my.set(0.5); }}
      >
        {children}
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 transition-opacity duration-300" style={{ background: glare, opacity: on ? 1 : 0 }} />
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Magnetic — element leans toward the pointer                          */
/* ------------------------------------------------------------------ */
export function Magnetic({ children, strength = 0.35, className = "" }: { children: ReactNode; strength?: number; className?: string }) {
  const x = useSpring(0, { stiffness: 250, damping: 15 });
  const y = useSpring(0, { stiffness: 250, damping: 15 });
  return (
    <motion.span
      className={`inline-block ${className}`}
      style={{ x, y }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Cursor — copper ring that follows the pointer and swells on targets  */
/* ------------------------------------------------------------------ */
export function Cursor() {
  const x = useSpring(-100, { stiffness: 500, damping: 40 });
  const y = useSpring(-100, { stiffness: 500, damping: 40 });
  const [hot, setHot] = useState(false);
  const [down, setDown] = useState(false);
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const sync = () => setFine(mq.matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    sync();
    const mv = (e: PointerEvent) => {
      x.set(e.clientX); y.set(e.clientY);
      setHot(!!(e.target as HTMLElement)?.closest?.("a,button,summary,[data-hot],input,select,label"));
    };
    const d = () => setDown(true), u = () => setDown(false);
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerdown", d);
    window.addEventListener("pointerup", u);
    return () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerdown", d); window.removeEventListener("pointerup", u); };
  }, [x, y]);
  if (!fine) return null;
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] rounded-full border border-copper mix-blend-difference"
      style={{ x, y, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: hot ? 46 : 14, height: hot ? 46 : 14, backgroundColor: down ? "rgba(222,158,118,.9)" : hot ? "rgba(222,158,118,.15)" : "rgba(222,158,118,0)" }}
      transition={{ type: "spring", stiffness: 400, damping: 28 }}
    />
  );
}
