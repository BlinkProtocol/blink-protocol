// JSON-RPC proxy for Robinhood Chain. Some ISPs DNS-block *.chain.robinhood.com,
// so the browser talks to this route and the server forwards. Read + broadcast only, no keys involved.
// RH_RPC_UPSTREAM (server-only env) overrides, e.g. a keyed provider URL; it never reaches the browser.
import { IS_MAIN } from "@/lib/net";

const UPSTREAM = process.env.RH_RPC_UPSTREAM || (IS_MAIN ? "https://rpc.mainnet.chain.robinhood.com" : "https://rpc.testnet.chain.robinhood.com");
const ALLOWED = /^(eth_|net_version$|web3_clientVersion$)/;

export async function POST(req: Request) {
  const body = await req.text();
  if (body.length > 200_000) return Response.json({ error: "too large" }, { status: 413 });
  let calls: { method?: string }[];
  try {
    const j = JSON.parse(body);
    calls = Array.isArray(j) ? j : [j];
  } catch {
    return Response.json({ error: "bad json" }, { status: 400 });
  }
  if (calls.length > 50 || calls.some((c) => typeof c.method !== "string" || !ALLOWED.test(c.method)))
    return Response.json({ error: "method not allowed" }, { status: 400 });
  const r = await fetch(UPSTREAM, { method: "POST", headers: { "content-type": "application/json" }, body, signal: AbortSignal.timeout(20_000) });
  return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}
