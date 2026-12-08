#!/usr/bin/env bash
# Deploys Blink (TSLA) to one more CCIP destination and wires it into the RH sender.
#   script/deploy-chain.sh <key>            key from script/chains.testnet.json (arbitrum, ethereum, polygon, ...)
#   DRY=1 script/deploy-chain.sh <key>      simulate only, no broadcast
#   RH_RPC=http://127.0.0.1:8650 ...        override the RH RPC (ISP DNS workaround: rhproxy.py)
#   NET=mainnet ...                         mainnet config/records (script/net.sh); FORK=1 = local fork rehearsal
# Writes deployments/testnet/<key>.json. Signs with PRIVATE_KEY from .env (testnet deployer). Never prints it.
set -euo pipefail
export PATH="$HOME/.foundry/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
KEY=${1:?usage: deploy-chain.sh <chain key>}
set -a; source .env; set +a
case "$PRIVATE_KEY" in 0x*) ;; *) export PRIVATE_KEY=0x$PRIVATE_KEY ;; esac
source script/net.sh
get() { python3 -c "import json,sys;v=json.load(open('$CFG'))['$KEY'].get('$1');print('' if v is None else v)"; }
NAME=$(get name); CID=$(get chainId); RPC=${DEST_RPC:-$(get rpc)}; [ "${FORK:-0}" = 1 ] && RPC=${FORK_DEST_RPC:?FORK_DEST_RPC}
export DEST_CCIP_ROUTER=$(get router) DEST_CHAIN_SELECTOR=$(get selector) DEST_USDC=$(get usdc)
[ -n "$DEST_USDC" ] || export DEST_USDC=0x0000000000000000000000000000000000000000
ME=$(cast wallet address --private-key "$PRIVATE_KEY")
log() { echo "[$KEY] $*"; }

[ "$(cast chain-id --rpc-url "$RPC")" = "$CID" ] || { log "rpc chain id mismatch"; exit 1; }
[ "$(cast call "$DEST_CCIP_ROUTER" 'isChainSupported(uint64)(bool)' "$RH_CHAIN_SELECTOR" --rpc-url "$RPC")" = true ] || { log "no CCIP lane back to RH"; exit 1; }
[ "$(cast call "$RH_CCIP_ROUTER" 'isChainSupported(uint64)(bool)' "$DEST_CHAIN_SELECTOR" --rpc-url "$RHR")" = true ] || { log "no CCIP lane RH -> $NAME"; exit 1; }
log "$NAME ($CID) deployer balance $(cast balance "$ME" --ether --rpc-url "$RPC") $(get gas), RH $(cast balance "$ME" --ether --rpc-url "$RHR") ETH"
[ -n "${BLINK_SENDER:-}" ] || { log "no RH sender ($DEP/rh.json): run script/deploy-rh.sh first"; exit 1; }
[ -f "$DEP/$KEY.json" ] && { log "already deployed: $DEP/$KEY.json"; exit 0; }

B=""; [ "${DRY:-0}" = 1 ] || B="--broadcast --slow --gas-estimate-multiplier ${GAS_MULT:-160}"
GP=""; [ -n "${GAS_PRICE:-}" ] && GP="--with-gas-price $GAS_PRICE --priority-gas-price ${PRIORITY_GAS_PRICE:-$GAS_PRICE} --legacy"
# REUSE=1: deploy already broadcast (run-latest.json), only verify + wire + record
[ "${REUSE:-0}" = 1 ] || forge script script/Deploy.s.sol:DeployDest --rpc-url "$RPC" --private-key "$PRIVATE_KEY" $B $GP 2>&1 | grep -vi private | grep -E "=|Estimated|ONCHAIN|Error|error|insufficient" || true
[ "${DRY:-0}" = 1 ] && { rm -rf "broadcast/Deploy.s.sol/$CID/dry-run"; log "dry run done"; exit 0; }

RUN="broadcast/Deploy.s.sol/$CID/run-latest.json"
eval "$(python3 script/parse_broadcast.py "$RUN")"
for a in $DEST_ADAPTER $DEST_RECEIPT $DEST_VAULT $DEST_PRICE_RELAY; do [ "$(cast codesize "$a" --rpc-url "$RPC")" -gt 0 ] || { log "no code at $a"; exit 1; }; done
lc() { echo "$1" | tr 'A-F' 'a-f'; }
[ "$(lc "$(cast call "$DEST_ADAPTER" 'peer(uint64)(address)' "$RH_CHAIN_SELECTOR" --rpc-url "$RPC")")" = "$(lc "$BLINK_SENDER")" ] || { log "adapter peer wrong"; exit 1; }

if [ "$(lc "$(cast call "$BLINK_SENDER" 'peer(uint64)(address)' "$DEST_CHAIN_SELECTOR" --rpc-url "$RHR")")" = "$(lc "$DEST_ADAPTER")" ]; then log "RH already wired"; else
log "wiring RH sender -> $NAME"
forge script script/Deploy.s.sol:WireRHDest --rpc-url "$RHR" --private-key "$PRIVATE_KEY" --broadcast --slow 2>&1 | grep -vi private | grep -E "ONCHAIN|Error|error" || true
fi
[ "$(lc "$(cast call "$BLINK_SENDER" 'peer(uint64)(address)' "$DEST_CHAIN_SELECTOR" --rpc-url "$RHR")")" = "$(lc "$DEST_ADAPTER")" ] || { log "RH peer not set"; exit 1; }

mkdir -p "$DEP"
python3 - <<EOF
import json
json.dump({"key":"$KEY","name":"$NAME","chainId":$CID,"selector":"$DEST_CHAIN_SELECTOR","router":"$DEST_CCIP_ROUTER",
 "usdc":"$DEST_USDC","adapter":"$DEST_ADAPTER","receipt":"$DEST_RECEIPT","vault":"$DEST_VAULT",
 "priceRelay":"$DEST_PRICE_RELAY","creditMarket":"$DEST_CREDIT_MARKET","deployBlock":$DEST_BLOCK,
 "explorer":"$(get explorer)","rpc":"$RPC"}, open("$DEP/$KEY.json","w"), indent=2)
EOF
log "done -> $DEP/$KEY.json"
