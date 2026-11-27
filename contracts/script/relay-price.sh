#!/usr/bin/env bash
# Pushes stock prices to every BlinkPriceRelay on every Live destination (testnet price relayer).
# Run by launchd every 5 min (see script/com.blink.relay.plist). Signs with PRIVATE_KEY from .env.
# Tickers: script/assets.testnet.json. Relays: deployments/testnet/assets/<chain>.json (filled by add-asset.sh).
#   SESSION=always (default, testnet): session stays open so borrow works any hour.
#   SESSION=market: session follows the NYSE regular session reported by Yahoo.
#   CHAINS="base arbitrum" ... limit to some chains, TICKERS="TSLA AMZN" ... limit to some tickers.
set -euo pipefail
export PATH="$HOME/.foundry/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
set -a; source .env; set +a
case "$PRIVATE_KEY" in 0x*) ;; *) PRIVATE_KEY=0x$PRIVATE_KEY ;; esac
MODE=${SESSION:-always}
CHAINS=${CHAINS:-base arbitrum ethereum monad avalanche}
TICKERS=${TICKERS:-$(python3 -c "import json;print(' '.join(k for k in json.load(open('script/assets.testnet.json')) if not k.startswith('_')))")}
log() { echo "$(date -u +%FT%TZ) $*"; }
rpc_of() { case "$1" in
  base) echo "$BASE_SEPOLIA_RPC" ;; arbitrum) echo "${ARB_SEPOLIA_RPC:-https://sepolia-rollup.arbitrum.io/rpc}" ;;
  ethereum) echo "${ETH_SEPOLIA_RPC:-https://sepolia.gateway.tenderly.co}" ;; monad) echo "${MONAD_RPC:-https://testnet-rpc.monad.xyz}" ;;
  avalanche) echo "${FUJI_RPC:-https://api.avax-test.network/ext/bc/C/rpc}" ;;
  *) python3 -c "import json;print(json.load(open('deployments/testnet/$1.json'))['rpc'])" ;; esac; }

# one Yahoo fetch per ticker -> cache/prices.txt "TICKER PX OPEN"
P=cache/prices.txt; mkdir -p cache; : > "$P"; OPEN_ANY=0
for T in $TICKERS; do
  Y=$(python3 -c "import json;print(json.load(open('script/assets.testnet.json'))['$T'].get('price','$T'))")
  L=$(curl -sf -m 20 -A 'Mozilla/5.0' "https://query1.finance.yahoo.com/v8/finance/chart/${Y}?interval=1m&range=1d" | python3 -c '
import sys, json, time
m = json.load(sys.stdin)["chart"]["result"][0]["meta"]
r = m["currentTradingPeriod"]["regular"]
print(round(m["regularMarketPrice"] * 1e8), 1 if r["start"] <= time.time() < r["end"] else 0)') || L=""
  if [ -n "$L" ] && [ "${L%% *}" -gt 0 ]; then echo "$T $L" >> "$P"; [ "${L##* }" = 1 ] && OPEN_ANY=1
  else log "no price for $T"; fi
done
WANT=$([ "$MODE" = always ] && echo true || { [ "$OPEN_ANY" = 1 ] && echo true || echo false; })

# per chain in parallel (each chain sequential: one nonce stream per chain)
relay_chain() {
  local C=$1 RPC; RPC=$(rpc_of "$C"); local A=deployments/testnet/assets/$C.json K="--private-key $PRIVATE_KEY --rpc-url $RPC" ok=0 bad=0
  [ -f "$A" ] || { log "$C: no asset record"; return 1; }
  while read -r T PX _; do
    R=$(python3 -c "import json;print(json.load(open('$A')).get('$T',{}).get('priceRelay',''))")
    [ -n "$R" ] || continue
    if { TS=$(( $(cast block latest --field timestamp --rpc-url "$RPC") - 5 ))
         cast send "$R" "relay(int256,uint256,uint80,bool)" "$PX" "$TS" "$TS" false $K >/dev/null
         [ "$(cast call "$R" "sessionOpen()(bool)" --rpc-url "$RPC")" = "$WANT" ] || cast send "$R" "setSession(bool)" "$WANT" $K >/dev/null; } 2>/dev/null
    then ok=$((ok + 1)); else bad=$((bad + 1)); fi
  done < "$P"
  log "$C: $ok relayed, $bad failed"; [ "$bad" = 0 ]
}
PIDS=""; for C in $CHAINS; do relay_chain "$C" & PIDS="$PIDS $!"; done
FAIL=0; for p in $PIDS; do wait "$p" || FAIL=1; done
log "$(awk '{printf "%s $%.2f  ", $1, $2/1e8}' "$P")session=$WANT mode=$MODE"

# re-execute Blink messages the CCIP executor left FAILED on RH (local forwarder first: ISP DNS blocks the RH RPC)
RH=${RH_RPC:-$(curl -s -m 3 -o /dev/null http://127.0.0.1:8650 && echo http://127.0.0.1:8650 || echo "$RH_TESTNET_RPC")}
RH_RPC=$RH python3 script/ccip-rescue.py 2>&1 | grep -vi private_key || { log "rescue failed"; FAIL=1; }
exit $FAIL
