// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @notice Minimal copy of Chainlink CCIP Client structs (same ABI as chainlink-ccip Client.sol).
library Client {
    struct EVMTokenAmount {
        address token;
        uint256 amount;
    }

    struct Any2EVMMessage {
        bytes32 messageId;
        uint64 sourceChainSelector;
        bytes sender; // abi.encode(address)
        bytes data;
        EVMTokenAmount[] destTokenAmounts;
    }

    struct EVM2AnyMessage {
        bytes receiver; // abi.encode(address)
        bytes data;
        EVMTokenAmount[] tokenAmounts;
        address feeToken; // address(0) = native
        bytes extraArgs;
    }

    bytes4 public constant EVM_EXTRA_ARGS_V2_TAG = 0x181dcf10;

    struct GenericExtraArgsV2 {
        uint256 gasLimit;
        bool allowOutOfOrderExecution;
    }

    function _argsToBytes(GenericExtraArgsV2 memory a) internal pure returns (bytes memory) {
        return abi.encodeWithSelector(EVM_EXTRA_ARGS_V2_TAG, a);
    }
}
