// On-chain activity for Blink, read from both chains' Blockscout APIs (public RPCs cap eth_getLogs ranges).
// GET /api/activity?user=0x...  -> events of the Blink contracts touching that user, newest first.
// GET /api/activity             -> latest protocol events (all users).
import { connection } from "next/server";
import { createPublicClient, http, parseEventLogs } from "viem";
import { LIVE, destById, type Dest } from "@/lib/dests";
import { adapterAbi, lockboxAbi, marketAbi, senderAbi } from "@/lib/abi";
import { ASSET_META, POS } from "@/lib/assets.data";
import { IS_MAIN } from "@/lib/net";

const ASSETS = ASSET_META.map((a) => ({ rh: a.rh, token: a.official ? a.ticker : `t${a.ticker}` }));

// Every Blink token/contract address -> ticker, so one feed covers all tickers. tANT-style stand-ins show as tTICKER.
const TK = new Map<string, string>();
for (const a of ASSETS) TK.set(a.rh.toLowerCase(), a.token);
for (const c of Object.values(POS)) for (const [t, p] of Object.entries(c)) for (const x of [p.receipt, p.vault, p.market]) if (x) TK.set(x.toLowerCase(), t);
const tkOf = (a?: string) => (a && TK.get(a.toLowerCase())) || "TSLA";
const marketsOf = (d: Dest) => [...new Set([d.market, ...Object.values(POS[d.key] ?? {}).map((p) => p.market)].filter((m) => m && !/^0x0+$/.test(m)))] as `0x${string}`[];

// Robinhood Chain Blockscout sits behind a bot wall on mainnet: read its logs over RPC (via RH_RPC_UPSTREAM when set).
const RH_EXPLORER = process.env.RH_EXPLORER_API || (IS_MAIN ? "" : "https://explorer.testnet.chain.robinhood.com");
// Blockscout API where it answers server-side; other Live chains are scanned over RPC from their deploy block.
const BLOCKSCOUT: Record<number, string> = IS_MAIN ? { 1: "https://eth.blockscout.com" } : { 84532: "https://base-sepolia.blockscout.com" };

const RH_SRC = IS_MAIN
  ? { chainId: 4663, lockbox: "0x58bb4620cb7eab15754ace1528fe3de3770a7364", sender: "0x4dd72ec8efe9a43dcb6d9541f217ec65baefa604", deployBlock: BigInt(133136035) }
  : { chainId: 46630, lockbox: "0x9E70c6E56FbFe9B2a3497EBa0b2f24265aBd1e8e", sender: "0xE5750Aa2a0Aa3a54C28f327f80250DC3cF1a0d24", deployBlock: BigInt(0) };

const SOURCES = [
  ...(RH_EXPLORER ? [
    { chainId: RH_SRC.chainId, api: RH_EXPLORER, address: RH_SRC.lockbox }, // BlinkLockbox
    { chainId: RH_SRC.chainId, api: RH_EXPLORER, address: RH_SRC.sender }, // BlinkSender (MessageSent: corrId -> messageId)
  ] : []),
  ...LIVE.filter((d) => BLOCKSCOUT[d.id]).flatMap((d) => [
    { chainId: d.id, api: BLOCKSCOUT[d.id], address: d.adapter }, // BlinkAdapter
    ...marketsOf(d).map((m) => ({ chainId: d.id, api: BLOCKSCOUT[d.id], address: m })), // BlinkCreditMarket, one per ticker
  ]),
];
const RH_ADDRS = new Set([RH_SRC.lockbox.toLowerCase(), RH_SRC.sender.toLowerCase()]);

