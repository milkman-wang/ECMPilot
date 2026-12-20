# Choose the selection rule

Start with `auto` and inspect one target on one WAN at a time. Mixing routes of different lengths can create an apparent split that disappears on each individual route.

## Clear latency bands

The core uses up to 96 recent valid exploration and random control observations. After at least 16 samples it looks for a large interior gap. Sparse tails do not qualify. With two convincing groups a fast observation can pass the quality test immediately. The port must still pass cooldown, occupation and expiry checks.

For example, two dense groups around 129 and 141 ms suggest a usable boundary. A single 141 ms result among many 129 ms samples is insufficient.

## Continuous or noisy results

Without clear bands, the fastest fifth becomes a candidate set. An independent [retest](retest.md) must match or beat both the rolling median and the current control median. Select `percentile` to require that step even when two groups seem distinct. Expect slower replenishment and compare actual fallbacks alongside RTT.

Change only `strategy`. Preview the change, apply it and record the time. Keep the server, port, pool floor and comparison periods consistent. Return to `auto` if more frequent fallbacks outweigh a small improvement in tail latency. [Algorithm details](../development/algorithm.md).
