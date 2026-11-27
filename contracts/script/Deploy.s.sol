// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {BlinkLockbox} from "../src/rh/BlinkLockbox.sol";
import {BlinkSender} from "../src/rh/BlinkSender.sol";
import {BlinkAdapter} from "../src/dest/BlinkAdapter.sol";
import {BlinkStockToken} from "../src/dest/BlinkStockToken.sol";
import {BlinkVault} from "../src/dest/BlinkVault.sol";
import {BlinkPriceRelay} from "../src/dest/BlinkPriceRelay.sol";
import {BlinkCreditMarket} from "../src/dest/BlinkCreditMarket.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// Step 1 (RH testnet):  forge script script/Deploy.s.sol:DeployRH   --rpc-url rh_testnet   --broadcast
/// Step 2 (Base Sepolia):forge script script/Deploy.s.sol:DeployBase --rpc-url base_sepolia --broadcast
/// Step 3 (RH testnet):  forge script script/Deploy.s.sol:WireRH     --rpc-url rh_testnet   --broadcast
contract DeployRH is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address admin = vm.addr(pk);
        vm.startBroadcast(pk);
        BlinkLockbox lb = new BlinkLockbox(admin);
        BlinkSender s = new BlinkSender(vm.envAddress("RH_CCIP_ROUTER"), lb, admin);
        lb.grantRole(lb.SENDER_ROLE(), address(s));
        vm.stopBroadcast();
        console2.log("BLINK_LOCKBOX=", address(lb));
        console2.log("BLINK_SENDER=", address(s));
    }
}

contract DeployBase is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address admin = vm.addr(pk);
        address official = vm.envAddress("RH_OFFICIAL_TOKEN"); // e.g. NVDA stock token on RH testnet
        string memory ticker = vm.envString("TICKER");
        vm.startBroadcast(pk);
        BlinkAdapter a = new BlinkAdapter(vm.envAddress("BASE_CCIP_ROUTER"), uint64(vm.envUint("RH_CHAIN_SELECTOR")), admin);
        BlinkStockToken r = new BlinkStockToken(ticker, 18, 46630, official, admin);
        BlinkVault v = new BlinkVault(r, ticker);
        r.grantRole(r.MINTER_ROLE(), address(a));
        a.listVault(address(v), official, true);
        a.setPeer(uint64(vm.envUint("RH_CHAIN_SELECTOR")), vm.envAddress("BLINK_SENDER"));
        BlinkPriceRelay pr = new BlinkPriceRelay(admin);
        BlinkCreditMarket m = new BlinkCreditMarket(v, IERC20(vm.envAddress("BASE_USDC")), pr, 3500, 5000, 0.05e18, admin);
        vm.stopBroadcast();
        console2.log("BLINK_ADAPTER=", address(a));
        console2.log("RECEIPT=", address(r));
        console2.log("VAULT=", address(v));
        console2.log("PRICE_RELAY=", address(pr));
        console2.log("CREDIT_MARKET=", address(m));
    }
}

/// Any destination chain (used by script/deploy-chain.sh). Reads DEST_CCIP_ROUTER and optional DEST_USDC:
/// when DEST_USDC is unset or zero the chain is vault-only (no credit market).
contract DeployDest is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        address admin = vm.addr(pk);
        address official = vm.envAddress("RH_OFFICIAL_TOKEN");
        string memory ticker = vm.envString("TICKER");
        uint64 rh = uint64(vm.envUint("RH_CHAIN_SELECTOR"));
        address usdc = vm.envOr("DEST_USDC", address(0));
        vm.startBroadcast(pk);
        BlinkAdapter a = new BlinkAdapter(vm.envAddress("DEST_CCIP_ROUTER"), rh, admin);
        BlinkStockToken r = new BlinkStockToken(ticker, 18, 46630, official, admin);
        BlinkVault v = new BlinkVault(r, ticker);
        r.grantRole(r.MINTER_ROLE(), address(a));
        a.listVault(address(v), official, true);
        a.setPeer(rh, vm.envAddress("BLINK_SENDER"));
        BlinkPriceRelay pr = new BlinkPriceRelay(admin);
        address m;
        if (usdc != address(0)) {
            m = address(new BlinkCreditMarket(v, IERC20(usdc), pr, 3500, 5000, 0.05e18, admin));
        }
        vm.stopBroadcast();
        console2.log("BLINK_ADAPTER=", address(a));
        console2.log("RECEIPT=", address(r));
        console2.log("VAULT=", address(v));
        console2.log("PRICE_RELAY=", address(pr));
        console2.log("CREDIT_MARKET=", m);
    }
}

/// Wires one destination into the RH sender (peer + TSLA route).
contract WireRHDest is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        uint64 dest = uint64(vm.envUint("DEST_CHAIN_SELECTOR"));
        BlinkSender s = BlinkSender(payable(vm.envAddress("BLINK_SENDER")));
        vm.startBroadcast(pk);
        s.setPeer(dest, vm.envAddress("DEST_ADAPTER"));
        s.setRoute(vm.envAddress("RH_OFFICIAL_TOKEN"), dest, vm.envAddress("DEST_VAULT"), true, 1_000e18, 1 days);
        vm.stopBroadcast();
    }
}

contract WireRH is Script {
    function run() external {
        uint256 pk = vm.envUint("PRIVATE_KEY");
        uint64 base = uint64(vm.envUint("BASE_CHAIN_SELECTOR"));
        BlinkSender s = BlinkSender(payable(vm.envAddress("BLINK_SENDER")));
        vm.startBroadcast(pk);
        s.setPeer(base, vm.envAddress("BLINK_ADAPTER"));
        s.setRoute(vm.envAddress("RH_OFFICIAL_TOKEN"), base, vm.envAddress("VAULT"), true, 1_000e18, 1 days);
        vm.stopBroadcast();
    }
}
