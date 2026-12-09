// Deployed Blink contracts. Source of truth: contracts/deployments.testnet.txt (testnet), contracts/deployments/mainnet/*.json (mainnet).
export type { Net } from "./net";
import type { Net } from "./net";

export const EXPLORERS = {
  rh: { testnet: "https://explorer.testnet.chain.robinhood.com", mainnet: "https://robinhoodchain.blockscout.com" },
  base: { testnet: "https://sepolia.basescan.org", mainnet: "https://basescan.org" },
} as const;

export const NETWORKS = {
  testnet: { rh: "Robinhood Chain Testnet · 46630", base: "Base Sepolia · 84532" },
  mainnet: { rh: "Robinhood Chain · 4663", base: "Base · 8453" },
} as const;

export type BlinkContract = {
  name: string;
  chain: "rh" | "base";
  role: string;
  perTicker?: boolean;
  address: Record<Net, `0x${string}` | null>;
};

export const CONTRACTS: BlinkContract[] = [
  { name: "BlinkLockbox", chain: "rh", role: "Holds the official stock token. Locked ≥ outstanding + in-flight.", address: { testnet: "0x9E70c6E56FbFe9B2a3497EBa0b2f24265aBd1e8e", mainnet: "0x58bB4620cb7eAb15754aCE1528FE3De3770a7364" } },
  { name: "BlinkSender", chain: "rh", role: "One-click entry. Locks, then sends the CCIP message.", address: { testnet: "0xE5750Aa2a0Aa3a54C28f327f80250DC3cF1a0d24", mainnet: "0x4DD72Ec8EfE9a43dcb6d9541f217eC65bAeFA604" } },
  { name: "BlinkAdapter", chain: "base", role: "Receives CCIP, mints the receipt, deposits it to the vault.", address: { testnet: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5", mainnet: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5" } },
  { name: "bTSLA", chain: "base", role: "Blink receipt for TSLA locked on Robinhood Chain. Not a share.", perTicker: true, address: { testnet: "0x4854F35A8dD1C3e0B582D013b99682E2eb558479", mainnet: "0x4854F35A8dD1C3e0B582D013b99682E2eb558479" } },
  { name: "bvTSLA vault", chain: "base", role: "ERC-4626 vault that holds bTSLA.", perTicker: true, address: { testnet: "0x88A82CC170151bdA35e51D9b8064CB6d6B9De0b1", mainnet: "0x88A82CC170151bdA35e51D9b8064CB6d6B9De0b1" } },
  { name: "BlinkPriceRelay", chain: "base", role: "Price, session and staleness gate for borrow and liquidation.", address: { testnet: "0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7", mainnet: "0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7" } },
  { name: "BlinkCreditMarket · TSLA", chain: "base", role: "Isolated USDC market against bvTSLA.", perTicker: true, address: { testnet: "0xccEbB599a233636158327d7338E81a8eFD3267a0", mainnet: "0xccEbB599a233636158327d7338E81a8eFD3267a0" } },
];
