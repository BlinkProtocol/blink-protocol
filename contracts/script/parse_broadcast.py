"""Prints `export DEST_*=...` lines for a Foundry DeployDest broadcast (used by deploy-chain.sh)."""
import json
import sys

d = json.load(open(sys.argv[1]))
want = ["BlinkAdapter", "BlinkStockToken", "BlinkVault", "BlinkPriceRelay", "BlinkCreditMarket"]
names = ["DEST_ADAPTER", "DEST_RECEIPT", "DEST_VAULT", "DEST_PRICE_RELAY", "DEST_CREDIT_MARKET"]
got = {t["contractName"]: t["contractAddress"] for t in d["transactions"] if t["transactionType"] == "CREATE"}
assert all(r["status"] in ("0x1", 1) for r in d["receipts"]), "a deploy tx failed"
blk = min(int(r["blockNumber"], 16) for r in d["receipts"])
for w, n in zip(want, names):
    print(f"export {n}={got.get(w, '0x' + '0' * 40)}")
print(f"export DEST_BLOCK={blk}")