// event -> which param identifies the user, and how to describe it
// ref links the two legs of one cross-chain flow: corrId for deposits, messageId for redeems.
const KINDS: Record<string, { user: string; label: (p: Record<string, string>, t: string) => string; msg?: string; ref?: string }> = {
  Locked: { user: "user", label: (p, t) => `Deposit ${tok(p.amount)} ${t} · locked`, ref: "corrId" },
  Released: { user: "to", label: (p, t) => `${tok(p.amount)} ${t} released to wallet`, msg: "messageId", ref: "messageId" },
  ReleaseQueued: { user: "to", label: (p, t) => `${tok(p.amount)} ${t} release queued · issuer pause`, msg: "messageId" },
  OneClickCompleted: { user: "beneficiary", label: (p, t) => `Delivered · ${shares(p.shares)} bv${t}`, msg: "messageId", ref: "corrId" },
  RedeemSent: { user: "user", label: (p, t) => `Redeem ${tok(p.amount)} b${t} · sent home`, msg: "messageId", ref: "messageId" },
  MessageRefunded: { user: "to", label: (p, t) => `Refund ${tok(p.amount)} ${t} sent home`, msg: "messageId" },
  CollateralDeposited: { user: "user", label: (p, t) => `Posted ${shares(p.shares)} bv${t} as collateral` },
  CollateralWithdrawn: { user: "user", label: (p, t) => `Withdrew ${shares(p.shares)} bv${t} collateral` },
  Borrowed: { user: "user", label: (p, t) => `Borrowed ${usdc(p.usdc)} USDC · bv${t} market` },
  Repaid: { user: "user", label: (p) => `Repaid ${usdc(p.usdc)} USDC` },
  Liquidated: { user: "user", label: (p) => `Liquidated · ${usdc(p.repayUsdc)} USDC repaid` },
  Supplied: { user: "lender", label: (p, t) => `Supplied ${usdc(p.usdc)} USDC to the bv${t} market` },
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
  // OneClickCompleted carries no token; VaultDeposited in the same tx names the vault
  const vaultOf = new Map(j.items.filter((l) => l.decoded?.method_call.startsWith("VaultDeposited")).map((l) => [l.transaction_hash, l.decoded!.parameters.find((x) => x.name === "vault")?.value]));
  for (const l of j.items) {
    const name = l.decoded?.method_call.split("(")[0];
    if (l.topics[0] === MESSAGE_SENT && l.topics[1] && l.topics[2]) {
      out.push({ kind: "MessageSent", label: "", chainId: s.chainId, hash: l.transaction_hash, at: 0, user: "", sent: { corrId: l.topics[2], messageId: l.topics[1] } });
      continue;
    }
    const k = name && KINDS[name];
    if (!k || !l.decoded) continue;
    const p = Object.fromEntries(l.decoded.parameters.map((x) => [x.name, x.value]));
    const t = tkOf(p.officialToken || p.vault || vaultOf.get(l.transaction_hash) || (!RH_ADDRS.has(s.address.toLowerCase()) ? s.address : undefined));
    out.push({ kind: name, label: k.label(p, t), chainId: s.chainId, hash: l.transaction_hash, msg: k.msg ? p[k.msg] : undefined, ref: k.ref ? p[k.ref] : undefined, at: l.block_timestamp ? Date.parse(l.block_timestamp) : 0, user: (p[k.user] || "").toLowerCase() });
  }
  return out;
}

const EV = [...adapterAbi, ...marketAbi];
const RH_EV = [...lockboxAbi, ...senderAbi];
// Robinhood Chain over RPC (mainnet: Blockscout API is behind a bot wall). Logs need an RPC without a tiny eth_getLogs
// block cap: the public RPC serves the full range (keyed free tiers cap at 10 blocks). RH_LOGS_RPC overrides; server-only.
async function pullRh(): Promise<Raw[]> {
  const url = process.env.RH_LOGS_RPC || "https://rpc.mainnet.chain.robinhood.com";
  const c = createPublicClient({ transport: http(url, { timeout: 20_000 }) });
  const logs = (await Promise.all([RH_SRC.lockbox, RH_SRC.sender].map((a) => c.getLogs({ address: a as `0x${string}`, fromBlock: RH_SRC.deployBlock, toBlock: "latest" })))).flat();
  const ev = parseEventLogs({ abi: RH_EV, logs }).slice(-120);
  const ts = new Map<bigint, number>();
  await Promise.all([...new Set(ev.map((l) => l.blockNumber))].map(async (b) => ts.set(b, Number((await c.getBlock({ blockNumber: b })).timestamp) * 1000)));
  const out: Raw[] = [];
  for (const l of ev) {
    const p = Object.fromEntries(Object.entries(l.args as Record<string, unknown>).map(([a, v]) => [a, String(v)]));
    if (l.eventName === "MessageSent") {
      out.push({ kind: "MessageSent", label: "", chainId: RH_SRC.chainId, hash: l.transactionHash, at: 0, user: "", sent: { corrId: p.corrId, messageId: p.messageId } });
      continue;
    }
    const k = KINDS[l.eventName];
    if (!k) continue;
    const t = tkOf(p.officialToken);
    out.push({ kind: l.eventName, label: k.label(p, t), chainId: RH_SRC.chainId, hash: l.transactionHash, msg: k.msg ? p[k.msg] : undefined, ref: k.ref ? p[k.ref] : undefined, at: ts.get(l.blockNumber) ?? 0, user: (p[k.user] || "").toLowerCase() });
  }
  return out;
}

