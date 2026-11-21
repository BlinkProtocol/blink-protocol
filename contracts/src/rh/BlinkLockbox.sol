// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Blink, Reason} from "../BlinkTypes.sol";

/// @title BlinkLockbox (Robinhood Chain)
/// @notice Holds official stock tokens. Lock precedes mint, burn precedes release.
/// Accounting per official token:
///   outstanding  = receipts authorised on destinations (counted at send, conservative)
///   inFlight     = releases authorised by CCIP but not yet paid out (issuer paused / blocked) -> retryable
///   invariant    : locked >= outstanding + inFlight
contract BlinkLockbox is AccessControl {
    using SafeERC20 for IERC20;

    bytes32 public constant SENDER_ROLE = keccak256("SENDER_ROLE"); // BlinkSender only

    mapping(address => uint256) public locked;
    mapping(address => uint256) public outstanding;
    mapping(address => mapping(uint64 => uint256)) public outstandingOn;
    mapping(address => uint256) public inFlight;
    /// queued release: messageId => (token, to, amount)
    struct Pending { address token; address to; uint256 amount; }
    mapping(bytes32 => Pending) public pending;

    event Locked(bytes32 indexed corrId, address indexed user, address officialToken, uint256 amount, uint64 destSelector);
    event Released(bytes32 indexed messageId, address officialToken, address to, uint256 amount);
    event ReleaseQueued(bytes32 indexed messageId, address officialToken, address to, uint256 amount);
    event ShortfallDetected(address indexed officialToken, uint256 locked, uint256 outstanding);

    constructor(address admin) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    /// @dev Sender has already pulled `amount` into this contract (balance-delta measured there).
    function lock(address token, address user, uint256 amount, uint64 dest, bytes32 corrId)
        external onlyRole(SENDER_ROLE)
    {
        if (!isSolvent(token)) revert Blink(Reason.INSOLVENT);
        locked[token] += amount;
        outstanding[token] += amount;
        outstandingOn[token][dest] += amount;
        emit Locked(corrId, user, token, amount, dest);
    }

    /// @notice Called by Sender on a verified CCIP return message (receipt burned or deposit refunded).
    function release(address token, address to, uint256 amount, uint64 fromDest, bytes32 messageId)
        external onlyRole(SENDER_ROLE)
    {
        if (outstandingOn[token][fromDest] < amount) revert Blink(Reason.AMOUNT_MISMATCH);
        outstandingOn[token][fromDest] -= amount;
        outstanding[token] -= amount;
        inFlight[token] += amount;
        pending[messageId] = Pending(token, to, amount);
        _tryPay(messageId);
    }

    /// @notice Anyone can retry a queued release (e.g. after an issuer pause is lifted).
    function retryRelease(bytes32 messageId) external {
        require(pending[messageId].amount > 0, "NOTHING_PENDING");
        _tryPay(messageId);
    }

    function _tryPay(bytes32 id) internal {
        Pending memory p = pending[id];
        // fail-closed: if the official token transfer reverts, keep it queued (inFlight), never lose it
        try this.payOut(p.token, p.to, p.amount) {
            delete pending[id];
            inFlight[p.token] -= p.amount;
            locked[p.token] -= p.amount;
            emit Released(id, p.token, p.to, p.amount);
        } catch {
            emit ReleaseQueued(id, p.token, p.to, p.amount);
        }
    }

    function payOut(address token, address to, uint256 amount) external {
        require(msg.sender == address(this), "SELF");
        IERC20(token).safeTransfer(to, amount);
    }

    function isSolvent(address token) public view returns (bool) {
        // also compares to real balance: an issuer burn on the lockbox shows up here
        uint256 bal = IERC20(token).balanceOf(address(this));
        uint256 need = outstanding[token] + inFlight[token];
        return locked[token] >= need && bal >= need;
    }

    function checkSolvency(address token) external {
        if (!isSolvent(token)) emit ShortfallDetected(token, locked[token], outstanding[token]);
    }
}
