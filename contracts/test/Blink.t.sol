// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BlinkBase} from "./Base.t.sol";
import {Blink, BlinkDepositPayload} from "../src/BlinkTypes.sol";
import {Client} from "../src/ccip/Client.sol";

contract BlinkTest is BlinkBase {
    function test_oneClickDeposit_happyPath() public {
        deposit(2e18);
        assertEq(nvda.balanceOf(address(lockbox)), 2e18);
        assertEq(lockbox.locked(address(nvda)), 2e18);
        assertEq(lockbox.outstandingOn(address(nvda), BASE), 2e18);
        assertApproxEqAbs(bvNVDA.maxWithdraw(budi), 2e18, 1);
        assertGt(bvNVDA.balanceOf(budi), 0);
        assertTrue(lockbox.isSolvent(address(nvda)));
        assertEq(budi.balance, 10 ether - 0.001 ether, "excess CCIP fee refunded");
    }

    function test_names_sayReceipt() public view {
        assertEq(bNVDA.name(), "Blink NVDA Receipt");
        assertEq(bNVDA.symbol(), "bNVDA");
        assertEq(bvNVDA.symbol(), "bvNVDA");
    }

    function test_rateLimit() public {
        vm.startPrank(budi);
        nvda.mint(budi, 2000e18);
        nvda.approve(address(sender), type(uint256).max);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("RATE_LIMIT")));
        sender.depositOneClick{value: 0.01 ether}(address(nvda), BASE, payload(1001e18, 0, "c"));
        vm.stopPrank();
    }

    function test_paused_blocksDeposit() public {
        sender.pause();
        vm.startPrank(budi);
        nvda.approve(address(sender), 1e18);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("BLINK_PAUSED")));
        sender.depositOneClick{value: 0.01 ether}(address(nvda), BASE, payload(1e18, 0, "c"));
        vm.stopPrank();
    }

    function test_onlyRouterAndPeer() public {
        Client.Any2EVMMessage memory m = Client.Any2EVMMessage({
            messageId: bytes32("x"), sourceChainSelector: RH, sender: abi.encode(address(sender)),
            data: "", destTokenAmounts: new Client.EVMTokenAmount[](0)
        });
        vm.expectRevert(abi.encodeWithSignature("InvalidRouter(address)", address(this)));
        adapter.ccipReceive(m);
        // right router, wrong peer
        m.sender = abi.encode(address(0xBEEF));
        vm.prank(address(baseRouter));
        vm.expectRevert(abi.encodeWithSignature("PeerNotAllowed(uint64,address)", RH, address(0xBEEF)));
        adapter.ccipReceive(m);
    }

    function test_minShares_failsSafely_thenRefundToOriginalSender() public {
        vm.startPrank(budi);
        nvda.approve(address(sender), 5e18);
        bytes32 id = sender.depositOneClick{value: 0.01 ether}(address(nvda), BASE, payload(5e18, type(uint256).max, "c2"));
        vm.stopPrank();
        rhRouter.deliverNext(); // must NOT revert to router
        assertEq(bNVDA.totalSupply(), 0, "no receipt minted");
        (,,, uint256 amt,, bytes32 reason, bool settled) = adapter.failed(id);
        assertEq(amt, 5e18); assertEq(reason, bytes32("MIN_SHARES")); assertFalse(settled);

        uint256 before = nvda.balanceOf(budi);
        adapter.refundFailedMessage{value: 0.01 ether}(id);
        baseRouter.deliverNext();
        assertEq(nvda.balanceOf(budi), before + 5e18);
        assertEq(lockbox.locked(address(nvda)), 0);
        assertEq(lockbox.outstanding(address(nvda)), 0);
        vm.expectRevert(bytes("NOT_REFUNDABLE"));
        adapter.refundFailedMessage{value: 0.01 ether}(id);
    }

    function test_unlistedVault_failsSafely() public {
        adapter.listVault(address(bvNVDA), address(nvda), false);
        bytes32 id = deposit(1e18);
        (,,,,, bytes32 reason,) = adapter.failed(id);
        assertEq(reason, bytes32("VAULT_NOT_LISTED"));
    }

    function test_borrow_repay_unwrap() public {
        deposit(2e18); // 2 NVDA * $200 = $400 -> limit $140
        uint256 shares = bvNVDA.balanceOf(budi);
        vm.startPrank(budi);
        bvNVDA.approve(address(market), shares);
        market.depositCollateral(shares);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("LTV_EXCEEDED")));
        market.borrow(141e6);
        market.borrow(100e6);
        assertEq(usdc.balanceOf(budi), 100e6);
        assertApproxEqRel(market.healthFactor(budi), 2e18, 1e15); // 400*0.5/100
        // cannot pull collateral out while in debt
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("LTV_EXCEEDED")));
        market.withdrawCollateral(shares);

        vm.warp(block.timestamp + 30 days);
        uint256 d = market.debtOf(budi);
        assertGt(d, 100e6);
        usdc.mint(budi, 10e6);
        usdc.approve(address(market), type(uint256).max);
        market.repay(type(uint256).max);
        assertEq(market.debtOf(budi), 0);
        market.withdrawCollateral(shares);

        // exit to RH
        uint256 assets = bvNVDA.redeem(shares, budi, budi);
        bNVDA.approve(address(adapter), assets);
        adapter.redeemOneClick{value: 0.01 ether}(address(bvNVDA), assets, budi, "out");
        vm.stopPrank();
        baseRouter.deliverNext();
        assertEq(nvda.balanceOf(budi), 98e18 + assets);
        assertTrue(lockbox.isSolvent(address(nvda)));
        assertEq(lockbox.outstanding(address(nvda)), 2e18 - assets);
    }

    function test_session_closed_blocksBorrow_allowsRepay() public {
        deposit(2e18);
        vm.startPrank(budi);
        bvNVDA.approve(address(market), type(uint256).max);
        market.depositCollateral(bvNVDA.balanceOf(budi));
        market.borrow(50e6);
        vm.stopPrank();
        relay.setSession(false);
        vm.startPrank(budi);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("SESSION_CLOSED")));
        market.borrow(1e6);
        usdc.approve(address(market), type(uint256).max);
        market.repay(10e6); // always allowed
        vm.stopPrank();
    }

    function test_staleFeed_and_oraclePaused() public {
        deposit(2e18);
        vm.startPrank(budi);
        bvNVDA.approve(address(market), type(uint256).max);
        market.depositCollateral(bvNVDA.balanceOf(budi));
        vm.warp(block.timestamp + 31 minutes);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("STALE_FEED")));
        market.borrow(1e6);
        vm.stopPrank();
        relay.relay(0, block.timestamp, 2, true);
        vm.prank(budi);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("ORACLE_PAUSED")));
        market.borrow(1e6);
    }

    function test_liquidation_respectsGapBuffer() public {
        deposit(2e18);
        vm.startPrank(budi);
        bvNVDA.approve(address(market), type(uint256).max);
        market.depositCollateral(bvNVDA.balanceOf(budi));
        market.borrow(140e6);
        vm.stopPrank();
        // weekend: price falls, session closed -> no liquidation
        relay.setSession(false);
        relay.relay(120e8, block.timestamp, 2, false); // HF = 240*0.5/140 < 1
        assertLt(market.healthFactor(budi), 1e18);
        address liq = makeAddr("liq");
        usdc.mint(liq, 1000e6);
        vm.startPrank(liq);
        usdc.approve(address(market), type(uint256).max);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("SESSION_CLOSED")));
        market.liquidate(budi, 70e6);
        vm.stopPrank();
        // open, still inside gap buffer
        relay.setSession(true);
        vm.prank(liq);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, bytes32("GAP_BUFFER")));
        market.liquidate(budi, 70e6);
        vm.warp(block.timestamp + 16 minutes);
        relay.relay(120e8, block.timestamp, 3, false);
        vm.prank(liq);
        uint256 seized = market.liquidate(budi, 70e6);
        assertGt(seized, 0);
        assertGt(bvNVDA.balanceOf(liq), 0);
    }

    function test_issuerPause_queuesRelease_neverLoses() public {
        deposit(2e18);
        vm.startPrank(budi);
        uint256 assets = bvNVDA.redeem(bvNVDA.balanceOf(budi), budi, budi);
        bNVDA.approve(address(adapter), assets);
        adapter.redeemOneClick{value: 0.01 ether}(address(bvNVDA), assets, budi, "out");
        vm.stopPrank();
        nvda.setPaused(true);
        bytes32 id = baseRouter.deliverNext();
        assertEq(lockbox.inFlight(address(nvda)), assets);
        assertTrue(lockbox.isSolvent(address(nvda)));
        nvda.setPaused(false);
        lockbox.retryRelease(id);
        assertEq(lockbox.inFlight(address(nvda)), 0);
        assertEq(nvda.balanceOf(budi), 98e18 + assets);
    }
}
