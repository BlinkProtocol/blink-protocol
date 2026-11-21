"use client";

import { useEffect, useRef, useState } from "react";

const TAPE =
  "TSLA 12.00 · AAPL 4.50 · NVDA 8.00 · MSFT 2.25 · AMZN 6.00 · META 1.75 · GOOGL 3.00 · AMD 10.00 · NFLX 0.80 · PLTR 40.00 · COIN 2.00 · HOOD 25.00 · SPY 1.10 · QQQ 0.90 · ";

/**
 * Hero illustration: a ticker tape unrolls from a lockbox on Robinhood Chain,
 * a single flash travels along it, and a receipt certificate lands in the vault.
 * Hand-drawn in SVG — no stock art.
 */
export function Ribbon() {
  const [off, setOff] = useState(0);
  const st = useRef({ off: 0, v: 1, drag: false, lx: 0, auto: 1 });
  const [lid, setLid] = useState(false);
  const [flip, setFlip] = useState(false);
  const [bursts, setBursts] = useState<number[]>([]);
  useEffect(() => {
    st.current.auto = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1;
    let raf = 0;
    const tick = () => {
      const s = st.current;
      if (!s.drag) s.v += (s.auto - s.v) * 0.03; // friction back to cruise speed
      s.off = (((s.off + s.v) % 1000) + 1000) % 1000;
      setOff(s.off);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const down = (e: React.PointerEvent<SVGSVGElement>) => { st.current.drag = true; st.current.lx = e.clientX; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const s = st.current; if (!s.drag) return;
    const dx = s.lx - e.clientX; s.lx = e.clientX; s.v = dx * 1.2;
  };
  const up = () => { st.current.drag = false; };
  const send = () => { setLid(true); setBursts((b) => [...b.slice(-5), Date.now()]); setTimeout(() => setLid(false), 500); };

  const path = "M40 520 C 180 470, 220 330, 360 330 S 520 420, 600 300 S 700 120, 860 110";

  return (
    <svg viewBox="0 0 900 640" className="h-full w-full cursor-grab touch-pan-y select-none active:cursor-grabbing" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label="Ticker tape carrying a stock token from Robinhood Chain to a Blink vault">
      <defs>
        <path id="tape" d={path} />
        <pattern id="paper" width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#efe9d8" />
          <circle cx="1" cy="1" r=".6" fill="#d9cfb6" />
        </pattern>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#34483c" strokeWidth="1.2" />
        </pattern>
      </defs>

      {/* tape body: thick paper band with edges */}
      <use href="#tape" stroke="#1b2a21" strokeWidth="58" fill="none" transform="translate(6 10)" />
      <use href="#tape" stroke="url(#paper)" strokeWidth="52" fill="none" />
      <use href="#tape" stroke="#b8573a" strokeWidth="52" fill="none" strokeDasharray="2 62" opacity=".55" />
      <path d={path} stroke="#8d7c5d" strokeWidth="1" fill="none" transform="translate(0 -26)" opacity=".7" />
      <path d={path} stroke="#8d7c5d" strokeWidth="1" fill="none" transform="translate(0 26)" opacity=".7" />

      {/* scrolling tickers on the tape */}
      <text fontFamily="var(--font-serif)" fontSize="19" fill="#22301f" dy="6" letterSpacing=".5">
        <textPath href="#tape" startOffset={-off}>{TAPE.repeat(6)}</textPath>
      </text>

      {/* the flash travelling on the rail */}
      <circle r="9" fill="#de9e76" className="blinkdot">
        <animateMotion dur="5s" repeatCount="indefinite" path={path} />
      </circle>
      <circle r="22" fill="none" stroke="#de9e76" strokeOpacity=".35">
        <animateMotion dur="5s" repeatCount="indefinite" path={path} />
      </circle>

      {bursts.map((id) => (
        <circle key={id} r="12" fill="#f6f3e9">
          <animateMotion dur="1.1s" repeatCount="1" fill="freeze" path={path} begin="0s" />
          <animate attributeName="opacity" values="1;1;0" dur="1.1s" fill="freeze" />
        </circle>
      ))}

      {/* Lockbox on Robinhood Chain (isometric) — click to send a flash */}
      <g transform="translate(-6 470)" data-hot onClick={send} onPointerDown={(e) => e.stopPropagation()} className="cursor-pointer">
        <title>Click to send</title>
        <polygon points="40,40 110,0 180,40 110,80" fill="#e9e6da" style={{ transform: lid ? "translateY(-18px)" : "none", transition: "transform .25s cubic-bezier(.22,1,.36,1)" }} />
        <polygon points="40,40 110,80 110,150 40,110" fill="#b8573a" />
        <polygon points="110,80 180,40 180,110 110,150" fill="url(#hatch)" stroke="#e9e6da" strokeWidth="1" />
        <polygon points="110,80 180,40 180,110 110,150" fill="#13211a" opacity=".5" />
        <rect x="64" y="70" width="22" height="26" rx="3" fill="#0e1913" transform="skewY(30) translate(0 -40)" />
      </g>
      <text x="12" y="632" fontFamily="var(--font-mono)" fontSize="11" fill="#93a49a" letterSpacing="2">LOCKED · ROBINHOOD CHAIN — CLICK · DRAG THE TAPE</text>

      {/* Receipt certificate landing in the vault */}
      <g transform="translate(700 40) rotate(-6)" data-hot onClick={() => setFlip((f) => !f)} onPointerDown={(e) => e.stopPropagation()} className="cursor-pointer">
       <g style={{ transformOrigin: "85px 56px", transformBox: "view-box", transform: flip ? "scaleX(-1)" : "none", transition: "transform .5s cubic-bezier(.22,1,.36,1)" }}>
        <rect x="0" y="0" width="170" height="112" fill="url(#paper)" stroke="#8d7c5d" />
        <rect x="8" y="8" width="154" height="96" fill="none" stroke="#b8573a" strokeDasharray="3 3" />
        <text x="85" y="40" textAnchor="middle" fontFamily="var(--font-serif)" fontSize="26" fill="#22301f">bvTSLA</text>
        <text x="85" y="62" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="8.5" fill="#6b5d43" letterSpacing="1.5">VAULT RECEIPT · NOT TSLA</text>
        <line x1="30" y1="76" x2="140" y2="76" stroke="#8d7c5d" />
        <text x="85" y="92" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="8.5" fill="#6b5d43" letterSpacing="1.5">BASE · BLINK VAULT</text>
       </g>
       {flip && (
         <g>
           <rect x="0" y="0" width="170" height="112" fill="#13211a" stroke="#de9e76" />
           <text x="85" y="32" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="9" fill="#de9e76" letterSpacing="1.5">BACKED 1:1 BY</text>
           <text x="85" y="58" textAnchor="middle" fontFamily="var(--font-serif)" fontSize="20" fill="#f6f3e9">TSLA in lockbox</text>
           <text x="85" y="84" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="8" fill="#93a49a" letterSpacing="1.5">ROBINHOOD CHAIN · EXAMPLE</text>
         </g>
       )}
      </g>
      <text x="888" y="190" textAnchor="end" fontFamily="var(--font-mono)" fontSize="11" fill="#93a49a" letterSpacing="2">MINTED · DESTINATION</text>
    </svg>
  );
}
