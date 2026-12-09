// Which network the site runs on. Set NEXT_PUBLIC_BLINK_NET=testnet to serve the testnet build; anything else is mainnet.
export type Net = "testnet" | "mainnet";
export const NET: Net = process.env.NEXT_PUBLIC_BLINK_NET === "testnet" ? "testnet" : "mainnet";
export const IS_MAIN = NET === "mainnet";
/** Robinhood Chain name for the current network, as shown in copy. */
export const RH_NAME = IS_MAIN ? "Robinhood Chain" : "Robinhood Chain Testnet";
