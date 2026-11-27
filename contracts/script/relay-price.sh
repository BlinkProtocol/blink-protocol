#!/usr/bin/env bash
# Pushes the TSLA price to BlinkPriceRelay on Base Sepolia (testnet price relayer).
# Run by launchd every 5 min (see script/com.blink.relay.plist). Signs with PRIVATE_KEY from .env.
#   SESSION=always (default, testnet): session stays open so borrow works any hour.
#   SESSION=market: session follows the NYSE regular session reported by Yahoo.
set -euo pipefail
export PATH="$HOME/.foundry/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
set -a; source .env; set +a
case "$PRIVATE_KEY" in 0x*) ;; *) PRIVATE_KEY=0x$PRIVATE_KEY ;; esac
RELAY=${PRICE_RELAY:-0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7}
RPC=${BASE_SEPOLIA_RPC}
MODE=${SESSION:-always}
TICK=${TICKER:-TSLA}
log() { echo "$(date -u +%FT%TZ) $*"; }

J=$(curl -sf -m 20 -A 'Mozilla/5.0' "https://query1.finance.yahoo.com/v8/finance/chart/${TICK}?interval=1m&range=1d")
read -r PX OPEN < <(echo "$J" | python3 -c '
import sys, json, time
m = json.load(sys.stdin)["chart"]["result"][0]["meta"]
r = m["currentTradingPeriod"]["regular"]
print(round(m["regularMarketPrice"] * 1e8), 1 if r["start"] <= time.time() < r["end"] else 0)')
[ "$PX" -gt 0 ] || { log "bad price"; exit 1; }

# every Live destination: "rpc relay" (Base first; Arbitrum shares Base's addresses)
TARGETS="${BASE_SEPOLIA_RPC}|${PRICE_RELAY:-0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7}
${ARB_SEPOLIA_RPC:-https://sepolia-rollup.arbitrum.io/rpc}|0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7
${ETH_SEPOLIA_RPC:-https://sepolia.gateway.tenderly.co}|0x48B715816B46B963E50c241a0C5A0cb2773e4BAd
${MONAD_RPC:-https://testnet-rpc.monad.xyz}|0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7
${FUJI_RPC:-https://api.avax-test.network/ext/bc/C/rpc}|0x52d182e2C8A53E74E36760d3dA0391FA4e4E0ee7"
WANT=$([ "$MODE" = always ] && echo true || { [ "$OPEN" = 1 ] && echo true || echo false; })
FAIL=0
while IFS='|' read -r RPC RELAY; do
  [ -n "$RPC" ] || continue
  {
    NOW=$(cast block latest --field timestamp --rpc-url "$RPC")
    TS=$((NOW - 5))
    K="--private-key $PRIVATE_KEY --rpc-url $RPC"
    cast send "$RELAY" "relay(int256,uint256,uint80,bool)" "$PX" "$TS" "$TS" false $K >/dev/null
    CUR=$(cast call "$RELAY" "sessionOpen()(bool)" --rpc-url "$RPC")
    [ "$CUR" = "$WANT" ] || cast send "$RELAY" "setSession(bool)" "$WANT" $K >/dev/null
  } || { log "relay failed on $(cast chain-id --rpc-url "$RPC" 2>/dev/null || echo ?)"; FAIL=1; }
done <<< "$TARGETS"

log "$TICK \$$(python3 -c "print($PX/1e8)") session=$WANT mode=$MODE"

# re-execute Blink messages the CCIP executor left FAILED on RH (local forwarder first: ISP DNS blocks the RH RPC)
RH=${RH_RPC:-$(curl -s -m 3 -o /dev/null http://127.0.0.1:8650 && echo http://127.0.0.1:8650 || echo "$RH_TESTNET_RPC")}
RH_RPC=$RH python3 script/ccip-rescue.py 2>&1 | grep -vi private_key || { log "rescue failed"; FAIL=1; }
exit $FAIL
