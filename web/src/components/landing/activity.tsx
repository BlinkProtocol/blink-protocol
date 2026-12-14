"use client";
// Live activity: the latest real bridges from /api/activity (Lockbox + adapter events). Honest empty/error states.
import { useEffect, useState } from "react";
import { destById } from "@/lib/dests";
import { RH_TX } from "./data";
import { useReduced } from "./gate";

type Item = { kind: string; label: string; chainId: number; hash: string; at: number };
type Row = { text: string; when: string; url: string; key: string };

const RH_IDS = new Set([4663, 46630]);
function ago(at: number) {
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}
const url = (id: number, h: string) => (RH_IDS.has(id) ? RH_TX + h : `${destById(id)?.explorer}/tx/${h}`);

function toRow(a: Item): Row | null {
  const name = destById(a.chainId)?.label ?? "Robinhood Chain";
  let m = /([\d.,]+) bv([A-Z]+)/.exec(a.label);
  if (a.kind === "OneClickCompleted" && m) return { text: `${m[1]} ${m[2]} → ${name}`, when: ago(a.at), url: url(a.chainId, a.hash), key: a.hash };
  m = /([\d.,]+) b([A-Z]+)/.exec(a.label);
  if (a.kind === "RedeemSent" && m) return { text: `${m[1]} b${m[2]} ${name} → Robinhood Chain`, when: ago(a.at), url: url(a.chainId, a.hash), key: a.hash };
  m = /Deposit ([\d.,]+) (t?[A-Z]+)/.exec(a.label);
  if (a.kind === "Locked" && m) return { text: `${m[1]} ${m[2]} locked on Robinhood Chain`, when: ago(a.at), url: url(a.chainId, a.hash), key: a.hash };
  return null;
}

export function ActivityStrip() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState(false);
  const reduced = useReduced();
  useEffect(() => {
    let dead = false;
    const load = () =>
      fetch("/api/activity")
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((j: { items: Item[] }) => { if (!dead) { setRows(j.items.map(toRow).filter((x): x is Row => !!x).slice(0, 8)); setErr(false); } })
        .catch(() => { if (!dead) setErr(true); });
    load();
    const id = setInterval(load, 60_000);
    return () => { dead = true; clearInterval(id); };
  }, []);

  const loop = !!rows && rows.length >= 3 && !reduced;
  const list = rows ?? [];
  return (
    <section aria-label="Latest bridges" className="border-b border-rule">
      <div className="mx-auto flex max-w-[1440px] items-stretch">
        <div className="flex shrink-0 items-center gap-2 border-r border-rule px-6 py-4 lg:pl-20">
          <span className="h-1.5 w-1.5 rounded-full bg-copper blinkdot" aria-hidden />
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-copper">Latest bridges</span>
        </div>
        <div className="relative min-w-0 flex-1 overflow-hidden">
          {rows === null && !err && <p className="px-6 py-4 font-mono text-xs text-moss">Reading on-chain events</p>}
          {err && rows === null && <p className="px-6 py-4 font-mono text-xs text-moss">Activity feed is unavailable right now. Every bridge is on the explorers.</p>}
          {rows && rows.length === 0 && <p className="px-6 py-4 font-mono text-xs text-moss">No bridges in the scanned window yet.</p>}
          {list.length > 0 && (
            <ul className={`flex w-max ${loop ? "marquee" : ""}`}>
              {(loop ? [...list, ...list] : list).map((r, i) => (
                <li key={r.key + i} aria-hidden={i >= list.length} className="flex items-center gap-3 border-r border-rule px-6 py-4 font-mono text-xs whitespace-nowrap">
                  <span className="text-cream-hi">{r.text}</span>
                  <span className="text-moss">· {r.when}</span>
                  <a href={r.url} target="_blank" rel="noreferrer" tabIndex={i >= list.length ? -1 : 0} className="text-copper underline-offset-4 hover:underline">tx</a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
