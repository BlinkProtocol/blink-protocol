// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title BlinkTestStock - TESTNET-ONLY stand-in for a stock token that has no official Robinhood token on testnet.
/// @notice NOT a Robinhood token, NOT backed by any share, worthless. Exists only so the Blink flow can be tested
/// for a ticker whose official token is mainnet-only (e.g. ANT). On mainnet Blink routes the official token instead.
contract BlinkTestStock is ERC20 {
    uint256 public constant DRIP = 5e18;
    uint256 public constant COOLDOWN = 1 days;
    mapping(address => uint256) public lastDrip;

    constructor(string memory ticker, address to, uint256 initial)
        ERC20(string.concat("Test ", ticker, " (testnet stand-in, not a Robinhood token)"), string.concat("t", ticker))
    {
        _mint(to, initial);
    }

    /// @notice testnet faucet: 5 tokens per address per day.
    function drip() external {
        require(block.timestamp >= lastDrip[msg.sender] + COOLDOWN, "COOLDOWN");
        lastDrip[msg.sender] = block.timestamp;
        _mint(msg.sender, DRIP);
    }
}
