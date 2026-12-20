# Choose the selection rule

Start with `auto`. Look at one target and WAN at a time. Combining gateways with different distances can manufacture a gap that no single endpoint exhibits.

## Clear latency bands

The core uses up to 96 recent valid exploration and random control observations. After at least 16 samples it looks for a large interior gap. Sparse tails do not qualify. With two convincing groups a fast observation can pass the quality test immediately. The port must still pass cooldown, occupation and expiry checks.

For two dense groups around 129 and 141 ms, the middle gap is a plausible boundary. A single 141 ms outlier among otherwise similar 129 ms results is insufficient. These numbers illustrate the rule.

## Continuous or noisy results

Without clear bands, the fastest fifth becomes a candidate set. An independent [retest](retest.md) must also pass the rolling and current control medians. Select `percentile` to require that step even when two groups seem distinct. Expect slower replenishment and compare actual fallbacks alongside RTT.

Change only `strategy`, preview the target and keep its endpoint, stock and observation window stable. Record the change. Return to `auto` if slow refills outweigh a small change in tail latency. [Algorithm details](../development/algorithm.md).
