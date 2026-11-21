// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Metadata} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {BlinkVault} from "./BlinkVault.sol";
import {BlinkPriceRelay} from "./BlinkPriceRelay.sol";
import {Blink, Reason} from "../BlinkTypes.sol";

/// @title BlinkCreditMarket - isolated USDC market for ONE ticker (collateral = bvTICKER shares).
/// @notice Collateral, not leverage. HF = collateralUsd * liqThreshold / debt.
/// Lenders supply USDC and earn interest (linear rate, accrued per second via a borrow index).
contract BlinkCreditMarket is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    using Math for uint256;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");
    uint256 constant WAD = 1e18;
    uint256 constant BPS = 10_000;

    BlinkVault public immutable vault;
    IERC20 public immutable usdc;
    BlinkPriceRelay public immutable relay;
    uint256 immutable assetUnit; // 10**receipt decimals
    uint256 immutable usdcUnit;

    uint16 public ltvBps;        // e.g. 3500
    uint16 public liqBps;        // e.g. 5000
    uint16 public bonusBps = 500; // liquidation incentive
    uint256 public ratePerSec;   // WAD per second (borrow APR / 365d)

    // borrow side
    uint256 public borrowIndex = WAD;
    uint256 public lastAccrual;
    uint256 public totalDebtBase; // sum of user debt / index
    mapping(address => uint256) public collateral; // vault shares
    mapping(address => uint256) public debtBase;

    // supply side
    uint256 public totalSupplyShares;
    mapping(address => uint256) public supplyShares;

    event CollateralDeposited(address indexed user, uint256 shares);
    event CollateralWithdrawn(address indexed user, uint256 shares);
    event Borrowed(address indexed user, address indexed market, uint256 usdc, uint256 hf);
    event Repaid(address indexed user, uint256 usdc);
    event Liquidated(address indexed user, address indexed liquidator, uint256 repayUsdc, uint256 sharesSeized, bytes32 reason);
    event Supplied(address indexed lender, uint256 usdc, uint256 shares);
    event Withdrawn(address indexed lender, uint256 usdc, uint256 shares);
    event SessionBlocked(bytes32 indexed reason, uint8 gate);

    constructor(BlinkVault _vault, IERC20 _usdc, BlinkPriceRelay _relay, uint16 _ltv, uint16 _liq, uint256 aprWad, address admin) {
        require(_ltv < _liq && _liq < BPS, "PARAMS");
        vault = _vault; usdc = _usdc; relay = _relay;
        (ltvBps, liqBps) = (_ltv, _liq);
        ratePerSec = aprWad / 365 days;
        assetUnit = 10 ** IERC20Metadata(_vault.asset()).decimals();
        usdcUnit = 10 ** IERC20Metadata(address(_usdc)).decimals();
        lastAccrual = block.timestamp;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function setRisk(uint16 _ltv, uint16 _liq, uint16 _bonus, uint256 aprWad) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_ltv < _liq && _liq < BPS && _bonus < 2000, "PARAMS");
        accrue();
        (ltvBps, liqBps, bonusBps, ratePerSec) = (_ltv, _liq, _bonus, aprWad / 365 days);
    }
    function pause() external onlyRole(PAUSER_ROLE) { _pause(); }
    function unpause() external onlyRole(PAUSER_ROLE) { _unpause(); }

    // ---------------- interest ----------------
    function accrue() public {
        uint256 dt = block.timestamp - lastAccrual;
        if (dt == 0) return;
        borrowIndex = borrowIndex + borrowIndex.mulDiv(ratePerSec * dt, WAD);
        lastAccrual = block.timestamp;
    }
    function _index() internal view returns (uint256) {
        uint256 dt = block.timestamp - lastAccrual;
        return borrowIndex + borrowIndex.mulDiv(ratePerSec * dt, WAD);
    }
    function debtOf(address u) public view returns (uint256) { return debtBase[u].mulDiv(_index(), WAD, Math.Rounding.Ceil); }
    function totalDebt() public view returns (uint256) { return totalDebtBase.mulDiv(_index(), WAD, Math.Rounding.Ceil); }
    function cash() public view returns (uint256) { return usdc.balanceOf(address(this)); }
    function totalSupplied() public view returns (uint256) { return cash() + totalDebt(); }

    // ---------------- pricing ----------------
    /// USDC value of `shares` bvTICKER at the relayed official price (8 dp). Multiplier is already in the feed.
    function collateralValue(uint256 shares) public view returns (uint256) {
        uint256 assets = vault.convertToAssets(shares);
        int256 p = relay.price();
        if (p <= 0) return 0;
        return assets.mulDiv(uint256(p) * usdcUnit, assetUnit * 1e8);
    }
    function maxBorrow(address u) public view returns (uint256) {
        uint256 lim = collateralValue(collateral[u]) * ltvBps / BPS;
        uint256 d = debtOf(u);
        return lim > d ? lim - d : 0;
    }
    /// WAD; type(uint256).max when no debt
    function healthFactor(address u) public view returns (uint256) {
        uint256 d = debtOf(u);
        if (d == 0) return type(uint256).max;
        return collateralValue(collateral[u]).mulDiv(liqBps * WAD, BPS * d);
    }

    function _gate(BlinkPriceRelay.Gate g) internal {
        (bool ok, bytes32 r) = relay.can(g);
        if (!ok) { emit SessionBlocked(r, uint8(g)); revert Blink(r); }
    }

    // ---------------- lenders ----------------
    function supply(uint256 amount) external nonReentrant whenNotPaused returns (uint256 s) {
        accrue();
        uint256 ta = totalSupplied();
        s = totalSupplyShares == 0 ? amount : amount.mulDiv(totalSupplyShares, ta);
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        supplyShares[msg.sender] += s; totalSupplyShares += s;
        emit Supplied(msg.sender, amount, s);
    }
    function withdrawSupply(uint256 s) external nonReentrant returns (uint256 amount) {
        accrue();
        amount = s.mulDiv(totalSupplied(), totalSupplyShares);
        if (amount > cash()) revert Blink(Reason.INSUFFICIENT_LIQUIDITY);
        supplyShares[msg.sender] -= s; totalSupplyShares -= s;
        usdc.safeTransfer(msg.sender, amount);
        emit Withdrawn(msg.sender, amount, s);
    }

    // ---------------- borrowers ----------------
    function depositCollateral(uint256 shares) external nonReentrant {
        IERC20(address(vault)).safeTransferFrom(msg.sender, address(this), shares);
        collateral[msg.sender] += shares;
        emit CollateralDeposited(msg.sender, shares);
    }

    function withdrawCollateral(uint256 shares) external nonReentrant {
        accrue();
        collateral[msg.sender] -= shares;
        if (debtBase[msg.sender] != 0) {
            _gate(BlinkPriceRelay.Gate.Borrow); // need a trustworthy price to judge
            if (collateralValue(collateral[msg.sender]) * ltvBps / BPS < debtOf(msg.sender)) revert Blink(Reason.LTV_EXCEEDED);
        }
        IERC20(address(vault)).safeTransfer(msg.sender, shares);
        emit CollateralWithdrawn(msg.sender, shares);
    }

    function borrow(uint256 amount) external nonReentrant whenNotPaused {
        accrue();
        _gate(BlinkPriceRelay.Gate.Borrow);
        if (amount > maxBorrow(msg.sender)) revert Blink(Reason.LTV_EXCEEDED);
        if (amount > cash()) revert Blink(Reason.INSUFFICIENT_LIQUIDITY);
        uint256 b = amount.mulDiv(WAD, borrowIndex, Math.Rounding.Ceil);
        debtBase[msg.sender] += b; totalDebtBase += b;
        usdc.safeTransfer(msg.sender, amount);
        emit Borrowed(msg.sender, address(this), amount, healthFactor(msg.sender));
    }

    /// @notice always allowed (weekend, pause, stale feed)
    function repay(uint256 amount) external nonReentrant returns (uint256 paid) {
        accrue();
        paid = _repay(msg.sender, msg.sender, amount);
        emit Repaid(msg.sender, paid);
    }

    function _repay(address payer, address user, uint256 amount) internal returns (uint256 paid) {
        uint256 d = debtOf(user);
        paid = amount > d ? d : amount;
        uint256 b = paid == d ? debtBase[user] : paid.mulDiv(WAD, borrowIndex);
        debtBase[user] -= b; totalDebtBase -= b;
        usdc.safeTransferFrom(payer, address(this), paid);
    }

    function liquidate(address user, uint256 repayUsdc) external nonReentrant returns (uint256 seized) {
        accrue();
        _gate(BlinkPriceRelay.Gate.Liquidate);
        if (healthFactor(user) >= WAD) revert Blink(Reason.HF_UNSAFE);
        uint256 maxClose = debtOf(user) / 2 + 1; // close factor 50%
        if (repayUsdc > maxClose) repayUsdc = maxClose;
        uint256 paid = _repay(msg.sender, user, repayUsdc);
        // shares worth paid * (1 + bonus)
        uint256 perShare = collateralValue(10 ** vault.decimals());
        seized = paid.mulDiv((BPS + bonusBps) * 10 ** vault.decimals(), BPS * perShare);
        if (seized > collateral[user]) seized = collateral[user];
        collateral[user] -= seized;
        IERC20(address(vault)).safeTransfer(msg.sender, seized);
        emit Liquidated(user, msg.sender, paid, seized, "HF_BELOW_1");
    }
}
