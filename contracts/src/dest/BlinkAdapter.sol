// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {CCIPEndpoint} from "../ccip/CCIPEndpoint.sol";
import {Client} from "../ccip/Client.sol";
import {BlinkStockToken} from "./BlinkStockToken.sol";
import {BlinkVault} from "./BlinkVault.sol";
import {BlinkDepositPayload, BlinkOps, Blink, Reason} from "../BlinkTypes.sol";

/// @title BlinkAdapter (destination chain)
/// @notice CCIP receiver: mint bTICKER -> BlinkVault.deposit -> bvTICKER to beneficiary, in one message.
/// Defensive: processing failures never revert to the router; they are stored and refundable.
/// Also the exit door: redeemOneClick burns bTICKER and asks RH to release the official token.
contract BlinkAdapter is CCIPEndpoint, AccessControl, Pausable {
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    uint64 public immutable homeSelector; // Robinhood Chain selector

    struct Listing { bool listed; address officialToken; }
    mapping(address => Listing) public vaults; // vault => listing

    struct Failed { address vault; address origSender; address officialToken; uint256 amount; bytes32 corrId; bytes32 reason; bool settled; }
    mapping(bytes32 => Failed) public failed;

    event ReceiptMinted(bytes32 indexed messageId, address receipt, uint256 amount);
    event VaultDeposited(bytes32 indexed messageId, address vault, address beneficiary, uint256 assets, uint256 shares);
    event OneClickCompleted(bytes32 indexed messageId, bytes32 indexed corrId, address beneficiary, uint256 shares);
    event MessageFailed(bytes32 indexed messageId, bytes32 reason);
    event MessageRefunded(bytes32 indexed messageId, address to, uint256 amount, bytes32 refundMessageId);
    event RedeemSent(bytes32 indexed messageId, bytes32 indexed corrId, address indexed user, address vault, uint256 amount, address beneficiaryRH);

    constructor(address _router, uint64 _home, address admin) CCIPEndpoint(_router) {
        homeSelector = _home;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(PAUSER_ROLE, admin);
    }

    function supportsInterface(bytes4 id) public view override(CCIPEndpoint, AccessControl) returns (bool) {
        return CCIPEndpoint.supportsInterface(id) || AccessControl.supportsInterface(id);
    }

    function setPeer(uint64 selector, address p) external onlyRole(DEFAULT_ADMIN_ROLE) { peer[selector] = p; emit PeerSet(selector, p); }
    function setGasLimit(uint256 g) external onlyRole(DEFAULT_ADMIN_ROLE) { gasLimit = g; }
    function listVault(address vault, address officialToken, bool on) external onlyRole(DEFAULT_ADMIN_ROLE) {
        vaults[vault] = Listing(on, officialToken);
    }
    function pause() external onlyRole(PAUSER_ROLE) { _pause(); }
    function unpause() external onlyRole(PAUSER_ROLE) { _unpause(); }

    // ---------------- inbound deposit ----------------
    function _ccipReceive(Client.Any2EVMMessage calldata m) internal override {
        // data = abi.encode(BlinkDepositPayload, officialToken, origSender) = 192 + 64
        if (m.data.length != BlinkOps.DEPOSIT_LEN + 64) {
            // unrecoverable shape: cannot know amount/sender, record for ops
            emit MessageFailed(m.messageId, Reason.INVALID_PAYLOAD);
            return;
        }
        (BlinkDepositPayload memory p, address token, address orig) = abi.decode(m.data, (BlinkDepositPayload, address, address));
        try this.process(m.messageId, p, token) {}
        catch (bytes memory err) {
            bytes32 reason = _reason(err);
            failed[m.messageId] = Failed(p.vault, orig, token, p.amount, p.corrId, reason, false);
            emit MessageFailed(m.messageId, reason);
        }
    }

    /// @dev external so ccipReceive can try/catch it; only callable by self.
    function process(bytes32 id, BlinkDepositPayload memory p, address token) external {
        require(msg.sender == address(this), "SELF");
        if (paused()) revert Blink(Reason.BLINK_PAUSED);
        Listing memory l = vaults[p.vault];
        if (!l.listed || l.officialToken != token) revert Blink(Reason.VAULT_NOT_LISTED);
        if (uint256(p.beneficiary) >> 160 != 0 || p.beneficiary == bytes32(0)) revert Blink(Reason.INVALID_BENEFICIARY);
        address ben = address(uint160(uint256(p.beneficiary)));

        BlinkVault v = BlinkVault(p.vault);
        BlinkStockToken r = BlinkStockToken(v.asset());
        r.mint(address(this), p.amount);
        emit ReceiptMinted(id, address(r), p.amount);
        r.approve(address(v), p.amount);
        uint256 shares = v.deposit(p.amount, ben);
        if (shares < p.minimumShares) revert Blink(Reason.MIN_SHARES); // whole call reverts, mint undone
        emit VaultDeposited(id, address(v), ben, p.amount, shares);
        emit OneClickCompleted(id, p.corrId, ben, shares);
    }

    function _reason(bytes memory err) internal pure returns (bytes32 r) {
        if (err.length == 36 && bytes4(err) == Blink.selector) {
            assembly { r := mload(add(err, 36)) }
        } else {
            r = "PROCESSING_REVERT";
        }
    }

    // ---------------- refund: back to the ORIGINAL RH sender ----------------
    function checkRefundEligibility(bytes32 id) external view returns (bool, uint256 fee) {
        Failed memory f = failed[id];
        if (f.amount == 0 || f.settled) return (false, 0);
        return (true, _quote(homeSelector, abi.encode(BlinkOps.REFUND, f.officialToken, f.origSender, f.amount, f.corrId)));
    }

    function refundFailedMessage(bytes32 id) external payable returns (bytes32 out) {
        Failed storage f = failed[id];
        require(f.amount > 0 && !f.settled, "NOT_REFUNDABLE");
        f.settled = true;
        out = _send(homeSelector, abi.encode(BlinkOps.REFUND, f.officialToken, f.origSender, f.amount, f.corrId), msg.sender);
        emit MessageRefunded(id, f.origSender, f.amount, out);
    }

    // ---------------- exit: bvTICKER/bTICKER -> official token on RH ----------------
    function quoteRedeem(address vault, uint256 amount, address beneficiaryRH) external view returns (uint256) {
        return _quote(homeSelector, abi.encode(BlinkOps.REDEEM, vaults[vault].officialToken, beneficiaryRH, amount, bytes32(0)));
    }

    /// @notice user approves `amount` of bTICKER to this adapter (redeem vault shares first).
    function redeemOneClick(address vault, uint256 amount, address beneficiaryRH, bytes32 corrId)
        external payable returns (bytes32 id)
    {
        if (paused()) revert Blink(Reason.BLINK_PAUSED);
        Listing memory l = vaults[vault];
        if (!l.listed) revert Blink(Reason.VAULT_NOT_LISTED);
        if (amount == 0) revert Blink(Reason.INVALID_PAYLOAD);
        if (beneficiaryRH == address(0)) revert Blink(Reason.INVALID_BENEFICIARY);
        BlinkStockToken(BlinkVault(vault).asset()).burn(msg.sender, amount); // burn precedes release
        id = _send(homeSelector, abi.encode(BlinkOps.REDEEM, l.officialToken, beneficiaryRH, amount, corrId), msg.sender);
        emit RedeemSent(id, corrId, msg.sender, vault, amount, beneficiaryRH);
    }
}
