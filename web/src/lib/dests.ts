// Destination chains Blink is deployed on. Source of truth: contracts/deployments/testnet/<key>.json (+ deployments.testnet.txt for Base).
// `live` flips to true only after a two-way end-to-end test passed (RH -> bvTSLA -> redeem -> TSLA back on RH).
import { arbitrumSepolia, avalancheFuji, baseSepolia, monadTestnet, polygonAmoy, sepolia } from "viem/chains";

type Addr = `0x${string}`;
export type Dest = {
  key: string;
  name: string; // rail name, matches components/chains.ts
  label: string; // network label
  id: number;
  selector: bigint;
  adapter: Addr;
  receipt: Addr; // bTSLA
  vault: Addr; // bvTSLA
  relay: Addr;
  market: Addr;
  usdc: Addr;
  explorer: string;
  rpc: string;
  deployBlock: bigint; // first block with Blink logs (RPC log scans start here)
  logRange?: number; // RPC caps eth_getLogs to this many blocks: scan a recent window in chunks instead
  live: boolean;
};

// same deployer + nonce => Base, Arbitrum, Monad, Avalanche and Polygon share addresses
const SAME = {
  adapter: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5",
  receipt: "0x4854F35A8dD1C3e0B582D013b99682E2eb558479",
  vault: "0x88A82CC170151bdA35e51D9b8064CB6d6B9De0b1",
  relay: "0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7",
  market: "0xccEbB599a233636158327d7338E81a8eFD3267a0",
} as const;

export const DESTS: Dest[] = [
  { key: "base", name: "Base", label: "Base Sepolia", id: baseSepolia.id, selector: BigInt("10344971235874465080"), ...SAME, usdc: "0x036CbD53842c5426634e7929541eC2318f3dCF7e", explorer: "https://sepolia.basescan.org", rpc: "https://sepolia.base.org", deployBlock: BigInt(0), live: true },
  { key: "arbitrum", name: "Arbitrum", label: "Arbitrum Sepolia", id: arbitrumSepolia.id, selector: BigInt("3478487238524512106"), ...SAME, usdc: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d", explorer: "https://sepolia.arbiscan.io", rpc: "https://sepolia-rollup.arbitrum.io/rpc", deployBlock: BigInt(332796571), live: true },
  {
    key: "ethereum", name: "Ethereum", label: "Ethereum Sepolia", id: sepolia.id, selector: BigInt("16015286601757825753"),
    adapter: "0x9B59F7687cf30996592aC2136C4701f1b46625E5", receipt: "0xD940C0BD731AA6a6e504EC47FDb436E9D81F7Cbb", vault: "0x879A33d4aF1d7295BC3e1d79D2FC568f88475f19",
    relay: "0x48b715816b46B963E50c241a0C5A0CB2773e4bAD", market: "0xd4e533aB64864f0b1722e99904dF65079a3F1876",
    usdc: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", explorer: "https://sepolia.etherscan.io", rpc: "https://sepolia.gateway.tenderly.co", deployBlock: BigInt(12214071), live: true,
  },
  { key: "monad", name: "Monad", label: "Monad Testnet", id: monadTestnet.id, selector: BigInt("2183018362218727504"), ...SAME, usdc: "0x534b2f3A21130d7a60830c2Df862319e593943A3", explorer: "https://testnet.monadexplorer.com", rpc: "https://testnet-rpc.monad.xyz", deployBlock: BigInt(82850013), logRange: 100, live: true },
  { key: "avalanche", name: "Avalanche", label: "Avalanche Fuji", id: avalancheFuji.id, selector: BigInt("14767482510784806043"), ...SAME, usdc: "0x5425890298aed601595a70AB815c96711a31Bc65", explorer: "https://testnet.snowtrace.io", rpc: "https://avalanche-fuji-c-chain-rpc.publicnode.com", deployBlock: BigInt(61694468), logRange: 10000, live: true },
  { key: "polygon", name: "Polygon", label: "Polygon Amoy", id: polygonAmoy.id, selector: BigInt("16281711391670634445"), ...SAME, usdc: "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582", explorer: "https://amoy.polygonscan.com", rpc: "https://polygon-amoy-bor-rpc.publicnode.com", deployBlock: BigInt(53925714), logRange: 10000, live: false },
];

// Chains announced publicly. Others stay deployed + working, hidden from the UI until announced (daily roll-out to launch).
// To announce a chain: add its key here. Only chains with `live: true` can be shown.
export const ANNOUNCED = new Set(["base", "ethereum"]);

export const LIVE = DESTS.filter((d) => d.live && ANNOUNCED.has(d.key));
export const destByName = (n: string) => DESTS.find((d) => d.name === n);
export const destById = (id: number) => DESTS.find((d) => d.id === id);
export const DEFAULT_DEST = DESTS[0];
