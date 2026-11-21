// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {MockStock, MockUSDC, MockRouter} from "./mocks/Mocks.sol";
import {BlinkLockbox} from "../src/rh/BlinkLockbox.sol";
import {BlinkSender} from "../src/rh/BlinkSender.sol";
import {BlinkAdapter} from "../src/dest/BlinkAdapter.sol";
import {BlinkStockToken} from "../src/dest/BlinkStockToken.sol";
import {BlinkVault} from "../src/dest/BlinkVault.sol";
import {BlinkPriceRelay} from "../src/dest/BlinkPriceRelay.sol";
import {BlinkCreditMarket} from "../src/dest/BlinkCreditMarket.sol";
import {BlinkDepositPayload} from "../src/BlinkTypes.sol";

/// Both "chains" live in one EVM; two MockRouters stand in for CCIP.
abstract contract BlinkBase is Test {
    uint64 constant RH = 2032988798112970440;   // RH testnet selector
    uint64 constant BASE = 10344971235874465080; // Base Sepolia selector

    address admin = address(this);
    address budi = makeAddr("budi");
    address lender = makeAddr("lender");

    MockRouter rhRouter; MockRouter baseRouter;
    MockStock nvda; MockUSDC usdc;
    BlinkLockbox lockbox; BlinkSender sender;
    BlinkAdapter adapter; BlinkStockToken bNVDA; BlinkVault bvNVDA;
    BlinkPriceRelay relay; BlinkCreditMarket market;

    receive() external payable {}

    function setUp() public virtual {
        vm.warp(1_800_000_000);
        rhRouter = new MockRouter(RH); baseRouter = new MockRouter(BASE);
        rhRouter.link(BASE, baseRouter); baseRouter.link(RH, rhRouter);

        nvda = new MockStock("NVIDIA Stock Token", "NVDA");
        usdc = new MockUSDC();

        lockbox = new BlinkLockbox(admin);
        sender = new BlinkSender(address(rhRouter), lockbox, admin);
        lockbox.grantRole(lockbox.SENDER_ROLE(), address(sender));

        adapter = new BlinkAdapter(address(baseRouter), RH, admin);
        bNVDA = new BlinkStockToken("NVDA", 18, 46630, address(nvda), admin);
        bvNVDA = new BlinkVault(bNVDA, "NVDA");
        bNVDA.grantRole(bNVDA.MINTER_ROLE(), address(adapter));
        adapter.listVault(address(bvNVDA), address(nvda), true);

        sender.setPeer(BASE, address(adapter));
        adapter.setPeer(RH, address(sender));
        sender.setRoute(address(nvda), BASE, address(bvNVDA), true, 1_000e18, 1 days);

        relay = new BlinkPriceRelay(admin);
        relay.relay(200e8, block.timestamp, 1, false); // $200 example
        relay.setSession(true);
        // megacap example params: LTV 35%, liq 50%, 5% APR
        market = new BlinkCreditMarket(bvNVDA, usdc, relay, 3500, 5000, 0.05e18, admin);

        usdc.mint(lender, 1_000_000e6);
        vm.startPrank(lender); usdc.approve(address(market), type(uint256).max); market.supply(100_000e6); vm.stopPrank();

        nvda.mint(budi, 100e18);
        vm.deal(budi, 10 ether);
    }

    function payload(uint256 amt, uint256 minShares, bytes32 corr) internal view returns (BlinkDepositPayload memory) {
        return BlinkDepositPayload(address(bvNVDA), bytes32(uint256(uint160(budi))), amt, minShares, 0, corr);
    }

    function deposit(uint256 amt) internal returns (bytes32 id) {
        vm.startPrank(budi);
        nvda.approve(address(sender), amt);
        id = sender.depositOneClick{value: 0.01 ether}(address(nvda), BASE, payload(amt, 0, "c1"));
        vm.stopPrank();
        rhRouter.deliverNext();
    }
}
