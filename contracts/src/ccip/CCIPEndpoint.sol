// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Client} from "./Client.sol";
import {IRouterClient, IAny2EVMMessageReceiver} from "./IRouterClient.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";

/// @notice Router-gated CCIP receiver + allowlist of (sourceSelector => peer contract).
abstract contract CCIPEndpoint is IAny2EVMMessageReceiver, IERC165 {
    error InvalidRouter(address caller);
    error PeerNotAllowed(uint64 selector, address sender);

    IRouterClient public immutable router;
    mapping(uint64 => address) public peer; // remote Blink contract per chain selector
    uint256 public gasLimit = 500_000;

    event PeerSet(uint64 indexed selector, address peer);

    constructor(address _router) {
        router = IRouterClient(_router);
    }

    function supportsInterface(bytes4 id) public view virtual override returns (bool) {
        return id == type(IAny2EVMMessageReceiver).interfaceId || id == type(IERC165).interfaceId;
    }

    function ccipReceive(Client.Any2EVMMessage calldata m) external override {
        if (msg.sender != address(router)) revert InvalidRouter(msg.sender);
        address s = abi.decode(m.sender, (address));
        if (s == address(0) || peer[m.sourceChainSelector] != s) revert PeerNotAllowed(m.sourceChainSelector, s);
        _ccipReceive(m);
    }

    function _ccipReceive(Client.Any2EVMMessage calldata m) internal virtual;

    function _build(uint64 dest, bytes memory data) internal view returns (Client.EVM2AnyMessage memory msg_) {
        msg_ = Client.EVM2AnyMessage({
            receiver: abi.encode(peer[dest]),
            data: data,
            tokenAmounts: new Client.EVMTokenAmount[](0),
            feeToken: address(0),
            extraArgs: Client._argsToBytes(Client.GenericExtraArgsV2({gasLimit: gasLimit, allowOutOfOrderExecution: true}))
        });
    }

    /// @dev pays native fee, refunds the excess to `refundTo`.
    function _send(uint64 dest, bytes memory data, address refundTo) internal returns (bytes32 id) {
        if (peer[dest] == address(0)) revert PeerNotAllowed(dest, address(0));
        Client.EVM2AnyMessage memory m = _build(dest, data);
        uint256 fee = router.getFee(dest, m);
        if (msg.value < fee) revert IRouterClient.InsufficientFeeTokenAmount();
        id = router.ccipSend{value: fee}(dest, m);
        if (msg.value > fee) {
            (bool ok,) = refundTo.call{value: msg.value - fee}("");
            require(ok, "REFUND");
        }
    }

    function _quote(uint64 dest, bytes memory data) internal view returns (uint256) {
        return router.getFee(dest, _build(dest, data));
    }
}
