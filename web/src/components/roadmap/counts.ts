// Roadmap counts from the deployment proof. Server-only use (keeps proof.gen out of client bundles).
import { PROOF } from "@/lib/proof.gen";
import { CENSUS } from "@/components/landing/census";

export type RoadmapCounts = { contracts: number; unique: number; networks: number; markets: number };

export const ROADMAP_COUNTS: RoadmapCounts = {
  contracts: CENSUS.contracts,
  unique: CENSUS.unique,
  networks: CENSUS.networks,
  /** Isolated credit markets already deployed (one per ticker per chain where USDC exists). */
  markets: PROOF.chains.reduce((n, c) => n + c.assets.filter((a) => !!a.creditMarket).length, 0),
};
