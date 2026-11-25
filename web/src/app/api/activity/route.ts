// On-chain activity for Blink, read from both chains' Blockscout APIs (public RPCs cap eth_getLogs ranges).
// GET /api/activity?user=0x...  -> events of the Blink contracts touching that user, newest first.
// GET /api/activity             -> latest protocol events (all users).
import { connection } from "next/server";

const RH_EXPLORER = process.env.RH_EXPLORER_API || "https://explorer.testnet.chain.robinhood.com";
const BASE_EXPLORER = "https://base-sepolia.blockscout.com";

const SOURCES = [
  { chainId: 46630, api: RH_EXPLORER, address: "0x9E70c6E56FbFe9B2a3497EBa0b2f24265aBd1e8e" }, // BlinkLockbox
  { chainId: 46630, api: RH_EXPLORER, address: "0xE5750Aa2a0Aa3a54C28f327f80250DC3cF1a0d24" }, // BlinkSender (MessageSent: corrId -> messageId)
  { chainId: 84532, api: BASE_EXPLORER, address: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5" }, // BlinkAdapter
  { chainId: 84532, api: BASE_EXPLORER, address: "0xccEbB599a233636158327d7338E81a8eFD3267a0" }, // BlinkCreditMarket TSLA
];

// event -> which param identifies the user, and how to describe it
// ref links the two legs of one cross-chain flow: corrId for deposits, messageId for redeems.
const KINDS: Record<string, { user: string; label: (p: Record<string, string>) => string; msg?: string; ref?: string }> = {
  Locked: { user: "user", label: (p) => `Deposit ${tok(p.amount)} TSLA · locked`, ref: "corrId" },
  Released: { user: "to", label: (p) => `${tok(p.amount)} TSLA released to wallet`, msg: "messageId", ref: "messageId" },
  ReleaseQueued: { user: "to", label: (p) => `${tok(p.amount)} TSLA release queued · issuer pause`, msg: "messageId" },
  OneClickCompleted: { user: "beneficiary", label: (p) => `Delivered on Base · ${shares(p.shares)} bvTSLA`, msg: "messageId", ref: "corrId" },
  RedeemSent: { user: "user", label: (p) => `Redeem ${tok(p.amount)} bTSLA · sent home`, msg: "messageId", ref: "messageId" },
  MessageRefunded: { user: "to", label: (p) => `Refund ${tok(p.amount)} TSLA sent home`, msg: "messageId" },
  CollateralDeposited: { user: "user", label: (p) => `Posted ${shares(p.shares)} bvTSLA as collateral` },
  CollateralWithdrawn: { user: "user", label: (p) => `Withdrew ${shares(p.shares)} bvTSLA collateral` },
  Borrowed: { user: "user", label: (p) => `Borrowed ${usdc(p.usdc)} USDC` },
  Repaid: { user: "user", label: (p) => `Repaid ${usdc(p.usdc)} USDC` },
  Liquidated: { user: "user", label: (p) => `Liquidated · ${usdc(p.repayUsdc)} USDC repaid` },
  Supplied: { user: "lender", label: (p) => `Supplied ${usdc(p.usdc)} USDC to the market` },
  Withdrawn: { user: "lender", label: (p) => `Withdrew ${usdc(p.usdc)} USDC from the market` },
};
const n = (v: string, d: number, p = 4) => (Number(BigInt(v) / BigInt(10) ** BigInt(Math.max(0, d - 6))) / 1e6).toLocaleString("en-US", { maximumFractionDigits: p });
const tok = (v: string) => n(v, 18);
const shares = (v: string) => n(v, 21);
const usdc = (v: string) => n(v, 6, 2);

// keccak256("MessageSent(bytes32,bytes32,uint64)"): BlinkSender is Sourcify-verified, Blockscout may not decode it.
const MESSAGE_SENT = "0x19a41b19b98510815448058af4b5b09c98c80f5a56e42924669c2181731853a4";
type Log = { transaction_hash: string; block_number: number; block_timestamp?: string; index: number; topics: (string | null)[]; decoded?: { method_call: string; parameters: { name: string; value: string }[] } };
export type ActivityItem = { kind: string; label: string; chainId: number; hash: string; msg?: string; ref?: string; at: number; user: string; status?: "in-flight" | "done" };
type Raw = ActivityItem & { sent?: { corrId: string; messageId: string } };

async function pull(s: (typeof SOURCES)[number]): Promise<Raw[]> {
  const r = await fetch(`${s.api}/api/v2/addresses/${s.address}/logs`, { signal: AbortSignal.timeout(15_000), headers: { accept: "application/json" } });
  if (!r.ok) throw new Error(`${s.chainId} ${r.status}`);
  const j = (await r.json()) as { items: Log[] };
  const out: Raw[] = [];
  for (const l of j.items) {
    const name = l.decoded?.method_call.split("(")[0];
    if (l.topics[0] === MESSAGE_SENT && l.topics[1] && l.topics[2]) {
      out.push({ kind: "MessageSent", label: "", chainId: s.chainId, hash: l.transaction_hash, at: 0, user: "", sent: { corrId: l.topics[2], messageId: l.topics[1] } });
      continue;
    }
    const k = name && KINDS[name];
    if (!k || !l.decoded) continue;
    const p = Object.fromEntries(l.decoded.parameters.map((x) => [x.name, x.value]));
    out.push({ kind: name, label: k.label(p), chainId: s.chainId, hash: l.transaction_hash, msg: k.msg ? p[k.msg] : undefined, ref: k.ref ? p[k.ref] : undefined, at: l.block_timestamp ? Date.parse(l.block_timestamp) : 0, user: (p[k.user] || "").toLowerCase() });
  }
  return out;
}

export async function GET(req: Request) {
  await connection();
  const user = new URL(req.url).searchParams.get("user")?.toLowerCase();
  if (user && !/^0x[0-9a-f]{40}$/.test(user)) return Response.json({ error: "bad user" }, { status: 400 });
  const res = await Promise.allSettled(SOURCES.map(pull));
  const all = res.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const msgOf = new Map(all.filter((x) => x.sent).map((x) => [x.sent!.corrId, x.sent!.messageId]));
  const landed = new Set(all.filter((x) => x.kind === "OneClickCompleted" || x.kind === "Released" || x.kind === "ReleaseQueued").map((x) => x.ref));
  const items = all
    .filter((x) => !x.sent && (!user || x.user === user))
    .map(({ sent: _s, ...x }) => {
      void _s;
      if (x.kind === "Locked") return { ...x, msg: msgOf.get(x.ref!), status: landed.has(x.ref) ? ("done" as const) : ("in-flight" as const) };
      if (x.kind === "RedeemSent") return { ...x, status: landed.has(x.ref) ? ("done" as const) : ("in-flight" as const) };
      return x;
    })
    .sort((a, b) => b.at - a.at)
    .slice(0, 50);
  const failed = res.map((r, i) => (r.status === "rejected" ? SOURCES[i].chainId : null)).filter(Boolean);
  return Response.json({ items, failed }, { headers: { "cache-control": "public, max-age=10" } });
}
