#!/usr/bin/env bash
# Runs e2e-chain.sh for every (chain, ticker) pair, staggered so RH deposits never share a nonce window.
# Two-way for one ticker per chain (TWO_WAY), inbound-only (ONE_WAY=1) for the rest. Never prints the key.
#   RH_RPC=http://127.0.0.1:8650 script/e2e-assets.sh "base arbitrum avalanche" "AMZN PLTR NFLX AMD ANT"
#   TWO_WAY=AMZN GAP=90 AMT=0.1
set -u
cd "$(dirname "$0")/.."
CH=${1:?chains}; TK=${2:?tickers}; TW=${TWO_WAY:-AMZN}; GAP=${GAP:-90}
mkdir -p cache
for k in $CH; do for t in $TK; do
  [ -f "deployments/testnet/assets/$k.json" ] && python3 -c "import json,sys;sys.exit(0 if '$t' in json.load(open('deployments/testnet/assets/$k.json')) else 1)" || { echo "skip $t $k (not deployed)"; continue; }
  OW=1; { [ "$t" = "$TW" ] || [ "$TW" = ALL ]; } && OW=""
  ( TICKER=$t ONE_WAY=$OW script/e2e-chain.sh "$k" "${AMT:-0.1}" 2>&1 | sed -l 's/v2\/[A-Za-z0-9_-]*/v2\/KEY/' | grep --line-buffered -vi private > "cache/e2e-$k-$t.log"; echo "exit $? $k $t" >> cache/e2e-assets.done ) &
  echo "started $t $k ($([ -n "$OW" ] && echo inbound || echo two-way))"; sleep "$GAP"
done; done
wait; echo all finished
