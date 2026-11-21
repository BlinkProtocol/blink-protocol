// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {BlinkBase} from "./Base.t.sol";
import {MockStock, MockRouter} from "./mocks/Mocks.sol";
import {BlinkSender} from "../src/rh/BlinkSender.sol";
import {BlinkAdapter} from "../src/dest/BlinkAdapter.sol";
import {BlinkVault} from "../src/dest/BlinkVault.sol";
import {BlinkStockToken} from "../src/dest/BlinkStockToken.sol";
import {BlinkLockbox} from "../src/rh/BlinkLockbox.sol";
import {BlinkDepositPayload} from "../src/BlinkTypes.sol";

/// Random deposits / redeems / deliveries / issuer pauses / retries.
contract Handler is Test {
    BlinkBase b;
    MockStock nvda; BlinkSender sender; BlinkAdapter adapter; BlinkVault vault; BlinkStockToken rcpt;
    MockRouter rh; MockRouter base; BlinkLockbox lockbox;
    address[] users;
    bytes32[] queued;

    constructor(MockStock n, BlinkSender s, BlinkAdapter a, BlinkVault v, MockRouter r1, MockRouter r2, BlinkLockbox l) {
        (nvda, sender, adapter, vault, rh, base, lockbox) = (n, s, a, v, r1, r2, l);
        rcpt = BlinkStockToken(v.asset());
        for (uint256 i; i < 3; i++) {
            address u = address(uint160(0x1000 + i));
            users.push(u); n.mint(u, 1_000e18); vm.deal(u, 100 ether);
        }
    }

    function depositOne(uint256 ui, uint256 amt, bool badMin) external {
        address u = users[ui % 3];
        amt = bound(amt, 1, 50e18);
        if (nvda.balanceOf(u) < amt || nvda.paused()) return;
        vm.startPrank(u);
        nvda.approve(address(sender), amt);
        try sender.depositOneClick{value: 0.01 ether}(address(nvda), 10344971235874465080,
            BlinkDepositPayload(address(vault), bytes32(uint256(uint160(u))), amt, badMin ? type(uint256).max : 0, 0, "f")) returns (bytes32 id) {
            queued.push(id);
        } catch {}
        vm.stopPrank();
    }

    function deliverRH() external { if (rh.pending() > 0) rh.deliverNext(); }
    function deliverBase() external { if (base.pending() > 0) base.deliverNext(); }

    function redeem(uint256 ui, uint256 sh) external {
        address u = users[ui % 3];
        uint256 bal = vault.balanceOf(u);
        if (bal == 0) return;
        sh = bound(sh, 1, bal);
        vm.startPrank(u);
        uint256 assets = vault.redeem(sh, u, u);
        if (assets > 0) {
            rcpt.approve(address(adapter), assets);
            adapter.redeemOneClick{value: 0.01 ether}(address(vault), assets, u, "r");
        }
        vm.stopPrank();
    }

    function refund(uint256 i) external {
        if (queued.length == 0) return;
        bytes32 id = queued[i % queued.length];
        (bool ok,) = adapter.checkRefundEligibility(id);
        if (ok) adapter.refundFailedMessage{value: 0.01 ether}(id);
    }

    function toggleIssuerPause(bool p) external { nvda.setPaused(p); }

    function retry(uint256 i) external {
        if (nvda.paused() || queued.length == 0) return;
        // retries are keyed by return-leg ids; try a range of recent ones
        try lockbox.retryRelease(keccak256(abi.encode(uint64(10344971235874465080), i % 64 + 1))) {} catch {}
    }

    receive() external payable {}
}

contract BlinkInvariant is BlinkBase {
    Handler h;

    function setUp() public override {
        super.setUp();
        sender.setRoute(address(nvda), BASE, address(bvNVDA), true, type(uint128).max, 0);
        h = new Handler(nvda, sender, adapter, bvNVDA, rhRouter, baseRouter, lockbox);
        vm.deal(address(h), 1000 ether);
        targetContract(address(h));
    }

    /// invariant: locked >= outstanding + inFlight, and the real balance backs it
    function invariant_lockedCoversOutstandingPlusInFlight() public view {
        address t = address(nvda);
        assertGe(lockbox.locked(t), lockbox.outstanding(t) + lockbox.inFlight(t));
        assertGe(nvda.balanceOf(address(lockbox)), lockbox.outstanding(t) + lockbox.inFlight(t));
    }

    /// receipts in circulation never exceed what RH counts as outstanding to Base
    function invariant_receiptsBackedByLockbox() public view {
        assertLe(bNVDA.totalSupply(), lockbox.outstandingOn(address(nvda), BASE));
    }
}
