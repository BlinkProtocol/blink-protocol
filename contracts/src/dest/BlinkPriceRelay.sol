// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Reason} from "../BlinkTypes.sol";

/// @title BlinkPriceRelay + SessionGuard (one ticker, one destination).
/// @notice Holds the last relayed price of the official token (8 decimals) and session state.
/// Fail-closed: borrow / liquidate need an open session, fresh price, oracle not paused.
contract BlinkPriceRelay is AccessControl {
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");
    enum Gate { Deposit, Redeem, Borrow, Liquidate }

    int256 public price;          // USD, 8 decimals
    uint256 public updatedAt;
    uint80 public srcRound;
    bool public oraclePaused;
    bool public sessionOpen;
    uint256 public sessionOpenedAt;
    uint256 public maxAge = 30 minutes;
    uint256 public gapBuffer = 15 minutes;

    event PriceRelayed(int256 price, uint256 srcUpdatedAt, uint80 srcRound, bool oraclePaused);
    event SessionSet(bool open, uint256 at);

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(RELAYER_ROLE, admin);
    }

    function relay(int256 p, uint256 srcUpdatedAt, uint80 round, bool paused_) external onlyRole(RELAYER_ROLE) {
        require(srcUpdatedAt <= block.timestamp && srcUpdatedAt >= updatedAt, "STALE_ORDER");
        if (!paused_) require(p > 0, "PRICE");
        (price, updatedAt, srcRound, oraclePaused) = (paused_ ? price : p, srcUpdatedAt, round, paused_);
        emit PriceRelayed(p, srcUpdatedAt, round, paused_);
    }

    function setSession(bool open) external onlyRole(RELAYER_ROLE) {
        if (open && !sessionOpen) sessionOpenedAt = block.timestamp;
        sessionOpen = open;
        emit SessionSet(open, block.timestamp);
    }

    function setParams(uint256 _maxAge, uint256 _gap) external onlyRole(DEFAULT_ADMIN_ROLE) {
        (maxAge, gapBuffer) = (_maxAge, _gap);
    }

    function latest() external view returns (int256, uint256, bool, uint80) {
        return (price, updatedAt, oraclePaused, srcRound);
    }

    function isFresh(uint256 age) public view returns (bool) {
        return updatedAt != 0 && block.timestamp - updatedAt <= age;
    }

    function can(Gate g) external view returns (bool ok, bytes32 reason) {
        if (g == Gate.Deposit || g == Gate.Redeem) {
            if (oraclePaused && g == Gate.Deposit) return (false, Reason.ORACLE_PAUSED);
            return (true, 0);
        }
        if (price <= 0) return (false, Reason.FEED_PENDING);
        if (oraclePaused) return (false, Reason.ORACLE_PAUSED);
        if (!sessionOpen) return (false, Reason.SESSION_CLOSED);
        if (!isFresh(maxAge)) return (false, Reason.STALE_FEED);
        if (g == Gate.Liquidate && block.timestamp < sessionOpenedAt + gapBuffer) return (false, "GAP_BUFFER");
        return (true, 0);
    }
}
