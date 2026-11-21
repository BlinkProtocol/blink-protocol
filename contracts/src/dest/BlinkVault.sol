// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC4626} from "@openzeppelin/contracts/token/ERC20/extensions/ERC4626.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/// @title BlinkVault (bvTICKER) - synchronous single-asset ERC-4626 over the bTICKER receipt.
contract BlinkVault is ERC4626 {
    string public officialTicker;

    constructor(IERC20 receipt, string memory ticker)
        ERC20(string.concat("Blink ", ticker, " Vault Receipt"), string.concat("bv", ticker))
        ERC4626(receipt)
    {
        officialTicker = ticker;
    }

    /// @dev virtual-share offset mitigates first-depositor inflation.
    function _decimalsOffset() internal pure override returns (uint8) { return 3; }
}
