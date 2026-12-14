"use client";
// /proof: every mainnet contract from proof.gen.ts (generated from deployment files + broadcast logs)
// plus live checks. Reads are batched per chain (one multicall + staggered eth_getCode), fetched once
// and cached, so rate-limited public RPCs (HyperEVM ~100 req/min) stay well under their limits.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { formatUnits, getAddress, type Address } from "viem";
import { getPublicClient } from "wagmi/actions";
import { adapterAbi, lockboxAbi, senderAbi } from "@/lib/abi";
import { config, type ChainId } from "@/lib/wagmi";
import { PROOF, type Contract, type ProofChain } from "@/lib/proof.gen";

const H = PROOF.home;
const C = PROOF.chains;
const cs = (a: string) => getAddress(a);
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const LOADING = "…";

// ---------- computed summary ----------
function allContracts() {
  const out: { chainId: number; address: string }[] = [
    { chainId: H.chainId, address: H.lockbox.address },
    { chainId: H.chainId, address: H.sender.address },
  ];
  for (const c of C) {
    out.push({ chainId: c.chainId, address: c.adapter.address });
    for (const a of c.assets) for (const x of [a.receipt, a.vault, a.priceRelay, a.creditMarket]) if (x) out.push({ chainId: c.chainId, address: x.address });
  }
  return out;
}
const ALL = allContracts();
const UNIQUE = new Set(ALL.map((x) => x.address)).size;
const TWO_WAY = C.filter((c) => c.e2e).length;

// ---------- live reads ----------
type CodeMap = Record<string, number | null>; // address -> bytecode size, null = no code

async function codes(chainId: number, addrs: string[]): Promise<CodeMap> {
  const client = getPublicClient(config, { chainId: chainId as ChainId });
  const out: CodeMap = {};
  for (const a of [...new Set(addrs)]) {
    try {
      const code = await client.getCode({ address: a as Address });
      out[a] = code && code !== "0x" ? (code.length - 2) / 2 : null;
    } catch {
      // left unset: rendered as "RPC error"
    }
    await sleep(chainId === 999 ? 700 : 120); // HyperEVM public RPC: ~100 req/min
  }
  return out;
}

const QOPTS = { staleTime: 10 * 60_000, gcTime: 30 * 60_000, refetchOnWindowFocus: false, retry: 2, retryDelay: 4000 } as const;

function useHome() {
  return useQuery({
    queryKey: ["proof", "home"],
    ...QOPTS,
    queryFn: async () => {
      const client = getPublicClient(config, { chainId: H.chainId as ChainId });
      const lockbox = cs(H.lockbox.address), sender = cs(H.sender.address);
      const toks = H.tokens.map((t) => cs(t.address));
      const reserves = await client.multicall({
        allowFailure: true,
        contracts: toks.flatMap((t) => [
          { address: lockbox, abi: lockboxAbi, functionName: "locked", args: [t] } as const,
          { address: lockbox, abi: lockboxAbi, functionName: "outstanding", args: [t] } as const,
          { address: lockbox, abi: lockboxAbi, functionName: "inFlight", args: [t] } as const,
          { address: lockbox, abi: lockboxAbi, functionName: "isSolvent", args: [t] } as const,
        ]),
      });
      const routes = await client.multicall({
        allowFailure: true,
        contracts: C.flatMap((c) => toks.map((t) => ({ address: sender, abi: senderAbi, functionName: "routes", args: [t, BigInt(c.selector)] }) as const)),
      });
      const peers = await client.multicall({
        allowFailure: true,
        contracts: C.map((c) => ({ address: sender, abi: senderAbi, functionName: "peer", args: [BigInt(c.selector)] }) as const),
      });
      const code = await codes(H.chainId, [H.lockbox.address, H.sender.address]);
      const r = (i: number) => (reserves[i]?.status === "success" ? reserves[i].result : undefined);
      return {
        code,
        reserves: Object.fromEntries(H.tokens.map((t, i) => [t.ticker, {
          locked: r(i * 4) as bigint | undefined, outstanding: r(i * 4 + 1) as bigint | undefined,
          inFlight: r(i * 4 + 2) as bigint | undefined, solvent: r(i * 4 + 3) as boolean | undefined,
        }])),
        routes: Object.fromEntries(C.flatMap((c, ci) => H.tokens.map((t, ti) => {
          const x = routes[ci * toks.length + ti];
          const v = x?.status === "success" ? (x.result as readonly [Address, boolean, bigint, bigint, bigint, number]) : undefined;
          return [`${c.key}:${t.ticker}`, v ? { vault: v[0], enabled: v[1], cap: v[2], window: v[5] } : undefined];
        }))),
        peers: Object.fromEntries(C.map((c, i) => [c.key, peers[i]?.status === "success" ? (peers[i].result as string) : undefined])),
      };
    },
  });
}

