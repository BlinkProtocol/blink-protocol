"use client";

import { useEffect, useRef } from "react";

/** Field of fine contour lines that drift slowly — the backdrop of the hero. */
export function Waves({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const m = { x: -999, y: -999, tx: -999, ty: -999 };
    const move = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect();
      m.tx = e.clientX - r.left; m.ty = e.clientY - r.top;
      if (m.x < -900) { m.x = m.tx; m.y = m.ty; }
    };
    window.addEventListener("pointermove", move);

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      m.x += (m.tx - m.x) * 0.08; m.y += (m.ty - m.y) * 0.08;
      const lines = 64;
      for (let i = 0; i < lines; i++) {
        const p = i / lines;
        const copper = i % 9 === 4;
        ctx.strokeStyle = copper ? "rgba(222,158,118,0.32)" : "rgba(176,189,181,0.16)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const nx = x / w;
          // two bands of lines: top-right swell and bottom-left swell
          const band = Math.exp(-Math.pow((nx - 0.78) * 2.2, 2)) * 0.55 + Math.exp(-Math.pow((nx - 0.12) * 2.6, 2)) * 0.45;
          const y =
            h * (0.12 + p * 0.8) +
            Math.sin(nx * 6 + (reduce ? 0 : t) * 0.00025 + p * 3) * 26 * band +
            Math.sin(nx * 13 - (reduce ? 0 : t) * 0.0004 + p * 7) * 8 * band +
            (nx - 0.5) * (p - 0.5) * 90;
          const dx = x - m.x, dy0 = y - m.y;
          const f = Math.exp(-(dx * dx + dy0 * dy0) / 9000);
          const yy = y + Math.sign(dy0 || 1) * f * 34;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); window.removeEventListener("pointermove", move); };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)] ${className}`}
    />
  );
}
