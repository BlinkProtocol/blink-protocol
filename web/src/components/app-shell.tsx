"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConnect, useConnection, useDisconnect } from "wagmi";
import { Providers } from "@/components/providers";
import { TxPopup } from "@/components/tx-popup";
import { FAUCETS } from "@/lib/onchain";
import { RH_NAME } from "@/lib/net";
import { XHeaderLink } from "@/components/x-link";

const TABS = [
  { l: "Deposit", h: "/app" },
  { l: "Portfolio", h: "/app/portfolio" },
  { l: "Borrow", h: "/app/borrow" },
  { l: "Reserves", h: "/app/reserves" },
  { l: "Docs", h: "/docs" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  return <Providers><Shell>{children}</Shell><TxPopup /></Providers>;
}

function WalletButton() {
  const { address, isConnected } = useConnection();
  const { mutate: connect, connectors, isPending } = useConnect();
  const { mutate: disconnect } = useDisconnect();
  if (isConnected && address)
    return (
      <button onClick={() => disconnect()} title="Disconnect" className="flex items-center gap-2 border-l border-rule bg-cream px-4 font-mono text-sm font-medium text-forest transition-colors hover:bg-copper sm:px-6">
        <span className="h-2 w-2 rounded-full bg-[#4f9a6b]" />{address.slice(0, 4)}…{address.slice(-4)}
      </button>
    );
  return (
    <button disabled={isPending} onClick={() => connectors[0] && connect({ connector: connectors[0] })} className="flex items-center gap-2 border-l border-rule bg-cream px-4 text-sm font-medium text-forest transition-colors hover:bg-copper disabled:opacity-60 sm:px-6">
      {isPending ? "Check wallet…" : "Connect wallet"}
    </button>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-screen overflow-x-clip">
      <header className="sticky top-0 z-50 border-b border-rule bg-forest/90 backdrop-blur">
        <div className="flex h-16 items-stretch justify-between pl-6 lg:pl-10">
          <Link href="/" className="flex items-center gap-2.5 text-cream" aria-label="Blink home">
{/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/blink-mark.png" alt="" width={23} height={22} className="h-[22px] w-auto" />
            <span className="text-[14px] font-medium tracking-[0.2em]">BLINK</span>
           </Link>
          <nav className="flex items-stretch">
            <div className="hidden md:flex">
              {TABS.map((t) => {
                const on = t.h === "/app" ? path === "/app" : path.startsWith(t.h);
                return (
                  <Link key={t.h} href={t.h} className={`flex items-center border-l border-rule px-5 text-sm font-medium transition-colors ${on ? "bg-forest-2 text-copper" : "text-cream-hi hover:bg-forest-2"}`}>{t.l}</Link>
                );
              })}
            </div>
            <XHeaderLink />
            <WalletButton />
          </nav>
        </div>
        <div className="flex overflow-x-auto border-t border-rule pr-4 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
          {TABS.map((t) => (
            <Link key={t.h} href={t.h} className={`shrink-0 px-3.5 py-2.5 text-sm ${path === t.h ? "text-copper underline decoration-copper underline-offset-[6px]" : "text-cream"}`}>{t.l}</Link>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-[1280px] px-6 py-12 lg:px-10 lg:py-16">{children}</main>
    </div>
  );
}

export function PageHead({ k, title, sub }: { k: string; title: string; sub?: string }) {
  return (
    <div className="mb-10 border-b border-rule pb-8">
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-copper">{k}</div>
      <h1 className="mt-3 font-serif text-[36px] font-medium leading-[1.05] tracking-[-0.02em] text-cream-hi sm:text-[56px]">{title}</h1>
      {sub && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-sage">{sub}</p>}
    </div>
  );
}

export function NeedWallet() {
  const { mutate: connect, connectors, isPending, error } = useConnect();
  const has = typeof window !== "undefined" && "ethereum" in window;
  return (
    <div className="border border-rule p-10 text-center">
      <p className="font-serif text-2xl text-cream-hi">Connect a wallet to continue.</p>
      <p className="mx-auto mt-3 max-w-md text-sm text-sage">Any browser wallet works (MetaMask, Rabby, Coinbase Wallet). Blink adds {RH_NAME} and the destination chain for you.</p>
      <button disabled={isPending} onClick={() => connectors[0] && connect({ connector: connectors[0] })} className="mt-6 bg-cream px-6 py-3 text-sm font-medium text-forest hover:bg-copper disabled:opacity-60">{isPending ? "Check wallet…" : "Connect wallet"}</button>
      {!has && <p className="mt-4 text-sm text-copper">No browser wallet found. Install MetaMask or Rabby, then reload.</p>}
      {error && <p className="mt-4 text-sm text-rust">{error.message.split("\n")[0]}</p>}
    </div>
  );
}

export function Faucets() {
  if (!FAUCETS.length) return null;
  return (
    <div className="border border-rule">
      <div className="border-b border-rule px-6 py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-moss">Test assets · free</div>
      <ul className="divide-y divide-rule text-sm">
        {FAUCETS.map((f) => (
          <li key={f.h} className="px-6 py-3.5">
            <a href={f.h} target="_blank" rel="noreferrer" className="link-u text-cream-hi">{f.l} ↗</a>
            <p className="mt-0.5 text-moss">{f.d}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
