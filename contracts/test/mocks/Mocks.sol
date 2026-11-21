// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Client} from "../../src/ccip/Client.sol";
import {IRouterClient, IAny2EVMMessageReceiver} from "../../src/ccip/IRouterClient.sol";

/// Stand-in for an official RH stock token (issuer can pause / block).
contract MockStock is ERC20 {
    bool public paused;
    mapping(address => bool) public blocked;
    constructor(string memory n, string memory s) ERC20(n, s) {}
    function mint(address to, uint256 a) external { _mint(to, a); }
    function setPaused(bool p) external { paused = p; }
    function setBlocked(address a, bool b) external { blocked[a] = b; }
    function _update(address f, address t, uint256 v) internal override {
        require(!paused, "ISSUER_PAUSED");
        require(!blocked[f] && !blocked[t], "ISSUER_BLOCKED");
        super._update(f, t, v);
    }
}

contract MockUSDC is ERC20 {
    constructor() ERC20("Mock USDC", "USDC") {}
    function decimals() public pure override returns (uint8) { return 6; }
    function mint(address to, uint256 a) external { _mint(to, a); }
}

/// Two-router local CCIP: ccipSend queues, test calls deliver(). Fee = flat native.
contract MockRouter is IRouterClient {
    uint64 public immutable selfSelector;
    uint256 public fee = 0.001 ether;
    mapping(uint64 => MockRouter) public remote;
    uint256 public nonce;
    struct Pending { uint64 dest; address sender; Client.EVM2AnyMessage m; bytes32 id; }
    Pending[] internal queue;

    constructor(uint64 s) { selfSelector = s; }
    function link(uint64 dest, MockRouter r) external { remote[dest] = r; }
    function isChainSupported(uint64 d) external view returns (bool) { return address(remote[d]) != address(0); }
    function getFee(uint64, Client.EVM2AnyMessage memory) external view returns (uint256) { return fee; }

    function ccipSend(uint64 dest, Client.EVM2AnyMessage calldata m) external payable returns (bytes32 id) {
        if (address(remote[dest]) == address(0)) revert UnsupportedDestinationChain(dest);
        if (msg.value < fee) revert InsufficientFeeTokenAmount();
        id = keccak256(abi.encode(selfSelector, ++nonce));
        queue.push();
        Pending storage p = queue[queue.length - 1];
        p.dest = dest; p.sender = msg.sender; p.id = id;
        p.m.receiver = m.receiver; p.m.data = m.data; p.m.feeToken = m.feeToken; p.m.extraArgs = m.extraArgs;
    }

    function pending() external view returns (uint256) { return queue.length; }

    /// deliver oldest queued message to the remote router's receiver
    function deliverNext() external returns (bytes32 id) {
        require(queue.length > 0, "EMPTY");
        Pending memory p = queue[0];
        for (uint256 i = 1; i < queue.length; i++) queue[i - 1] = queue[i];
        queue.pop();
        remote[p.dest].execute(p.id, selfSelector, p.sender, p.m.receiver, p.m.data);
        return p.id;
    }

    function execute(bytes32 id, uint64 src, address sender, bytes calldata receiver, bytes calldata data) external {
        Client.Any2EVMMessage memory a = Client.Any2EVMMessage({
            messageId: id, sourceChainSelector: src, sender: abi.encode(sender), data: data,
            destTokenAmounts: new Client.EVMTokenAmount[](0)
        });
        IAny2EVMMessageReceiver(abi.decode(receiver, (address))).ccipReceive(a);
    }
}