function useChain(c: ProofChain, idx: number) {
  return useQuery({
    queryKey: ["proof", "chain", c.key],
    ...QOPTS,
    queryFn: async () => {
      await sleep(300 + idx * 400); // stagger chains
      const client = getPublicClient(config, { chainId: c.chainId as ChainId });
      let peer: string | undefined;
      try {
        peer = await client.readContract({ address: cs(c.adapter.address), abi: adapterAbi, functionName: "peer", args: [BigInt(H.selector)] }) as string;
      } catch { peer = undefined; }
      const addrs = [c.adapter.address, ...c.assets.flatMap((a) => [a.receipt, a.vault, a.priceRelay, a.creditMarket].filter(Boolean).map((x) => x!.address))];
      return { peer, code: await codes(c.chainId, addrs) };
    },
  });
}

// ---------- small pieces ----------
const mono = "font-mono text-[12px]";
function Addr({ base, a }: { base: string; a: string }) {
  const s = cs(a);
  return <a href={`${base}/address/${s}`} target="_blank" rel="noreferrer" title={s} className={`${mono} text-cream-hi underline decoration-rule underline-offset-4 hover:text-copper hover:decoration-copper`}>{short(s)}</a>;
}
function Tx({ base, h }: { base: string; h: string }) {
  return <a href={`${base}/tx/${h}`} target="_blank" rel="noreferrer" title={h} className={`${mono} text-cream underline decoration-rule underline-offset-4 hover:text-copper hover:decoration-copper`}>{`${h.slice(0, 10)}…${h.slice(-6)}`}</a>;
}
function Ok({ v, yes, no }: { v: boolean | undefined; yes: string; no: string }) {
  if (v === undefined) return <span className={`${mono} text-moss`}>{LOADING}</span>;
  return <span className={`${mono} ${v ? "text-copper" : "text-rust"}`}>{v ? yes : no}</span>;
}
function Code({ q, a }: { q: { data?: { code: CodeMap }; isError: boolean }; a: string }) {
  if (q.isError) return <span className={`${mono} text-rust`}>RPC error</span>;
  if (!q.data) return <span className={`${mono} text-moss`}>{LOADING}</span>;
  const n = q.data.code[a];
  if (n === undefined) return <span className={`${mono} text-rust`}>RPC error</span>;
  return n === null ? <span className={`${mono} text-rust`}>missing</span> : <span className={`${mono} text-copper`}>{n.toLocaleString("en-US")} B</span>;
}
const fmt = (v: bigint | undefined) => (v === undefined ? LOADING : Number(formatUnits(v, 18)).toLocaleString("en-US", { maximumFractionDigits: 6 }));
const sameAddr = (a: string | undefined, b: string) => (a === undefined ? undefined : a.toLowerCase() === b.toLowerCase());

