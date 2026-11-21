// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice abi.encode of 6 words = 192 bytes.
struct BlinkDepositPayload {
    address vault;
    bytes32 beneficiary;
    uint256 amount;
    uint256 minimumShares;
    uint256 packedFlags;
    bytes32 corrId;
}

/// @dev Return-leg messages (destination -> RH): op, officialToken, to, amount, corrId = 160 bytes.
library BlinkOps {
    uint8 internal constant REDEEM = 1; // receipt burned on destination, release to beneficiary
    uint8 internal constant REFUND = 2; // deposit failed on destination, release to original sender
    uint256 internal constant DEPOSIT_LEN = 192;
    uint256 internal constant RETURN_LEN = 160;
}

/// @notice Reason codes.
library Reason {
    bytes32 internal constant SESSION_CLOSED = "SESSION_CLOSED";
    bytes32 internal constant STALE_FEED = "STALE_FEED";
    bytes32 internal constant ORACLE_PAUSED = "ORACLE_PAUSED";
    bytes32 internal constant RATE_LIMIT = "RATE_LIMIT";
    bytes32 internal constant BLINK_PAUSED = "BLINK_PAUSED";
    bytes32 internal constant INSOLVENT = "INSOLVENT";
    bytes32 internal constant AMOUNT_MISMATCH = "AMOUNT_MISMATCH";
    bytes32 internal constant MIN_SHARES = "MIN_SHARES";
    bytes32 internal constant INVALID_PAYLOAD = "INVALID_PAYLOAD";
    bytes32 internal constant INVALID_BENEFICIARY = "INVALID_BENEFICIARY";
    bytes32 internal constant VAULT_NOT_LISTED = "VAULT_NOT_LISTED";
    bytes32 internal constant LTV_EXCEEDED = "LTV_EXCEEDED";
    bytes32 internal constant HF_UNSAFE = "HF_UNSAFE";
    bytes32 internal constant INSUFFICIENT_LIQUIDITY = "INSUFFICIENT_LIQUIDITY";
    bytes32 internal constant FEE_UNPAID = "FEE_UNPAID";
    bytes32 internal constant ISSUER_BLOCKED = "ISSUER_BLOCKED";
    bytes32 internal constant FEED_PENDING = "FEED_PENDING";
}

/// @notice Every reverting check uses this so the UI can show the code (never a bare "failed").
error Blink(bytes32 reason);
