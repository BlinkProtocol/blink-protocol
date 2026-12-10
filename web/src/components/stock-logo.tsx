/* eslint-disable @next/next/no-img-element */
import { logoOf } from "@/lib/stocks";

/** Company mark on a light disc so dark brand colours stay visible on the forest background. */
// Wordmark-style marks (wide, short) need more room inside the disc to stay legible.
const WIDE = new Set(["AMD", "UBER", "V", "COIN", "AVGO", "SPCX", "RBLX"]);

export function StockLogo({ ticker, size = 28, dim = false }: { ticker: string; size?: number; dim?: boolean }) {
  const k = WIDE.has(ticker) ? 0.8 : 0.6;
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#f4f1e8] ${dim ? "opacity-75" : ""}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <img src={logoOf(ticker)} alt="" width={Math.round(size * k)} height={Math.round(size * k)} style={{ width: size * k, height: size * k }} />
    </span>
  );
}