function Table({ head, children, min = 720 }: { head: string[]; children: React.ReactNode; min?: number }) {
  return (
    <div className="mt-6 overflow-x-auto border-y border-rule">
      <table className="w-full text-left text-sm" style={{ minWidth: min }}>
        <thead><tr className="border-b border-rule font-mono text-[10px] uppercase tracking-[0.18em] text-moss">{head.map((h) => <th key={h} className="whitespace-nowrap px-3 py-3 font-normal first:pl-0">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-rule">{children}</tbody>
      </table>
    </div>
  );
}
const td = "whitespace-nowrap px-3 py-3 align-top first:pl-0";

function SectionHead({ k, title, children }: { k: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">{k}</div>
        <h2 className="mt-2 font-serif text-3xl text-cream-hi sm:text-4xl">{title}</h2>
      </div>
      {children}
    </div>
  );
}

// ---------- sections ----------
function Summary() {
  const items = [
    ["Networks", String(C.length + 1), `Robinhood Chain + ${C.length} destinations`],
    ["Contract deployments", String(ALL.length), "one per chain and address"],
    ["Unique addresses", String(UNIQUE), "same deployer and nonce on every destination"],
    ["Two-way runs", `${TWO_WAY} of ${C.length}`, "TSLA out and back"],
  ];
  return (
    <dl className="grid grid-cols-2 border-y border-rule lg:grid-cols-4">
      {items.map(([k, v, s], i) => (
        <div key={k} className={`py-5 pr-4 ${i % 2 ? "pl-4 border-l border-rule" : ""} ${i >= 2 ? "border-t border-rule lg:border-t-0" : ""} ${i === 2 ? "lg:border-l lg:pl-4" : ""}`}>
          <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-moss">{k}</dt>
          <dd className="mt-2 font-serif text-4xl text-cream-hi">{v}</dd>
          <dd className="mt-1 text-xs text-sage">{s}</dd>
        </div>
      ))}
    </dl>
  );
}

function Home() {
  const q = useHome();
  const d = q.data;
  return (
    <section id="home" className="scroll-mt-24 border-t border-rule pt-10">
      <SectionHead k={`Home · chain ${H.chainId}`} title="Robinhood Chain">
        <p className="max-w-md text-sm text-sage">Stock tokens stay here. BlinkLockbox holds them; BlinkSender sends the CCIP message. Live from {H.name}{q.isError ? ": RPC unreachable, retry later." : "."}</p>
      </SectionHead>

      <Table head={["Contract", "Address", "Deploy tx", "Block", "Code"]} min={640}>
        {([["BlinkLockbox", H.lockbox], ["BlinkSender", H.sender]] as [string, Contract][]).map(([n, x]) => (
          <tr key={n}>
            <td className={`${td} font-serif text-base text-cream-hi`}>{n}</td>
            <td className={td}><Addr base={H.explorer} a={x.address} /></td>
            <td className={td}>{x.deploy ? <Tx base={H.explorer} h={x.deploy.tx} /> : <span className="text-moss">not in logs</span>}</td>
            <td className={`${td} ${mono} text-sage`}>{x.deploy?.block.toLocaleString("en-US") ?? "n/a"}</td>
            <td className={td}><Code q={q} a={x.address} /></td>
          </tr>
        ))}
      </Table>

      <h3 className="mt-12 font-serif text-2xl text-cream-hi">Reserves</h3>
      <p className="mt-2 max-w-2xl text-sm text-sage">For every ticker the lockbox must hold at least what is outstanding plus in flight. isSolvent() checks exactly that.</p>
      <Table head={["Ticker", "Token", "Locked", "Outstanding", "In flight", "isSolvent()"]}>
        {H.tokens.map((t) => {
          const r = d?.reserves[t.ticker];
          return (
            <tr key={t.ticker}>
              <td className={`${td} font-serif text-base text-cream-hi`}>{t.ticker} <span className="font-sans text-xs text-moss">{t.name}</span></td>
              <td className={td}><Addr base={H.explorer} a={t.address} /></td>
              <td className={`${td} ${mono} tabular-nums text-cream`}>{fmt(r?.locked)}</td>
              <td className={`${td} ${mono} tabular-nums text-cream`}>{fmt(r?.outstanding)}</td>
              <td className={`${td} ${mono} tabular-nums text-cream`}>{fmt(r?.inFlight)}</td>
              <td className={td}><Ok v={r?.solvent} yes="true" no="false" /></td>
            </tr>
          );
        })}
      </Table>

      <h3 className="mt-12 font-serif text-2xl text-cream-hi">Sender routes</h3>
      <p className="mt-2 max-w-2xl text-sm text-sage">routes(token, selector) on BlinkSender: whether a ticker can leave for a chain, and its cap per window. The last row checks peer(selector) against that chain&apos;s BlinkAdapter.</p>
      <Table head={["Ticker", ...C.map((c) => c.name)]} min={760}>
        {H.tokens.map((t) => (
          <tr key={t.ticker}>
            <td className={`${td} font-serif text-base text-cream-hi`}>{t.ticker}</td>
            {C.map((c) => {
              const deployed = c.assets.some((a) => a.ticker === t.ticker);
              const r = d?.routes[`${c.key}:${t.ticker}`];
              if (!deployed) return <td key={c.key} className={`${td} ${mono} text-moss/60`}>not deployed</td>;
              if (!d) return <td key={c.key} className={`${td} ${mono} text-moss`}>{LOADING}</td>;
              if (!r) return <td key={c.key} className={`${td} ${mono} text-rust`}>RPC error</td>;
              return (
                <td key={c.key} className={td}>
                  <span className={`${mono} ${r.enabled ? "text-copper" : "text-rust"}`}>{r.enabled ? "enabled" : "disabled"}</span>
                  <span className={`${mono} block text-sage`}>cap {fmt(r.cap)}{r.window ? ` / ${r.window >= 3600 ? `${r.window / 3600} h` : `${r.window} s`}` : ""}</span>
                </td>
              );
            })}
          </tr>
        ))}
        <tr>
          <td className={`${td} ${mono} text-moss`}>peer = adapter</td>
          {C.map((c) => <td key={c.key} className={td}><Ok v={d ? sameAddr(d.peers[c.key], c.adapter.address) : undefined} yes="match" no="mismatch" /></td>)}
        </tr>
      </Table>
    </section>
  );
}

const ROLES = [
  ["receipt", (t: string) => `b${t}`, "Receipt token"],
  ["vault", (t: string) => `bv${t}`, "Vault (ERC-4626)"],
  ["priceRelay", () => "Price relay", ""],
  ["creditMarket", () => "Credit market", "deployed, borrowing not open"],
] as const;

function Chain({ c, idx }: { c: ProofChain; idx: number }) {
  const q = useChain(c, idx);
  const peerOk = q.data ? sameAddr(q.data.peer, H.sender.address) : undefined;
  return (
    <section id={c.key} className="scroll-mt-24 border-t border-rule pt-10">
      <SectionHead k={`Chain ${c.chainId} · selector ${c.selector}`} title={c.name} />

      <div className="mt-6 grid gap-x-10 gap-y-4 border-y border-rule py-5 text-sm sm:grid-cols-[auto_1fr]">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-moss">BlinkAdapter</div>
          <div className="mt-1"><Addr base={c.explorer} a={c.adapter.address} /></div>
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-4">
          <div><dt className="text-xs text-moss">Deploy tx</dt><dd className="mt-1">{c.adapter.deploy ? <Tx base={c.explorer} h={c.adapter.deploy.tx} /> : <span className="text-moss">not in logs</span>}</dd></div>
          <div><dt className="text-xs text-moss">Block</dt><dd className={`mt-1 ${mono} text-sage`}>{c.adapter.deploy?.block.toLocaleString("en-US") ?? "n/a"}</dd></div>
          <div><dt className="text-xs text-moss">Code</dt><dd className="mt-1"><Code q={q} a={c.adapter.address} /></dd></div>
          <div><dt className="text-xs text-moss">peer(RH) = Sender</dt><dd className="mt-1">{q.isError ? <span className={`${mono} text-rust`}>RPC error</span> : <Ok v={peerOk} yes="match" no="mismatch" />}</dd></div>
        </dl>
      </div>

      <Table head={["Ticker", "Contract", "Address", "Deploy tx", "Block", "Code"]} min={760}>
        {c.assets.flatMap((a) => ROLES.map(([k, label, note], i) => {
          const x = a[k];
          return (
            <tr key={`${a.ticker}-${k}`} className={i === 0 ? "" : "border-t-0"}>
              <td className={`${td} font-serif text-base text-cream-hi`}>{i === 0 ? a.ticker : ""}</td>
              <td className={td}><span className="text-cream">{label(a.ticker)}</span>{note && <span className="block text-xs text-moss">{note}</span>}</td>
              {x ? (
                <>
                  <td className={td}><Addr base={c.explorer} a={x.address} /></td>
                  <td className={td}>{x.deploy ? <Tx base={c.explorer} h={x.deploy.tx} /> : <span className="text-moss">not in logs</span>}</td>
                  <td className={`${td} ${mono} text-sage`}>{x.deploy?.block.toLocaleString("en-US") ?? "n/a"}</td>
                  <td className={td}><Code q={q} a={x.address} /></td>
                </>
              ) : (
                <td className={`${td} text-moss`} colSpan={4}>Not deployed on {c.name}</td>
              )}
            </tr>
          );
        }))}
      </Table>

      <div className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-moss">Two-way run</span>
        {c.e2e ? (
          <>
            <span className="text-cream">{c.e2e.ticker} deposit on {H.name} <Tx base={H.explorer} h={c.e2e.depositTx} /></span>
            <span className="text-cream">redeem on {c.name} <Tx base={c.explorer} h={c.e2e.redeemTx} /></span>
            {c.e2e.passed && <span className={`${mono} text-sage`}>{new Date(c.e2e.passed).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</span>}
          </>
        ) : <span className="text-sage">No two-way run yet.</span>}
      </div>
    </section>
  );
}

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => {}); }}
      className="shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] text-moss hover:text-copper"
    >{done ? "Copied" : "Copy"}</button>
  );
}

