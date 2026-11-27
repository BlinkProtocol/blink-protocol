// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {BlinkBase} from "./Base.t.sol";
import {MockStock} from "./mocks/Mocks.sol";
import {BlinkStockToken} from "../src/dest/BlinkStockToken.sol";
import {BlinkVault} from "../src/dest/BlinkVault.sol";
import {BlinkTestStock} from "../src/rh/BlinkTestStock.sol";
import {BlinkDepositPayload, Blink, Reason} from "../src/BlinkTypes.sol";

/// A second ticker added to the SAME adapter + sender (what script/add-asset.sh does on testnet).
contract MultiAssetTest is BlinkBase {
    MockStock amd; BlinkStockToken bAMD; BlinkVault bvAMD;

    function setUp() public override {
        super.setUp();
        amd = new MockStock("AMD Stock Token", "AMD");
        bAMD = new BlinkStockToken("AMD", 18, 46630, address(amd), admin);
        bvAMD = new BlinkVault(bAMD, "AMD");
        bAMD.grantRole(bAMD.MINTER_ROLE(), address(adapter));
        adapter.listVault(address(bvAMD), address(amd), true);
        sender.setRoute(address(amd), BASE, address(bvAMD), true, 1_000e18, 1 days);
        amd.mint(budi, 50e18);
    }

    function _dep(MockStock t, BlinkVault v, uint256 amt) internal returns (bytes32 id) {
        vm.startPrank(budi);
        t.approve(address(sender), amt);
        id = sender.depositOneClick{value: 0.01 ether}(address(t), BASE,
            BlinkDepositPayload(address(v), bytes32(uint256(uint160(budi))), amt, 0, 0, "m"));
        vm.stopPrank();
        rhRouter.deliverNext();
    }

    function test_twoTickers_oneAdapter_separateBooks() public {
        deposit(10e18);
        _dep(amd, bvAMD, 4e18);
        assertGt(bvNVDA.balanceOf(budi), 0);
        assertGt(bvAMD.balanceOf(budi), 0);
        assertEq(bAMD.totalSupply(), 4e18);
        assertEq(bNVDA.totalSupply(), 10e18);
        assertEq(lockbox.locked(address(amd)), 4e18);
        assertEq(lockbox.locked(address(nvda)), 10e18);

        // redeem AMD only: releases AMD, NVDA book untouched
        vm.startPrank(budi);
        bvAMD.redeem(bvAMD.balanceOf(budi), budi, budi);
        bAMD.approve(address(adapter), 4e18);
        adapter.redeemOneClick{value: 0.01 ether}(address(bvAMD), 4e18, budi, "r");
        vm.stopPrank();
        baseRouter.deliverNext();
        assertEq(amd.balanceOf(budi), 50e18);
        assertEq(lockbox.locked(address(amd)), 0);
        assertEq(lockbox.locked(address(nvda)), 10e18);
    }

    function test_cannotRouteTokenIntoAnotherTickersVault() public {
        // AMD route points to bvAMD; sending AMD with the NVDA vault is refused on RH
        vm.startPrank(budi);
        amd.approve(address(sender), 1e18);
        vm.expectRevert(abi.encodeWithSelector(Blink.selector, Reason.VAULT_NOT_LISTED));
        sender.depositOneClick{value: 0.01 ether}(address(amd), BASE,
            BlinkDepositPayload(address(bvNVDA), bytes32(uint256(uint160(budi))), 1e18, 0, 0, "x"));
        vm.stopPrank();
    }

    function test_testStock_isLabelled_andDrips() public {
        BlinkTestStock t = new BlinkTestStock("ANT", admin, 100e18);
        assertEq(t.symbol(), "tANT");
        assertEq(t.name(), "Test ANT (testnet stand-in, not a Robinhood token)");
        vm.prank(budi); t.drip();
        assertEq(t.balanceOf(budi), 5e18);
        vm.prank(budi); vm.expectRevert(bytes("COOLDOWN"));
        t.drip();
    }
}
