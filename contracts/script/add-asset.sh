#!/usr/bin/env bash
# Adds one ticker to one chain that already runs Blink (adapter deployed + RH peer wired by deploy-chain.sh).
#   script/add-asset.sh <TICKER> <chain>        e.g. script/add-asset.sh AMZN arbitrum
#   script/add-asset.sh <TICKER> all            every chain in deployments/testnet/*.json (one by one: RH nonce is shared)
#   DRY=1 ...                                   simulate only
#   RESUME=1 ...                                skip the deploy, finish from broadcast/.../run-latest.json
#   RH_RPC=http://127.0.0.1:8650 ...            local forwarder (ISP DNS blocks the RH RPC)
# Ticker registry: script/assets.testnet.json. Record: deployments/testnet/assets/<chain>.json.
# Deploys bTICKER + bvTICKER + price relay (+ credit market when the chain has USDC), lists the vault on the
# existing adapter, adds the (token, chain) route on the RH sender, pushes a first price. Never prints PRIVATE_KEY.
set -euo pipefail
export PATH="$HOME/.foundry/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
T=${1:?usage: add-asset.sh <TICKER> <chain|all>}; KEY=${2:?usage: add-asset.sh <TICKER> <chain|all>}
if [ "$KEY" = all ]; then
  for f in deployments/${NET:-testnet}$([ "${FORK:-0}" = 1 ] && echo -fork)/*.json; do k0=$(basename "$f" .json); [ "$k0" = rh ] && continue; k=$(basename "$f" .json); case "$k" in *.e2e*) continue ;; esac
    "$0" "$T" "$k" || { echo "[$T $k] failed, stopping"; exit 1; }; done; exit 0
fi
set -a; source .env; set +a
case "$PRIVATE_KEY" in 0x*) ;; *) export PRIVATE_KEY=0x$PRIVATE_KEY ;; esac
source script/net.sh
D=$DEP/$KEY.json; A=$DEP/assets/$KEY.json; mkdir -p "$DEP/assets"
log() { echo "[$T $KEY] $*"; }
[ -f "$D" ] || { log "chain not deployed ($D missing): run script/deploy-chain.sh $KEY first"; exit 1; }
r() { python3 -c "import json;v=json.load(open('$REG')).get('$T',{}).get('$1');print('' if v is None else v)"; }
j() { python3 -c "import json;v=json.load(open('$D')).get('$1');print('' if v is None else v)"; }
[ -n "$(r name)" ] || { log "unknown ticker (add it to $REG)"; exit 1; }
[ "$(r hold)" = True ] && { log "ticker on hold in $REG"; exit 1; }
[ -f "$A" ] && python3 -c "import json,sys;sys.exit(0 if '$T' in json.load(open('$A')) else 1)" && { log "already added: $A"; exit 0; }
export TICKER=$T RH_OFFICIAL_TOKEN=$(r rhToken)
[ -n "$RH_OFFICIAL_TOKEN" ] || { log "no RH token for $T yet (stand-in: forge script script/Deploy.s.sol:DeployTestStock)"; exit 1; }
RPC=${DEST_RPC:-$(j rpc)}; [ "$KEY" = base ] && [ "$NET" = testnet ] && RPC=${DEST_RPC:-$BASE_SEPOLIA_RPC}
[ "${FORK:-0}" = 1 ] && RPC=${FORK_DEST_RPC:?FORK_DEST_RPC}
CID=$(j chainId)
export DEST_ADAPTER=$(j adapter) DEST_CHAIN_SELECTOR=$(j selector) DEST_USDC=$(j usdc)
[ -n "$DEST_USDC" ] || export DEST_USDC=0x0000000000000000000000000000000000000000
ME=$(cast wallet address --private-key "$PRIVATE_KEY")
lc() { echo "$1" | tr 'A-F' 'a-f'; }

[ "$(cast chain-id --rpc-url "$RPC")" = "$CID" ] || { log "rpc chain id mismatch"; exit 1; }
S=$(cast call "$RH_OFFICIAL_TOKEN" 'symbol()(string)' --rpc-url "$RHR" | tr -d '"')
case "$S" in "$T"|"t$T") ;; *) log "RH token symbol is '$S', expected $T"; exit 1 ;; esac
[ "$(cast call "$DEST_ADAPTER" 'hasRole(bytes32,address)(bool)' 0x0000000000000000000000000000000000000000000000000000000000000000 "$ME" --rpc-url "$RPC")" = true ] || { log "deployer is not adapter admin"; exit 1; }
log "$(r name) ($S on RH) -> $(j name) adapter $DEST_ADAPTER, balance $(cast balance "$ME" --ether --rpc-url "$RPC")"

B=""; [ "${DRY:-0}" = 1 ] || B="--broadcast --slow --gas-estimate-multiplier ${GAS_MULT:-160} ${FORGE_EXTRA:-}"
# Ethereum Sepolia reprices contract creation (~6.7x what forge's local EVM charges): FORGE_EXTRA=--skip-simulation lets the node estimate gas.
[ "${RESUME:-0}" = 1 ] || forge script script/Deploy.s.sol:DeployTicker --rpc-url "$RPC" --private-key "$PRIVATE_KEY" $B 2>&1 | grep -vi private | grep -E "=|Estimated|ONCHAIN|Error|error|insufficient" || true
[ "${DRY:-0}" = 1 ] && { rm -rf "broadcast/Deploy.s.sol/$CID/dry-run"; log "dry run done"; exit 0; }

eval "$(python3 script/parse_ticker.py "broadcast/Deploy.s.sol/$CID/run-latest.json")"
M=""; [ "$N_MARKET" = 0x0000000000000000000000000000000000000000 ] || M=$N_MARKET
for a in $N_RECEIPT $N_VAULT $N_RELAY $M; do [ "$(cast codesize "$a" --rpc-url "$RPC")" -gt 0 ] || { log "no code at $a"; exit 1; }; done
[ "$(cast call "$N_RECEIPT" 'symbol()(string)' --rpc-url "$RPC" | tr -d '"')" = "b$T" ] || { log "receipt symbol wrong"; exit 1; }
L=$(cast call "$DEST_ADAPTER" 'vaults(address)(bool,address)' "$N_VAULT" --rpc-url "$RPC" | tr '\n' ' ')
[ "$(lc "$L")" = "$(lc "true $RH_OFFICIAL_TOKEN ")" ] || { log "vault not listed on adapter: $L"; exit 1; }

export DEST_VAULT=$N_VAULT
log "routing RH $S -> $N_VAULT"
forge script script/Deploy.s.sol:WireRHTicker --rpc-url "$RHR" --private-key "$PRIVATE_KEY" --broadcast --slow 2>&1 | grep -vi private | grep -E "ONCHAIN|Error|error" || true
RT=$(cast call "$BLINK_SENDER" 'routes(address,uint64)(address,bool,uint128,uint128,uint64,uint32)' "$RH_OFFICIAL_TOKEN" "$DEST_CHAIN_SELECTOR" --rpc-url "$RHR" | head -2 | tr '\n' ' ')
[ "$(lc "$RT")" = "$(lc "$N_VAULT true ")" ] || { log "RH route not set: $RT"; exit 1; }

# first price + open session so the market is usable before the next relayer tick
PX=$(curl -sf -m 20 -A 'Mozilla/5.0' "https://query1.finance.yahoo.com/v8/finance/chart/$(r price)?interval=1m&range=1d" \
  | python3 -c 'import sys,json;print(round(json.load(sys.stdin)["chart"]["result"][0]["meta"]["regularMarketPrice"]*1e8))') || PX=""
if [ -n "$PX" ]; then
  TS=$(( $(cast block latest --field timestamp --rpc-url "$RPC") - 5 ))
  cast send "$N_RELAY" 'relay(int256,uint256,uint80,bool)' "$PX" "$TS" "$TS" false --private-key "$PRIVATE_KEY" --rpc-url "$RPC" >/dev/null \
    && cast send "$N_RELAY" 'setSession(bool)' true --private-key "$PRIVATE_KEY" --rpc-url "$RPC" >/dev/null \
    && log "price \$$(python3 -c "print($PX/1e8)") relayed" || log "first price relay failed (relayer will retry)"
fi

python3 - "$A" <<EOF
import json, os, sys
p = sys.argv[1]; a = json.load(open(p)) if os.path.exists(p) else {}
a["$T"] = {"receipt": "$N_RECEIPT", "vault": "$N_VAULT", "priceRelay": "$N_RELAY", "creditMarket": "$N_MARKET", "deployBlock": $N_BLOCK}
json.dump(a, open(p, "w"), indent=2)
EOF
log "done -> $A"
