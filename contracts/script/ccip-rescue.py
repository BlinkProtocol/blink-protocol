#!/usr/bin/env python3
"""Re-executes CCIP messages to Blink that failed on Robinhood Chain testnet.

The CCIP executor sometimes sends the execute tx with too little gas (seen on Monad -> RH:
NotEnoughGasForCall at 809,500 gas). The OffRamp then marks the message FAILURE and the
TSLA stays in the Lockbox until someone executes it again. Anyone may: we replay the
executor's own calldata with enough gas, after a dry run.

  python3 script/ccip-rescue.py            scan new blocks, rescue Blink messages
  python3 script/ccip-rescue.py --dry      only report, send nothing
  RH_RPC=http://127.0.0.1:8650 ...         use the local forwarder

Run every 5 min by relay-price.sh. Progress lives in cache/ccip-rescue.json (gitignored).
Signs with PRIVATE_KEY from .env and never prints it.
"""
import json
import os
import subprocess
import sys
import time
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
os.environ["PATH"] = os.path.expanduser("~/.foundry/bin") + ":/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin"
for line in open(".env"):
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))

RPC = os.environ.get("RH_RPC") or os.environ["RH_TESTNET_RPC"]
OFFRAMP = os.environ.get("RH_OFFRAMP", "0x6ad7df87388a8f07f980d87974aa62417a0f6471")
SENDER = os.environ["BLINK_SENDER"]  # receiver of every message coming home to RH
EXEC_STATE = "0x8c324ce1367b83031769f6a813e3bb4c117aba2185789d66b98b791405be6df2"  # ExecutionStateChanged(uint64,uint64,bytes32,uint8,bytes)
SUCCESS, FAILURE = 2, 3
FIRST_SCAN = 600_000  # ~1.5 days of RH blocks on the first run
CHUNK = 200_000
STATE = "cache/ccip-rescue.json"
DRY = "--dry" in sys.argv


def log(*a):
    print(time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "rescue:", *a, flush=True)


def rpc(method, params):
    req = urllib.request.Request(RPC, json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params}).encode(),
                                 {"content-type": "application/json"})
    r = json.load(urllib.request.urlopen(req, timeout=30))
    if "error" in r:
        raise RuntimeError(f"{method}: {r['error']}")
    return r["result"]


def logs(frm, to, msg_id=None):
    topics = [EXEC_STATE, None, None, msg_id] if msg_id else [EXEC_STATE]
    out = []
    for a in range(frm, to + 1, CHUNK):
        out += rpc("eth_getLogs", [{"address": OFFRAMP, "topics": topics, "fromBlock": hex(a), "toBlock": hex(min(a + CHUNK - 1, to))}])
    return out


def state_of(l):
    return int(l["data"][2:66], 16)


st = json.load(open(STATE)) if os.path.exists(STATE) else {"last": 0, "rescued": {}}
tip = int(rpc("eth_blockNumber", []), 16)
frm = st["last"] + 1 if st["last"] else tip - FIRST_SCAN
failed = [l for l in logs(frm, tip) if state_of(l) == FAILURE]
for l in failed:
    mid = l["topics"][3]
    if mid in st["rescued"]:
        continue
    tx = rpc("eth_getTransactionByHash", [l["transactionHash"]])
    if SENDER.lower()[2:] not in tx["input"].lower():
        continue  # someone else's message
    if any(state_of(x) == SUCCESS for x in logs(int(l["blockNumber"], 16), tip, mid)):
        st["rescued"][mid] = "already executed"
        continue
    log(f"failed Blink message {mid} (tx {l['transactionHash']}, gas {int(tx['gas'], 16)})")
    try:
        est = int(rpc("eth_estimateGas", [{"from": os.environ.get("DEPLOYER", "0x84811fa225461c24285E16F331Ec942ac9a1C199"), "to": OFFRAMP, "data": tx["input"]}]), 16)
    except RuntimeError as e:
        log(f"  dry run reverts, leaving it: {str(e)[:160]}")
        continue
    if DRY:
        log(f"  would re-execute with gas {est * 13 // 10}")
        continue
    pk = os.environ["PRIVATE_KEY"]
    pk = pk if pk.startswith("0x") else "0x" + pk
    r = subprocess.run(["cast", "send", OFFRAMP, tx["input"], "--gas-limit", str(est * 13 // 10), "--private-key", pk, "--rpc-url", RPC, "--json"],
                       capture_output=True, text=True)
    try:
        rc = json.loads(r.stdout)
    except ValueError:
        log("  send failed:", (r.stderr or r.stdout).replace(pk, "<key>")[-300:])
        continue
    ok = any(x["topics"][0] == EXEC_STATE and x["topics"][3] == mid and state_of(x) == SUCCESS for x in rc["logs"])
    log(f"  re-executed {rc['transactionHash']} -> {'SUCCESS' if ok else 'still failing'}")
    if ok:
        st["rescued"][mid] = rc["transactionHash"]

if not DRY:
    st["last"] = tip
    os.makedirs("cache", exist_ok=True)
    json.dump(st, open(STATE, "w"), indent=2)
log(f"scanned {frm}..{tip}, {len(failed)} failed message(s) on the OffRamp")
