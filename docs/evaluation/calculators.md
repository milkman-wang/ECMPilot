# Estimate probe traffic, stock and benefit

These calculators run locally. They use the numbers you enter and never connect to the router or the target. Change one input at a time to see which assumption matters.

<!-- interactive -->

<a id="budget"></a>

## Probe budget

For `N` similar targets with `E` new probes, `C` controls and `R` retests per round, assume `N × (E + C + R)` attempts. Multiply by 96 nominal quarter-hours and the combined send and receive bytes per attempt. Divide by 1,048,576 for MiB/day.

Example with 24 targets, 16 new ports, 8 controls, 8 retests and 300 B per connection gives 768 attempts per round and 21.09 MiB/day. At 252 ms between starts, the gap from the first start to the last is at least 193.284 seconds. The degraded interval is 505 ms. Four concurrent probes, timeouts, startup, recovery and replenishment change actual timing. A full batch is followed by a wait. This estimate is neither a cap nor a promise of 96 rounds.

<a id="inventory"></a>

## Pool size

Estimate the spare capacity needed during a refill gap as `ceil((new connections per minute × gap in seconds / 60 + extra burst) × (1 + margin / 100))`. Round up to 32, 64 or 128. With 12 per minute, a 125-second gap, 8 extra arrivals and 20% headroom, the estimate is 40. Try a floor of 64.

The refill gap is an assumption. Measure it at the busiest times. A 60-second average lifetime followed by 125 seconds of cooldown ties up about 37 ports at that rate. Occupied ports are separate from ready stock. Above 128, review the workload and fallbacks. Raising the floor cannot fix an empty head slot on its own.

<a id="benefit"></a>

## Weighted benefit

For one endpoint and interval, compute `D = control mean − preferred mean`. Relative reduction is `100 × D / control mean`. Hit rate is `issued / (issued + empty + inactive)`. With 135 ms, 130 ms, 96 hits, 3 empty and 1 inactive, the difference is 5 ms (3.70%). At a 96% hit rate, assuming ordinary connections match the controls, that is 4.8 ms per attempt.

A negative result is possible. Use completed pairs and report failures separately. For multiple targets weight **each target’s own reduction** by its valid preferred sample count. [Read the definitions](metrics.md).
