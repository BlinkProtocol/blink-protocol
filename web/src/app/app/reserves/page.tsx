import { PageHead } from "@/components/app-shell";
import { ReservesTable } from "@/components/reserves-table";
import { NET } from "@/lib/net";

export default function Reserves() {
  return (
    <>
      <PageHead k={`Reserves · live · ${NET}`} title="Every receipt, counted against a lockbox." sub="The invariant BlinkLockbox enforces on every message: locked ≥ outstanding + in flight. Click a row to see the split." />
      <ReservesTable />
      <div className="mt-10 grid gap-px border border-rule bg-rule sm:grid-cols-3">
        {[
          ["Locked", "Stock tokens held in BlinkLockbox on Robinhood Chain."],
          ["Outstanding", "bTICKER minted across all destination chains."],
          ["In flight", "Messages sent over CCIP but not yet delivered."],
        ].map(([a, b]) => (
          <div key={a} className="bg-forest p-6"><div className="font-serif text-xl text-cream-hi">{a}</div><p className="mt-2 text-sm text-sage">{b}</p></div>
        ))}
      </div>
    </>
  );
}
