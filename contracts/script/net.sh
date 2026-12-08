#!/usr/bin/env bash
# Sourced by deploy-rh.sh / deploy-chain.sh / add-asset.sh / e2e-chain.sh right after .env.
# NET=testnet (default) keeps the old behaviour. NET=mainnet switches every RH-side value, the config files and
# the deployments dir, so testnet records are never touched by a mainnet run (and vice versa).
# FORK=1 (with NET=mainnet): RH + dest RPCs come from FORK_RH_RPC / FORK_DEST_RPC (local anvil forks) and records go
# to deployments/mainnet-fork, for rehearsals.
NET=${NET:-testnet}
case "$NET" in
  testnet)
    CFG=script/chains.testnet.json; REG=script/assets.testnet.json; DEP=deployments/testnet
    RHR=${RH_RPC:-$RH_TESTNET_RPC}; export RH_CHAIN_ID=46630 ;;
  mainnet)
    CFG=script/chains.mainnet.json; REG=script/assets.mainnet.json; DEP=deployments/mainnet
    export RH_CCIP_ROUTER=0x06fC836cf9839B1cd891C440A0a45242DA6Ae1c9 RH_CHAIN_SELECTOR=6180753054346818345 RH_CHAIN_ID=4663
    export RH_OFFICIAL_TOKEN=0x322F0929c4625eD5bAd873c95208D54E1c003b2d # TSLA
    export ROUTE_CAP=${ROUTE_CAP:-50000000000000000000} # 50 tokens / day per (ticker, chain) until audited
    RHR=${RH_RPC:-$RH_MAINNET_RPC}
    if [ "${FORK:-0}" = 1 ]; then DEP=deployments/mainnet-fork; RHR=${FORK_RH_RPC:?FORK_RH_RPC}; fi
    [ -f "$DEP/rh.json" ] && export BLINK_SENDER=$(python3 -c "import json;print(json.load(open('$DEP/rh.json'))['sender'])") \
      BLINK_LOCKBOX=$(python3 -c "import json;print(json.load(open('$DEP/rh.json'))['lockbox'])") ;;
  *) echo "unknown NET=$NET" >&2; exit 1 ;;
esac
export NET CFG REG DEP RHR
