import { createConfig, fallback, http, injected } from "wagmi";
import { arbitrumSepolia, avalancheFuji, baseSepolia, monadTestnet, polygonAmoy, robinhoodTestnet, sepolia } from "viem/chains";

export const RH = robinhoodTestnet.id; // 46630, source chain
export const BASE = baseSepolia.id; // 84532, canary destination
export type ChainId = typeof RH | typeof BASE | typeof arbitrumSepolia.id | typeof sepolia.id | typeof monadTestnet.id | typeof avalancheFuji.id | typeof polygonAmoy.id;

export const config = createConfig({
  chains: [robinhoodTestnet, baseSepolia, arbitrumSepolia, sepolia, monadTestnet, avalancheFuji, polygonAmoy],
  connectors: [injected()],
  transports: {
    // same-origin proxy first (ISP DNS blocks), public RPC as fallback
    [RH]: fallback([http("/api/rpc/rh"), http("https://rpc.testnet.chain.robinhood.com")]),
    [BASE]: http("https://sepolia.base.org"),
    [arbitrumSepolia.id]: http("https://sepolia-rollup.arbitrum.io/rpc"),
    [sepolia.id]: fallback([http("https://sepolia.gateway.tenderly.co"), http("https://ethereum-sepolia-rpc.publicnode.com")]),
    [monadTestnet.id]: http("https://testnet-rpc.monad.xyz"),
    [avalancheFuji.id]: fallback([http("https://api.avax-test.network/ext/bc/C/rpc"), http("https://avalanche-fuji-c-chain-rpc.publicnode.com")]),
    [polygonAmoy.id]: fallback([http("https://polygon-amoy-bor-rpc.publicnode.com"), http("https://rpc-amoy.polygon.technology")]),
  },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
