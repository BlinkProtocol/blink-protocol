// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {CCIPEndpoint} from "../ccip/CCIPEndpoint.sol";
import {Client} from "../ccip/Client.sol";
import {BlinkLockbox} from "./BlinkLockbox.sol";
import {BlinkDepositPayload, BlinkOps, Blink, Reason} from "../BlinkTypes.sol";

/// @title BlinkSender (Robinhood Chain)
/// @notice One-click entry: pause + allowlist + rate limit -> lock -> ccipSend(BlinkDepositPayload).
/// Also receives return-leg CCIP messages (redeem / refund) and releases from the lockbox.
contract BlinkSender is CCIPEndpoint, AccessControl, Pausable {
    using SafeERC20 for IERC20;

    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    BlinkLockbox public immutable lockbox;

    struct Route { address vault; bool enabled; uint128 capacity; uint128 used; uint64 windowStart; uint32 window; }
    /// officialToken => destSelector => route
    mapping(address => mapping(uint64 => Route)) public routes;

    event MessageSent(bytes32 indexed messageId, bytes32 indexed corrId, uint64 destSelector);
    event RateLimitHit(address indexed officialToken, uint64 destSelector, uint256 tried, uint256 remaining);
    event RouteSet(address indexed officialToken, uint64 indexed dest, address vault, uint128 capacity, uint32 window);

    constructor(address _router, BlinkLockbox _lockbox, address admin) CCIPEndpoint(_router) {
        lockbox = _lockbox;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function supportsInterface(bytes4 id) public view override(CCIPEndpoint, AccessControl) returns (bool) {
        return CCIPEndpoint.supportsInterface(id) || AccessControl.supportsInterface(id);
    }

    // ---------------- admin ----------------
    function setPeer(uint64 selector, address p) external onlyRole(DEFAULT_ADMIN_ROLE) { peer[selector] = p; emit PeerSet(selector, p); }
    function setGasLimit(uint256 g) external onlyRole(DEFAULT_ADMIN_ROLE) { gasLimit = g; }
    function setRoute(address token, uint64 dest, address vault, bool enabled, uint128 capacity, uint32 window)
        external onlyRole(DEFAULT_ADMIN_ROLE)
    {
        Route storage r = routes[token][dest];
        (r.vault, r.enabled, r.capacity, r.window) = (vault, enabled, capacity, window);
        emit RouteSet(token, dest, vault, capacity, window);
    }
    function pause() external onlyRole(PAUSER_ROLE) { _pause(); }
    function unpause() external onlyRole(PAUSER_ROLE) { _unpause(); }

    // ---------------- one click ----------------
    function quoteDeposit(uint64 dest, BlinkDepositPayload calldata p) external view returns (uint256 ccipFee, uint256 protocolFee) {
        return (_quote(dest, abi.encode(p, address(0), address(0))), 0);
    }

    /// @notice user approves `amount` of officialToken to this contract, then signs once.
    function depositOneClick(address token, uint64 dest, BlinkDepositPayload calldata p)
        external payable returns (bytes32 messageId)
    {
        if (paused()) revert Blink(Reason.BLINK_PAUSED);
        Route storage r = routes[token][dest];
        if (!r.enabled || r.vault != p.vault) revert Blink(Reason.VAULT_NOT_LISTED);
        if (p.amount == 0) revert Blink(Reason.INVALID_PAYLOAD);
        if (uint256(p.beneficiary) >> 160 != 0 || p.beneficiary == bytes32(0)) revert Blink(Reason.INVALID_BENEFICIARY);
        _consume(r, token, dest, p.amount);

        // measure what actually arrived (fee-on-transfer / rebasing safety) -> AMOUNT_MISMATCH otherwise
        uint256 before = IERC20(token).balanceOf(address(lockbox));
        IERC20(token).safeTransferFrom(msg.sender, address(lockbox), p.amount);
        if (IERC20(token).balanceOf(address(lockbox)) - before != p.amount) revert Blink(Reason.AMOUNT_MISMATCH);
        lockbox.lock(token, msg.sender, p.amount, dest, p.corrId);

        // the original RH sender travels with the message so a failed deposit refunds to them
        messageId = _send(dest, abi.encode(p, token, msg.sender), msg.sender);
        emit MessageSent(messageId, p.corrId, dest);
    }

    function _consume(Route storage r, address token, uint64 dest, uint256 amt) internal {
        if (r.window == 0) return; // unlimited
        if (block.timestamp >= r.windowStart + r.window) { r.windowStart = uint64(block.timestamp); r.used = 0; }
        if (r.used + amt > r.capacity) {
            emit RateLimitHit(token, dest, amt, r.capacity - r.used);
            revert Blink(Reason.RATE_LIMIT);
        }
        r.used += uint128(amt);
    }

    // ---------------- return leg ----------------
    function _ccipReceive(Client.Any2EVMMessage calldata m) internal override {
        if (m.data.length != BlinkOps.RETURN_LEN) revert Blink(Reason.INVALID_PAYLOAD);
        (uint8 op, address token, address to, uint256 amount,) = abi.decode(m.data, (uint8, address, address, uint256, bytes32));
        if (op != BlinkOps.REDEEM && op != BlinkOps.REFUND) revert Blink(Reason.INVALID_PAYLOAD);
        lockbox.release(token, to, amount, m.sourceChainSelector, m.messageId);
    }
}
