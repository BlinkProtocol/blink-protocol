"use client";
import Link from "next/link";
import { PageHead, NeedWallet } from "@/components/app-shell";
import { actions, metrics, usd, useBlink } from "@/lib/store";

export default function Portfolio() {
  const { wallet, positions, activity } = useBlink();
  if (!wallet) return <><PageHead k="Portfolio" title="What you have working." /><NeedWallet /></>;
  const tot = positions.reduce((a, p) => { const m = metrics(p); return { v: a.v + m.value, d: a.d + p.debt }; }, { v: 0, d: 0 });
  return (
    <>
      <PageHead k="Portfolio" title="What you have working." />
      <div className="grid grid-cols-1 gap-px border border-rule bg-rule sm:grid-cols-3">
        {[["Vault value · Example", usd(tot.v)], ["USDC borrowed", usd(tot.d)], ["Positions", String(positions.length)]].map(([a, b]) => (
          <div key={a} className="bg-forest p-6"><div className="text-sm text-sage">{a}</div><div className="mt-2 font-serif text-4xl text-cream-hi">{b}</div></div>
        ))}
      </div>
      <h2 className="mt-14 mb-4 font-serif text-2xl text-cream-hi">Vault positions</h2>
      {positions.length === 0 ? (
        <div className="border border-rule p-8 text-sage">Nothing deposited yet. <Link href="/app" className="link-u text-cream-hi">Make your first deposit</Link></div>
      ) : (
        <div className="overflow-x-auto border border-rule">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-moss"><tr className="border-b border-rule">{["Receipt", "Chain", "Amount", "Value", "Debt", "Health", ""].map((h) => <th key={h} className="px-5 py-3 font-normal">{h}</th>)}</tr></thead>
            <tbody>
              {positions.map((p) => { const m = metrics(p); return (
                <tr key={p.id} className="border-b border-rule last:border-0 hover:bg-forest-2">
                  <td className="px-5 py-4 font-medium text-cream-hi">bv{p.t}</td>
                  <td className="px-5 py-4 text-cream">{p.chain}</td>
                  <td className="px-5 py-4 text-cream">{p.amt}</td>
                  <td className="px-5 py-4 text-cream">{usd(m.value)}</td>
                  <td className="px-5 py-4 text-cream">{usd(p.debt)}</td>
                  <td className={`px-5 py-4 ${m.health < 1.2 ? "text-rust" : "text-cream"}`}>{m.health === Infinity ? "—" : m.health.toFixed(2)}</td>
                  <td className="px-5 py-4 text-right">
                    {p.debt > 0 ? <Link href="/app/borrow" className="link-u text-cream-hi">Manage loan</Link>
                      : <button onClick={() => actions.withdraw(p.id)} className="link-u text-cream-hi">Withdraw</button>}
                  </td>
                </tr>); })}
            </tbody>
          </table>
        </div>
      )}
      <h2 className="mt-14 mb-4 font-serif text-2xl text-cream-hi">Activity</h2>
      <ul className="divide-y divide-rule border border-rule text-sm">
        {activity.length === 0 && <li className="p-5 text-sage">No activity yet.</li>}
        {activity.slice(0, 12).map((a) => (
          <li key={a.id} className="flex justify-between gap-4 px-5 py-3.5">
            <span className="text-cream-hi capitalize">{a.kind} <span className="text-sage">· {a.t} · {a.chain}</span></span>
            <span className="text-cream">{a.kind === "borrow" || a.kind === "repay" ? usd(a.v) + " USDC" : `${a.v} ${a.t}`}</span>
          </li>
        ))}
      </ul>
      {(positions.length > 0 || activity.length > 0) && <button onClick={actions.reset} className="mt-6 text-xs text-moss hover:text-copper">Reset demo data</button>}
    </>
  );
}
