import { createConfig, fallback, http, injected } from "wagmi";
import {
  arbitrum, arbitrumSepolia, avalanche, avalancheFuji, base, baseSepolia, hyperEvm, mainnet, monad, monadTestnet, polygonAmoy, robinhood, robinhoodTestnet, sepolia,
} from "viem/chains";
import { IS_MAIN } from "./net";

const rhChain = IS_MAIN ? robinhood : robinhoodTestnet;
export const RH = rhChain.id; // 4663 mainnet / 46630 testnet, source chain
export const BASE = IS_MAIN ? base.id : baseSepolia.id; // canary destination

// same-origin proxy first (ISP DNS blocks *.chain.robinhood.com), public RPC as fallback.
// The proxy forwards to the network this build serves (see app/api/rpc/rh).
const rh = (direct: string) => fallback([http("/api/rpc/rh"), http(direct)]);

// The active network's chains come first so wallets add them first; the other network's chains stay
// registered (typed chain ids, no runtime cost) but no page reads or writes them.
const MAIN = [robinhood, base, mainnet, arbitrum, avalanche, monad, hyperEvm] as const;
const TEST = [robinhoodTestnet, baseSepolia, arbitrumSepolia, sepolia, monadTestnet, avalancheFuji, polygonAmoy] as const;

export const config = createConfig({
  chains: IS_MAIN ? [...MAIN, ...TEST] : [...TEST, ...MAIN],
  connectors: [injected()],
  transports: {
    [robinhood.id]: IS_MAIN ? rh("https://rpc.mainnet.chain.robinhood.com") : http("https://rpc.mainnet.chain.robinhood.com"),
    [base.id]: fallback([http("https://base-rpc.publicnode.com"), http("https://mainnet.base.org")]),
    [mainnet.id]: fallback([http("https://ethereum-rpc.publicnode.com"), http("https://eth.llamarpc.com")]),
    [arbitrum.id]: fallback([http("https://arb1.arbitrum.io/rpc"), http("https://arbitrum-one-rpc.publicnode.com")]),
    [avalanche.id]: fallback([http("https://api.avax.network/ext/bc/C/rpc"), http("https://avalanche-c-chain-rpc.publicnode.com")]),
    [monad.id]: fallback([http("https://rpc.monad.xyz"), http("https://rpc1.monad.xyz")]),
    [hyperEvm.id]: http("https://rpc.hyperliquid.xyz/evm"),
    [robinhoodTestnet.id]: IS_MAIN ? http("https://rpc.testnet.chain.robinhood.com") : rh("https://rpc.testnet.chain.robinhood.com"),
    [baseSepolia.id]: http("https://sepolia.base.org"),
    [arbitrumSepolia.id]: http("https://sepolia-rollup.arbitrum.io/rpc"),
    [sepolia.id]: fallback([http("https://sepolia.gateway.tenderly.co"), http("https://ethereum-sepolia-rpc.publicnode.com")]),
    [monadTestnet.id]: http("https://testnet-rpc.monad.xyz"),
    [avalancheFuji.id]: fallback([http("https://api.avax-test.network/ext/bc/C/rpc"), http("https://avalanche-fuji-c-chain-rpc.publicnode.com")]),
    [polygonAmoy.id]: fallback([http("https://polygon-amoy-bor-rpc.publicnode.com"), http("https://rpc-amoy.polygon.technology")]),
  },
  ssr: true,
});

export type ChainId = (typeof config)["chains"][number]["id"];

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
