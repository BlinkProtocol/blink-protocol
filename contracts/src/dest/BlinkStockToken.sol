// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/// @title BlinkStockToken (bTICKER) - receipt for an official stock token locked on Robinhood Chain.
/// @notice NOT the official token. Minter = BlinkAdapter only.
contract BlinkStockToken is ERC20, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant SYNC_ROLE = keccak256("SYNC_ROLE");

    uint256 public immutable sourceChainId;
    address public immutable sourceToken;
    uint8 private immutable _dec;
    uint256 public uiMultiplier = 1e18;

    event MultiplierSynced(address indexed receipt, uint256 oldM, uint256 newM, uint256 effectiveAt);

    constructor(string memory ticker, uint8 dec, uint256 _srcChainId, address _srcToken, address admin)
        ERC20(string.concat("Blink ", ticker, " Receipt"), string.concat("b", ticker))
    {
        _dec = dec;
        sourceChainId = _srcChainId;
        sourceToken = _srcToken;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
    }

    function decimals() public view override returns (uint8) { return _dec; }

    function mint(address to, uint256 amount) external onlyRole(MINTER_ROLE) { _mint(to, amount); }
    function burn(address from, uint256 amount) external onlyRole(MINTER_ROLE) {
        if (from != msg.sender) _spendAllowance(from, msg.sender, amount);
        _burn(from, amount);
    }

    function setUiMultiplier(uint256 m, uint256 effectiveAt) external onlyRole(SYNC_ROLE) {
        emit MultiplierSynced(address(this), uiMultiplier, m, effectiveAt);
        uiMultiplier = m;
    }

    function balanceOfUI(address a) external view returns (uint256) { return balanceOf(a) * uiMultiplier / 1e18; }
    function officialSourceToken() external view returns (uint256, address) { return (sourceChainId, sourceToken); }
}
