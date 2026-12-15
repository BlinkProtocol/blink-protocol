// Destination chains Blink is deployed on. Source of truth: contracts/deployments/<net>/<key>.json.
// `live` flips to true only after a two-way end-to-end test passed (RH -> bvTSLA -> redeem -> TSLA back on RH).
import {
  arbitrum, arbitrumSepolia, avalanche, avalancheFuji, base, baseSepolia, hyperEvm, mainnet, monad, monadTestnet, polygonAmoy, sepolia,
} from "viem/chains";
import { IS_MAIN } from "./net";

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
  market: Addr; // zero address = no credit market on this chain
  usdc: Addr;
  explorer: string;
  rpc: string;
  deployBlock: bigint; // first block with Blink logs (RPC log scans start here)
  logRange?: number; // RPC caps eth_getLogs to this many blocks: scan a recent window in chunks instead
  live: boolean;
};

const ZERO = "0x0000000000000000000000000000000000000000";

// testnet: same deployer + nonce => Base, Arbitrum, Monad, Avalanche and Polygon share addresses
const SAME_TEST = {
  adapter: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5",
  receipt: "0x4854F35A8dD1C3e0B582D013b99682E2eb558479",
  vault: "0x88A82CC170151bdA35e51D9b8064CB6d6B9De0b1",
  relay: "0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7",
  market: "0xccEbB599a233636158327d7338E81a8eFD3267a0",
} as const;

const TESTNET: Dest[] = [
  { key: "base", name: "Base", label: "Base Sepolia", id: baseSepolia.id, selector: BigInt("10344971235874465080"), ...SAME_TEST, usdc: "0x036CbD53842c5426634e7929541eC2318f3dCF7e", explorer: "https://sepolia.basescan.org", rpc: "https://sepolia.base.org", deployBlock: BigInt(0), live: true },
  { key: "arbitrum", name: "Arbitrum", label: "Arbitrum Sepolia", id: arbitrumSepolia.id, selector: BigInt("3478487238524512106"), ...SAME_TEST, usdc: "0x75faf114eafb1BDbe2F0316DF893fd58CE46AA4d", explorer: "https://sepolia.arbiscan.io", rpc: "https://sepolia-rollup.arbitrum.io/rpc", deployBlock: BigInt(332796571), live: true },
  {
    key: "ethereum", name: "Ethereum", label: "Ethereum Sepolia", id: sepolia.id, selector: BigInt("16015286601757825753"),
    adapter: "0x9B59F7687cf30996592aC2136C4701f1b46625E5", receipt: "0xD940C0BD731AA6a6e504EC47FDb436E9D81F7Cbb", vault: "0x879A33d4aF1d7295BC3e1d79D2FC568f88475f19",
    relay: "0x48b715816b46B963E50c241a0C5A0CB2773e4bAD", market: "0xd4e533aB64864f0b1722e99904dF65079a3F1876",
    usdc: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238", explorer: "https://sepolia.etherscan.io", rpc: "https://sepolia.gateway.tenderly.co", deployBlock: BigInt(12214071), live: true,
  },
  { key: "monad", name: "Monad", label: "Monad Testnet", id: monadTestnet.id, selector: BigInt("2183018362218727504"), ...SAME_TEST, usdc: "0x534b2f3A21130d7a60830c2Df862319e593943A3", explorer: "https://testnet.monadexplorer.com", rpc: "https://testnet-rpc.monad.xyz", deployBlock: BigInt(82850013), logRange: 100, live: true },
  { key: "avalanche", name: "Avalanche", label: "Avalanche Fuji", id: avalancheFuji.id, selector: BigInt("14767482510784806043"), ...SAME_TEST, usdc: "0x5425890298aed601595a70AB815c96711a31Bc65", explorer: "https://testnet.snowtrace.io", rpc: "https://avalanche-fuji-c-chain-rpc.publicnode.com", deployBlock: BigInt(61694468), logRange: 10000, live: true },
  { key: "polygon", name: "Polygon", label: "Polygon Amoy", id: polygonAmoy.id, selector: BigInt("16281711391670634445"), ...SAME_TEST, usdc: "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582", explorer: "https://amoy.polygonscan.com", rpc: "https://polygon-amoy-bor-rpc.publicnode.com", deployBlock: BigInt(53925714), logRange: 10000, live: false },
];

