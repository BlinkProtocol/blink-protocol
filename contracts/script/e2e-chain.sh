#!/usr/bin/env bash
# End-to-end CCIP test for one deployed destination: RH TSLA -> one-click -> bvTSLA on <key>, then redeem back to RH.
#   script/e2e-chain.sh <key> [amount=0.1]       (RH_RPC=http://127.0.0.1:8650 to use the local forwarder)
#   TICKER=AMZN script/e2e-chain.sh <key>        any ticker from deployments/testnet/assets/<key>.json (default TSLA)
# Phases are resumable: progress is stored in deployments/testnet/<key>.e2e.json (TSLA) or <key>.<TICKER>.e2e.json.
set -euo pipefail
export PATH="$HOME/.foundry/bin:/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")/.."
KEY=${1:?usage: e2e-chain.sh <key> [amount]}; AMT=$(cast to-wei "${2:-0.1}")
_TK=${TICKER:-}; set -a; source .env; set +a; TICKER=$_TK  # .env may carry a stale TICKER; the caller wins
case "$PRIVATE_KEY" in 0x*) ;; *) export PRIVATE_KEY=0x$PRIVATE_KEY ;; esac
source script/net.sh
D=$DEP/$KEY.json; TK=${TICKER:-TSLA}; S=$DEP/$KEY.e2e.json
[ "$TK" = TSLA ] || S=$DEP/$KEY.$TK.e2e.json
j() { python3 -c "import json;print(json.load(open('$1')).get('$2',''))"; }
put() { python3 -c "import json,os;p='$S';d=json.load(open(p)) if os.path.exists(p) else {};d['$1']='$2';json.dump(d,open(p,'w'),indent=2)"; }
RPC=$(j $D rpc); VAULT=$(j $D vault); ADP=$(j $D adapter); RCPT=$(j $D receipt); SEL=$(j $D selector)
ME=$(cast wallet address --private-key "$PRIVATE_KEY")
TSLA=$RH_OFFICIAL_TOKEN
if [ "$TK" != TSLA ]; then  # per-ticker contracts come from the asset record, the RH token from the registry
  a() { python3 -c "import json;print(json.load(open('$DEP/assets/$KEY.json'))['$TK']['$1'])"; }
  VAULT=$(a vault); RCPT=$(a receipt)
  TSLA=$(python3 -c "import json;print(json.load(open('$REG'))['$TK']['rhToken'])")
