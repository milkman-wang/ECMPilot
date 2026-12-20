# Selection algorithm

The core uses fresh exploration and random controls to estimate the baseline. Already selected ports would bias that distribution toward shorter handshakes.

## Finding a boundary

In [quality.go](../../packages/ecmp-optimizer/quality.go), sort the `n` valid observations. Require `n ≥ 16`. Consider only splits leaving at least `max(4, floor(n / 6))` samples on each side. Let `g` be the largest adjacent gap and `d` the difference between the two middle observations selected within the resulting groups.

- Require `g ≥ max(1 ms, 0.30 × IQR)`. The quartiles use indices `floor(n / 4)` and `floor(3n / 4)` from zero.
- Require `d ≥ 1 ms` and `g ≥ 0.28 × d`.
- Use the midpoint of the gap as the boundary. Otherwise use [percentile qualification](../../packages/ecmp-optimizer/percentile.go). The explicit `percentile` setting bypasses band detection for qualification.

## Reuse and failure

A successful measurement is only one condition for [adding a port to the pool](../../packages/ecmp-optimizer/pool.go). The pool also checks the WAN and destination, existing mappings, cooldown, reservations and time to expiry. Check existing connections separately to verify their NAT bindings.

The counters distinguish an empty slot at the cursor from an inactive pool. A slot can be assigned only once. The [business hit denominator](../evaluation/metrics.md#hit-rate) includes both forms of fallback. A control timeout supplies no RTT. Retain it in the failure count.
