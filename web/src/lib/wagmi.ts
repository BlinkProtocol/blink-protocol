import { createConfig, fallback, http, injected } from "wagmi";
import { baseSepolia, robinhoodTestnet } from "viem/chains";

export const RH = robinhoodTestnet.id; // 46630, source chain
export const BASE = baseSepolia.id; // 84532, destination chain
export type ChainId = typeof RH | typeof BASE;

export const config = createConfig({
  chains: [robinhoodTestnet, baseSepolia],
  connectors: [injected()],
  transports: {
    // same-origin proxy first (ISP DNS blocks), public RPC as fallback
    [RH]: fallback([http("/api/rpc/rh"), http("https://rpc.testnet.chain.robinhood.com")]),
    [BASE]: http("https://sepolia.base.org"),
  },
  ssr: true,
});

declare module "wagmi" {
  interface Register {
    config: typeof config;
  }
}
