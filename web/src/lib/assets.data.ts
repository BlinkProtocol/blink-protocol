// Generated asset data for the network this build serves. No "use client": safe for route handlers and client code alike.
import * as MAIN from "./assets.mainnet.gen";
import * as TEST from "./assets.testnet.gen";
import { IS_MAIN } from "./net";

export const { ASSET_META, POS } = IS_MAIN ? MAIN : TEST;
