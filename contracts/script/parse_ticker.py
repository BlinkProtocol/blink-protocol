"""Prints `export N_*=...` for a DeployTicker broadcast (used by add-asset.sh)."""
import json, sys
d = json.load(open(sys.argv[1]))
got = {t["contractName"]: t["contractAddress"] for t in d["transactions"] if t["transactionType"] == "CREATE"}
assert "BlinkAdapter" not in got, "run-latest.json is a DeployDest broadcast, not DeployTicker"
rc = d.get("receipts") or []
assert rc and all(r.get("status") in ("0x1", 1) for r in rc), "a deploy tx failed or has no receipt"
z = "0x" + "0" * 40
for k, n in (("BlinkStockToken", "RECEIPT"), ("BlinkVault", "VAULT"), ("BlinkPriceRelay", "RELAY"), ("BlinkCreditMarket", "MARKET")):
    print(f"export N_{n}={got.get(k, z)}")
print(f"export N_BLOCK={min(int(r['blockNumber'], 16) for r in rc)}")