fi
[ "$KEY" = base ] && [ "$NET" = testnet ] && RPC=${BASE_SEPOLIA_RPC:-$RPC}
[ "${FORK:-0}" = 1 ] && RPC=${FORK_DEST_RPC:?FORK_DEST_RPC}
[ -f "$S" ] || echo '{}' > "$S"
log() { echo "[$KEY $TK $(date +%H:%M:%S)] $*"; }
num() { cast call "$@" | awk '{print $1}'; }
txh() { python3 -c "
import json,sys;raw=sys.stdin.read()
try: print(json.loads(raw)['transactionHash'])
except Exception: sys.exit('send failed: '+raw[-400:])"; }
HOOK=""  # run every 2 min while waiting (TSLA phase: re-execute failed CCIP messages on RH)
wait_gt() { # wait_gt <label> <baseline> <cmd...>   gives up after WAIT_MIN minutes (default 75)
  local l=$1 b=$2; shift 2; for i in $(seq 1 $(( ${WAIT_MIN:-75} * 4 ))); do v=$("$@" 2>/dev/null | awk '{print $1}'); [ -n "$v" ] && python3 -c "import sys;sys.exit(0 if $v>$b else 1)" && { echo "$v"; return 0; }; [ -n "$HOOK" ] && [ $((i % 8)) -eq 0 ] && { eval "$HOOK" >&2 || true; }; sleep 15; done; log "timeout waiting $l" >&2; return 1; }

if [ -z "$(j $S deposit_tx)" ]; then
  P="($VAULT,$(cast abi-encode 'f(address)' $ME),$AMT,0,0,$(cast keccak "blink-e2e-$KEY-$TK-$(date +%s)"))"
  FEE=$(cast call $BLINK_SENDER 'quoteDeposit(uint64,(address,bytes32,uint256,uint256,uint256,bytes32))(uint256,uint256)' $SEL "$P" --rpc-url $RHR | head -1 | awk '{print $1}')
  VAL=$(python3 -c "print($FEE*${FEE_MARGIN:-130}//100)")
  log "RH: approve + depositOneClick $AMT wei TSLA, ccip fee $FEE"
  cast send $TSLA 'approve(address,uint256)' $BLINK_SENDER $AMT --private-key "$PRIVATE_KEY" --rpc-url $RHR --json >/dev/null
  put shares_before "$(num $VAULT 'balanceOf(address)(uint256)' $ME --rpc-url $RPC)"
  T=$(cast send $BLINK_SENDER 'depositOneClick(address,uint64,(address,bytes32,uint256,uint256,uint256,bytes32))' $TSLA $SEL "$P" --value $VAL --private-key "$PRIVATE_KEY" --rpc-url $RHR --json | txh)
  put deposit_tx $T; log "deposit tx $T"
fi
if [ -z "$(j $S shares_after)" ]; then
  log "waiting for bvTSLA on $KEY (CCIP)…"
  V=$(wait_gt bvTSLA "$(j $S shares_before)" cast call $VAULT 'balanceOf(address)(uint256)' $ME --rpc-url $RPC) || {
    log "no bvTSLA yet; check the message at https://ccip.chain.link/tx/$(j $S deposit_tx) and re-run to keep waiting"; exit 1; }
  put shares_after $V; log "bvTSLA arrived: $V"
fi
[ -n "${ONE_WAY:-}" ] && { log "inbound passed (ONE_WAY=1, redeem skipped)"; exit 0; }
if [ -z "$(j $S redeem_tx)" ]; then
  SH=$(python3 -c "print($(j $S shares_after)-$(j $S shares_before))")
  B0=$(num $RCPT 'balanceOf(address)(uint256)' $ME --rpc-url $RPC)
  if [ -z "$(j $S redeem_amount)" ]; then
    cast send $VAULT 'redeem(uint256,address,address)' $SH $ME $ME --private-key "$PRIVATE_KEY" --rpc-url $RPC --json >/dev/null
    B1=$(num $RCPT 'balanceOf(address)(uint256)' $ME --rpc-url $RPC); OUT=$(python3 -c "print($B1-$B0)")
    cast send $RCPT 'approve(address,uint256)' $ADP $OUT --private-key "$PRIVATE_KEY" --rpc-url $RPC --json >/dev/null
    put redeem_amount $OUT
  fi
  OUT=$(j $S redeem_amount)
  RF=$(num $ADP 'quoteRedeem(address,uint256,address)(uint256)' $VAULT $OUT $ME --rpc-url $RPC); RV=$(python3 -c "print($RF*${FEE_MARGIN:-130}//100)")
  BAL=$(cast balance $ME --rpc-url $RPC); python3 -c "import sys;sys.exit(0 if $BAL>$RV else 1)" || { log "need $(cast from-wei $RV) native gas for the CCIP fee home, have $(cast from-wei $BAL) — top up and re-run"; exit 2; }
  put tsla_before "$(num $TSLA 'balanceOf(address)(uint256)' $ME --rpc-url $RHR)"
  T=$(cast send $ADP 'redeemOneClick(address,uint256,address,bytes32)' $VAULT $OUT $ME $(cast keccak "blink-e2e-back-$KEY-$TK") --value $RV --private-key "$PRIVATE_KEY" --rpc-url $RPC --json | txh)
  put redeem_tx $T; log "redeem tx $T (burn $OUT bTSLA, fee $RF)"
fi
if [ -z "$(j $S tsla_after)" ]; then
  log "waiting for TSLA release on RH…"
  [ "$NET" = testnet ] && HOOK="RH_RPC=$RHR python3 script/ccip-rescue.py | grep -v 'scanned'"
  V=$(wait_gt TSLA "$(j $S tsla_before)" cast call $TSLA 'balanceOf(address)(uint256)' $ME --rpc-url $RHR) || {
    log "no TSLA yet; check the message at https://ccip.chain.link/tx/$(j $S redeem_tx) and re-run to keep waiting"; exit 1; }
  put tsla_after $V; log "TSLA released on RH: $V"
fi
put passed "$(date -u +%FT%TZ)"; log "E2E PASSED"