function Verify() {
  const c0 = C[0];
  const tsla = H.tokens.find((t) => t.ticker === "TSLA") ?? H.tokens[0];
  const cmds: [string, string][] = [
    ["Lockbox has code on Robinhood Chain", `cast code ${cs(H.lockbox.address)} --rpc-url ${H.rpc}`],
    [`Reserves for ${tsla.ticker} are backed`, `cast call ${cs(H.lockbox.address)} "isSolvent(address)(bool)" ${cs(tsla.address)} --rpc-url ${H.rpc}`],
    [`Sender route for ${tsla.ticker} to ${c0.name}`, `cast call ${cs(H.sender.address)} "routes(address,uint64)(address,bool,uint128,uint128,uint64,uint32)" ${cs(tsla.address)} ${c0.selector} --rpc-url ${H.rpc}`],
    ...C.flatMap((c): [string, string][] => [
      [`${c.name}: adapter has code`, `cast code ${cs(c.adapter.address)} --rpc-url ${c.rpc}`],
      [`${c.name}: adapter trusts the Robinhood Chain sender`, `cast call ${cs(c.adapter.address)} "peer(uint64)(address)" ${H.selector} --rpc-url ${c.rpc}`],
    ]),
  ];
  return (
    <section id="verify" className="scroll-mt-24 border-t border-rule pt-10">
      <SectionHead k="Foundry cast" title="Verify it yourself" >
        <p className="max-w-md text-sm text-sage">Public RPCs only. The peer call should print {short(cs(H.sender.address))}, the BlinkSender address above.</p>
      </SectionHead>
      <ul className="mt-6 divide-y divide-rule border-y border-rule">
        {cmds.map(([k, cmd]) => (
          <li key={cmd} className="py-4">
            <div className="flex items-center justify-between gap-4"><span className="text-sm text-cream">{k}</span><Copy text={cmd} /></div>
            <pre className="mt-2 overflow-x-auto whitespace-pre font-mono text-[12px] leading-relaxed text-sage">{cmd}</pre>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Proof() {
  return (
    <div className="min-w-0 space-y-16">
      <Summary />
      <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {[["home", "Robinhood Chain"], ...C.map((c) => [c.key, c.name]), ["verify", "Verify it yourself"]].map(([id, n]) => <a key={id} href={`#${id}`} className="text-sage hover:text-copper">{n}</a>)}
      </nav>
      <Home />
      {C.map((c, i) => <Chain key={c.key} c={c} idx={i} />)}
      <Verify />
      <p className="border-t border-rule pt-6 text-xs leading-relaxed text-moss">
        Addresses, deploy transactions and two-way runs are generated at build time from the repository&apos;s deployment files and Foundry broadcast logs. Live columns are read in your browser from public RPCs. bTICKER and bvTICKER are Blink receipts, not shares.
      </p>
    </div>
  );
}
