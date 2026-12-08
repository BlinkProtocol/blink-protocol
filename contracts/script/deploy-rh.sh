#!/usr/bin/env bash
# Deploys the Robinhood Chain side (BlinkLockbox + BlinkSender) for NET=mainnet and records $DEP/rh.json.
#   NET=mainnet script/deploy-rh.sh          broadcast (Signs with PRIVATE_KEY from .env, never printed)
#   NET=mainnet DRY=1 script/deploy-rh.sh    simulate only
#   NET=mainnet FORK=1 FORK_RH_RPC=http://127.0.0.1:8601 script/deploy-rh.sh   rehearsal on an anvil fork
set -euo pipefail
export PATH="$HOME/.foundry/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
set -a; source .env; set +a
case "$PRIVATE_KEY" in 0x*) ;; *) export PRIVATE_KEY=0x$PRIVATE_KEY ;; esac
source script/net.sh
[ "$NET" = mainnet ] || { echo "deploy-rh.sh is for NET=mainnet (testnet RH is already deployed)"; exit 1; }
ME=$(cast wallet address --private-key "$PRIVATE_KEY")
log() { echo "[rh $NET] $*"; }
[ "$(cast chain-id --rpc-url "$RHR")" = "$RH_CHAIN_ID" ] || { log "rpc chain id mismatch"; exit 1; }
[ "$(cast call "$RH_CCIP_ROUTER" 'typeAndVersion()(string)' --rpc-url "$RHR")" = '"Router 1.2.0"' ] || { log "router check failed"; exit 1; }
log "deployer $ME balance $(cast balance "$ME" --ether --rpc-url "$RHR") ETH nonce $(cast nonce "$ME" --rpc-url "$RHR")"
[ -f "$DEP/rh.json" ] && { log "already deployed: $DEP/rh.json"; exit 0; }
B=""; [ "${DRY:-0}" = 1 ] || B="--broadcast --slow --gas-estimate-multiplier ${GAS_MULT:-130}"
[ "${REUSE:-0}" = 1 ] || forge script script/Deploy.s.sol:DeployRH --rpc-url "$RHR" --private-key "$PRIVATE_KEY" $B 2>&1 | grep -vi private | grep -E "=|Estimated|ONCHAIN|Error|error|insufficient" || true
[ "${DRY:-0}" = 1 ] && { rm -rf "broadcast/Deploy.s.sol/$RH_CHAIN_ID/dry-run"; log "dry run done"; exit 0; }
eval "$(python3 - "broadcast/Deploy.s.sol/$RH_CHAIN_ID/run-latest.json" <<'PY'
import json,sys
d=json.load(open(sys.argv[1]))
rc=d.get("receipts") or []
assert rc and all(r.get("status") in ("0x1",1) for r in rc), "a deploy tx failed"
got={t["contractName"]:t["contractAddress"] for t in d["transactions"] if t["transactionType"]=="CREATE"}
print(f'export LB={got["BlinkLockbox"]} SD={got["BlinkSender"]} BLK={min(int(r["blockNumber"],16) for r in rc)}')
PY
)"
for a in $LB $SD; do [ "$(cast codesize "$a" --rpc-url "$RHR")" -gt 0 ] || { log "no code at $a"; exit 1; }; done
R=$(cast keccak "SENDER_ROLE")
[ "$(cast call "$LB" 'hasRole(bytes32,address)(bool)' "$R" "$SD" --rpc-url "$RHR")" = true ] || { log "sender role missing"; exit 1; }
# destination execution gas for deposits (ccipReceive: mint + vault deposit); 800k matched the testnet Ethereum run
cast send "$SD" 'setGasLimit(uint256)' ${SENDER_GAS:-800000} --private-key "$PRIVATE_KEY" --rpc-url "$RHR" >/dev/null
mkdir -p "$DEP"
python3 -c "import json;json.dump({'chainId':$RH_CHAIN_ID,'router':'$RH_CCIP_ROUTER','selector':'$RH_CHAIN_SELECTOR','lockbox':'$LB','sender':'$SD','deployBlock':$BLK,'deployer':'$ME'},open('$DEP/rh.json','w'),indent=2)"
log "done -> $DEP/rh.json (lockbox $LB, sender $SD)"