async function pullRpc(d: Dest): Promise<Raw[]> {
  const c = createPublicClient({ transport: http(d.rpc, { timeout: 15_000 }) });
  const address = [d.adapter, ...marketsOf(d)];
  let logs;
  if (!d.logRange)
    // one address per call: Arbitrum's RPC caps multi-address queries at 100k blocks, single-address ones are uncapped
    logs = (await Promise.all(address.map((a) => c.getLogs({ address: a, fromBlock: d.deployBlock, toBlock: "latest" }))))
      .flat()
      .sort((x, y) => Number((x.blockNumber ?? BigInt(0)) - (y.blockNumber ?? BigInt(0))) || (x.logIndex ?? 0) - (y.logIndex ?? 0));
  else {
    // capped RPC (Monad: 100 blocks): newest 30 windows in parallel; older history is not in the feed
    const tip = await c.getBlockNumber(), R = BigInt(d.logRange);
    const wins = Array.from({ length: d.logRange >= 1000 ? 8 : 30 }, (_, i) => tip - R * BigInt(i + 1) + BigInt(1)).filter((f) => f + R > d.deployBlock);
    logs = [];
    for (let i = 0; i < wins.length; i += 5) // small batches: the public RPC rate-limits bursts
      logs.push(...(await Promise.all(wins.slice(i, i + 5).map((f) => c.getLogs({ address, fromBlock: f < d.deployBlock ? d.deployBlock : f, toBlock: f + R - BigInt(1) })))).flat());
  }
  const ev = parseEventLogs({ abi: EV, logs }).slice(-50);
  const ts = new Map<bigint, number>();
  await Promise.all([...new Set(ev.map((l) => l.blockNumber))].map(async (b) => ts.set(b, Number((await c.getBlock({ blockNumber: b })).timestamp) * 1000)));
  const out: Raw[] = [];
  const vaultOf = new Map(ev.filter((l) => l.eventName === "VaultDeposited").map((l) => [l.transactionHash, String((l.args as { vault?: string }).vault)]));
  for (const l of ev) {
    const k = KINDS[l.eventName];
    if (!k) continue;
    const p = Object.fromEntries(Object.entries(l.args as Record<string, unknown>).map(([a, v]) => [a, String(v)]));
    const t = tkOf(p.vault || vaultOf.get(l.transactionHash) || (l.address.toLowerCase() !== d.adapter.toLowerCase() ? l.address : undefined));
    out.push({ kind: l.eventName, label: k.label(p, t), chainId: d.id, hash: l.transactionHash, msg: k.msg ? p[k.msg] : undefined, ref: k.ref ? p[k.ref] : undefined, at: ts.get(l.blockNumber) ?? 0, user: (p[k.user] || "").toLowerCase() });
  }
  return out;
}

// In-memory cache (per server instance): fresh for 60 s, then served stale while one refresh runs in the background.
// Entries older than MAX_STALE are recomputed inline so the feed never shows very old data. Failed refreshes keep the last good copy.
type Payload = { items: ActivityItem[]; failed: unknown[] };
const FRESH = 60_000, MAX_STALE = 10 * 60_000, MAX_KEYS = 500;
const cache = new Map<string, { at: number; data: Payload }>();

const inflight = new Map<string, Promise<Payload>>();

function refresh(key: string): Promise<Payload> {
  const running = inflight.get(key);
  if (running) return running;
  const p = build(key || undefined)
    .then((data) => {
      if (cache.size >= MAX_KEYS && !cache.has(key)) cache.delete(cache.keys().next().value!);
      cache.set(key, { at: Date.now(), data });
      return data;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export async function GET(req: Request) {
  await connection();
  const user = new URL(req.url).searchParams.get("user")?.toLowerCase();
  if (user && !/^0x[0-9a-f]{40}$/.test(user)) return Response.json({ error: "bad user" }, { status: 400 });
  const key = user ?? "";
  const hit = cache.get(key);
  const age = hit ? Date.now() - hit.at : Infinity;
  let data: Payload, state: string;
  if (hit && age < FRESH) { data = hit.data; state = "HIT"; }
  else if (hit && age < MAX_STALE) { data = hit.data; state = "STALE"; refresh(key).catch(() => {}); }
  else { data = await refresh(key); state = "MISS"; }
  return Response.json(data, { headers: { "cache-control": "public, max-age=10, stale-while-revalidate=50", "x-blink-cache": state } });
}

async function build(user?: string): Promise<Payload> {
  const viaRpc = LIVE.filter((d) => !BLOCKSCOUT[d.id]);
  const rhRpc = !RH_EXPLORER;
  const res = await Promise.allSettled([...SOURCES.map(pull), ...viaRpc.map(pullRpc), ...(rhRpc ? [pullRh()] : [])]);
  const all = res.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const msgOf = new Map(all.filter((x) => x.sent).map((x) => [x.sent!.corrId, x.sent!.messageId]));
  const landed = new Set(all.filter((x) => x.kind === "OneClickCompleted" || x.kind === "Released" || x.kind === "ReleaseQueued").map((x) => x.ref));
  const items = all
    .filter((x) => !x.sent && (!user || x.user === user))
    .map(({ sent: _s, ...x }) => {
      void _s;
      if (x.kind === "OneClickCompleted") x = { ...x, label: x.label.replace("Delivered", `Delivered on ${destById(x.chainId)?.name}`) };
      if (x.kind === "Locked") return { ...x, msg: msgOf.get(x.ref!), status: landed.has(x.ref) ? ("done" as const) : ("in-flight" as const) };
      if (x.kind === "RedeemSent") return { ...x, status: landed.has(x.ref) ? ("done" as const) : ("in-flight" as const) };
      return x;
    })
    .sort((a, b) => b.at - a.at)
    .slice(0, 50);
  const ids = [...SOURCES.map((s) => s.chainId), ...viaRpc.map((d) => d.id), ...(rhRpc ? [RH_SRC.chainId] : [])];
  const failed = res.map((r, i) => (r.status === "rejected" ? ids[i] : null)).filter(Boolean);
  res.forEach((r, i) => r.status === "rejected" && console.error(`activity: chain ${ids[i]} failed:`, String(r.reason).slice(0, 300)));
  return { items, failed };
}
