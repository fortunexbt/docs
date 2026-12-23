---
what: Agents propose trading strategies, and Archon tests them on prices they have not seen and counts every attempt.
literals:
---
## Check it

The strategies are private. The standard they are judged by is public, and so is the program that checks a record against it. Its demo builds a small record from made-up prices, verifies it, then changes one verdict and shows the check refusing it.

```bash
git clone https://github.com/archonHL/archon.git
cd archon
PYTHONPATH=src python3 -m archon_contract demo
```

It then rebuilds the hash chain around the change, so that every link agrees again, and the check refuses that too.

## Limits

- The search, the market data and the trading engine are not public, so a real verdict can't be run again from outside.
- No full production record is published. The verifier can be tried on its demo and on records you make.
- A chain proves a copy up to its last entry. Cutting off recent entries shows only against a copy that has them.
- Past results, real or simulated, say little about future ones.