// mainnet: deployed 8 Dec 2026 from 0x8481…C199 at nonce 0 on every chain, so core addresses match everywhere.
// Source: contracts/deployments/mainnet/<key>.json. Every chain below passed a 0.0002 TSLA two-way run on 9 Dec 2026.
const SAME_MAIN = {
  adapter: "0xF28F1207Ac74924fc857ed9b8D9E55Dc25CC1fD5",
  receipt: "0x4854F35A8dD1C3e0B582D013b99682E2eb558479",
  vault: "0x88A82CC170151bdA35e51D9b8064CB6d6B9De0b1",
  relay: "0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7",
  market: "0xccEbB599a233636158327d7338E81a8eFD3267a0",
} as const;

const MAINNET: Dest[] = [
  { key: "base", name: "Base", label: "Base", id: base.id, selector: BigInt("15971525489660198786"), ...SAME_MAIN, usdc: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", explorer: "https://basescan.org", rpc: "https://base-rpc.publicnode.com", deployBlock: BigInt(67749269), logRange: 50000, live: true },
  // Ethereum: TSLA only, no credit market (gas)
  { key: "ethereum", name: "Ethereum", label: "Ethereum", id: mainnet.id, selector: BigInt("5009297550715157269"), ...SAME_MAIN, market: ZERO, usdc: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", explorer: "https://etherscan.io", rpc: "https://ethereum-rpc.publicnode.com", deployBlock: BigInt(26586092), live: true },
  { key: "arbitrum", name: "Arbitrum", label: "Arbitrum One", id: arbitrum.id, selector: BigInt("4949039107694359620"), ...SAME_MAIN, usdc: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831", explorer: "https://arbiscan.io", rpc: "https://arb1.arbitrum.io/rpc", deployBlock: BigInt(531444865), live: true },
  { key: "avalanche", name: "Avalanche", label: "Avalanche C-Chain", id: avalanche.id, selector: BigInt("6433500567565415381"), ...SAME_MAIN, usdc: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", explorer: "https://snowtrace.io", rpc: "https://avalanche-c-chain-rpc.publicnode.com", deployBlock: BigInt(102576884), logRange: 10000, live: true },
  { key: "monad", name: "Monad", label: "Monad", id: monad.id, selector: BigInt("8481857512324358265"), ...SAME_MAIN, usdc: "0x754704Bc059F8C67012fEd69BC8A327a5aafb603", explorer: "https://monadscan.com", rpc: "https://rpc.monad.xyz", deployBlock: BigInt(129034328), logRange: 100, live: true },
  // HyperEVM: deployed 12 Dec 2026 (deployments/mainnet/hyperevm.json, same addresses). Public RPC is rate-limited (~100 req/min).
  {
    key: "hyperevm", name: "HyperEVM", label: "HyperEVM", id: hyperEvm.id, selector: BigInt("2442541497099098535"), ...SAME_MAIN,
    usdc: "0xb88339CB7199b77E23DB6E890353E22632Ba630f", explorer: "https://hyperevmscan.io", rpc: "https://rpc.hyperliquid.xyz/evm", deployBlock: BigInt(53796726), logRange: 200, live: true,
  },
];

export const DESTS: Dest[] = IS_MAIN ? MAINNET : TESTNET;

// Chains announced publicly. Others stay deployed + working, hidden from the UI until announced (daily roll-out to launch).
// To announce a chain: add its key here. Only chains with `live: true` can be shown.
export const ANNOUNCED = new Set(["base", "ethereum", "arbitrum", "avalanche", "monad"]);  // hyperevm: deployed, hidden until PM announces

export const LIVE = DESTS.filter((d) => d.live && ANNOUNCED.has(d.key));
export const destByName = (n: string) => DESTS.find((d) => d.name === n);
export const destById = (id: number) => DESTS.find((d) => d.id === id);
export const DEFAULT_DEST = DESTS[0];
export const hasMarket = (d: { market: string }) => !/^0x0+$/.test(d.market);
