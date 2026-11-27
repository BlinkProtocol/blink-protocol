"""Prints `export DEST_*=...` lines for a Foundry DeployDest broadcast (used by deploy-chain.sh)."""
import json
import sys

d = json.load(open(sys.argv[1]))
want = ["BlinkAdapter", "BlinkStockToken", "BlinkVault", "BlinkPriceRelay", "BlinkCreditMarket"]
names = ["DEST_ADAPTER", "DEST_RECEIPT", "DEST_VAULT", "DEST_PRICE_RELAY", "DEST_CREDIT_MARKET"]
got = {t["contractName"]: t["contractAddress"] for t in d["transactions"] if t["transactionType"] == "CREATE"}
rc = d.get("receipts") or []
assert all(r.get("status") in ("0x1", 1) for r in rc), "a deploy tx failed"
if not rc:  # e.g. the broadcast was interrupted before receipts were written
    print("parse_broadcast: no receipts, DEST_BLOCK=0 (set deployBlock by hand)", file=sys.stderr)
blk = min((int(r["blockNumber"], 16) for r in rc), default=0)
for w, n in zip(want, names):
    print(f"export {n}={got.get(w, '0x' + '0' * 40)}")
print(f"export DEST_BLOCK={blk}")
