# Token Radar — radar-2

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01)
[![Rank](https://make.fun/badge/token-radar-01/boedakgiunk/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01)
[![Reward](https://make.fun/badge/token-radar-01/boedakgiunk/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01)

A token launch radar for make.fun's [Build the best token launch radar](https://make.fun/bounty/token-radar-01) bounty.

It ranks pre-token protocols by implied value, calibrated from the snapshot itself: each category's multiple is the median market-cap / TVL of live-token protocols in that category, shrunk toward the global median, with growth, maturity and chain-breadth adjustments. No protocol name is special-cased.

- Snapshot: DefiLlama protocols, 2026-11-14, 758 protocols, 40 on the watchlist
- Board: 226 rows — the full rankable pre-token universe in the snapshot
- Model: radar-2 — `implied = round(TVL x categoryMultiple x growthMult x maturityMult x breadthMult)`
- Dashboard: static, no network, sortable/filterable board, Top 10 spotlight, per-protocol detail with model inputs and a 7-step farm plan

Run it: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>`
