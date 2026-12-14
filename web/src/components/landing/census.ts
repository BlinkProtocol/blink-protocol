// Contract census from the deployment proof. Server-only use (keeps proof.gen out of client bundles).
import { PROOF } from "@/lib/proof.gen";

/** Every deployed contract address from the deployment proof (home + every destination). */
const ALL: string[] = [
  PROOF.home.lockbox.address, PROOF.home.sender.address,
  ...PROOF.chains.flatMap((c) => [c.adapter.address, ...c.assets.flatMap((a) => [a.receipt, a.vault, a.priceRelay, a.creditMarket].filter((x) => !!x).map((x) => x!.address))]),
].map((a) => a.toLowerCase());
const UNIQUE = [...new Set(ALL)];

export const CENSUS = {
  contracts: ALL.length,
  unique: UNIQUE.length,
  networks: PROOF.chains.length + 1,
  /** For each contract, the slot of its address among the unique addresses (drives the collapsing stack). */
  slots: ALL.map((a) => UNIQUE.indexOf(a)),
};

