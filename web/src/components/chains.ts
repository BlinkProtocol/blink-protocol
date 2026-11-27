import { DESTS } from "@/lib/dests";

export type ChainNode = { name: string; status: "Live" | "Coming soon"; wave: string };

const RAIL: ChainNode[] = [
  { name: "Base", status: "Live", wave: "W1 · canary" },
  { name: "Arbitrum", status: "Coming soon", wave: "W1" },
  { name: "Ethereum", status: "Coming soon", wave: "W1" },
  { name: "Polygon", status: "Coming soon", wave: "W1" },
  { name: "Avalanche", status: "Coming soon", wave: "W1" },
  { name: "BNB Chain", status: "Coming soon", wave: "W1" },
  { name: "Monad", status: "Coming soon", wave: "W1" },
  { name: "HyperEVM", status: "Coming soon", wave: "W1" },
  { name: "0G", status: "Coming soon", wave: "W1" },
  { name: "Bittensor EVM", status: "Coming soon", wave: "W1" },
  { name: "Solana", status: "Coming soon", wave: "W2 · SVM" },
];


// Live only where a two-way end-to-end test passed (lib/dests.ts `live`).
export const CHAINS: ChainNode[] = RAIL.map((c) => ({ ...c, status: DESTS.some((d) => d.name === c.name && d.live) ? "Live" : "Coming soon" }));
