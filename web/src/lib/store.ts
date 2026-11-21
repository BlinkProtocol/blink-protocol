"use client";
import { useSyncExternalStore } from "react";

export type Ticker = { s: string; name: string; px: number; borrow: boolean; ltv: number; liq: number };
export const TICKERS: Ticker[] = [
  { s: "TSLA", name: "Tesla", px: 250, borrow: true, ltv: 0.5, liq: 0.8 },
  { s: "NVDA", name: "NVIDIA", px: 120, borrow: true, ltv: 0.5, liq: 0.8 },
  { s: "AAPL", name: "Apple", px: 190, borrow: true, ltv: 0.55, liq: 0.82 },
  { s: "MSFT", name: "Microsoft", px: 410, borrow: true, ltv: 0.55, liq: 0.82 },
  { s: "SPY", name: "SPDR S&P 500", px: 520, borrow: true, ltv: 0.6, liq: 0.85 },
  { s: "AMZN", name: "Amazon", px: 180, borrow: false, ltv: 0, liq: 0 },
  { s: "META", name: "Meta", px: 470, borrow: false, ltv: 0, liq: 0 },
];
export const tk = (s: string) => TICKERS.find((t) => t.s === s)!;

export type Position = { id: string; t: string; chain: string; amt: number; debt: number; at: number };
export type Activity = { id: string; kind: "deposit" | "borrow" | "repay" | "withdraw"; t: string; chain: string; v: number; at: number };
type State = { wallet: string | null; positions: Position[]; activity: Activity[] };

const KEY = "blink-demo-v1";
const EMPTY: State = { wallet: null, positions: [], activity: [] };
let state: State = EMPTY;
let loaded = false;
const subs = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const r = localStorage.getItem(KEY); if (r) state = JSON.parse(r); } catch {}
}
function set(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  subs.forEach((f) => f());
}
const id = () => Math.random().toString(36).slice(2, 9);

export function useBlink() {
  return useSyncExternalStore(
    (f) => { load(); subs.add(f); return () => subs.delete(f); },
    () => { load(); return state; },
    () => EMPTY,
  );
}

export const actions = {
  connect: () => set((s) => ({ ...s, wallet: "0x7a3f…c41e" })),
  disconnect: () => set((s) => ({ ...s, wallet: null })),
  reset: () => set(() => EMPTY),
  deposit(t: string, chain: string, amt: number) {
    set((s) => {
      const ex = s.positions.find((p) => p.t === t && p.chain === chain);
      const positions = ex
        ? s.positions.map((p) => (p === ex ? { ...p, amt: p.amt + amt } : p))
        : [...s.positions, { id: id(), t, chain, amt, debt: 0, at: Date.now() }];
      return { ...s, positions, activity: [{ id: id(), kind: "deposit", t, chain, v: amt, at: Date.now() }, ...s.activity] };
    });
  },
  borrow(pid: string, usd: number) {
    set((s) => {
      const p = s.positions.find((x) => x.id === pid)!;
      return { ...s, positions: s.positions.map((x) => (x.id === pid ? { ...x, debt: x.debt + usd } : x)), activity: [{ id: id(), kind: "borrow", t: p.t, chain: p.chain, v: usd, at: Date.now() }, ...s.activity] };
    });
  },
  repay(pid: string, usd: number) {
    set((s) => {
      const p = s.positions.find((x) => x.id === pid)!;
      const v = Math.min(usd, p.debt);
      return { ...s, positions: s.positions.map((x) => (x.id === pid ? { ...x, debt: x.debt - v } : x)), activity: [{ id: id(), kind: "repay", t: p.t, chain: p.chain, v, at: Date.now() }, ...s.activity] };
    });
  },
  withdraw(pid: string) {
    set((s) => {
      const p = s.positions.find((x) => x.id === pid)!;
      if (p.debt > 0) return s;
      return { ...s, positions: s.positions.filter((x) => x.id !== pid), activity: [{ id: id(), kind: "withdraw", t: p.t, chain: p.chain, v: p.amt, at: Date.now() }, ...s.activity] };
    });
  },
};

export function metrics(p: Position) {
  const t = tk(p.t);
  const value = p.amt * t.px;
  const max = value * t.ltv;
  const health = p.debt > 0 ? (value * t.liq) / p.debt : Infinity;
  return { value, max, room: Math.max(0, max - p.debt), health };
}
export const usd = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
