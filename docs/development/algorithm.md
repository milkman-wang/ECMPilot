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

## Replenishment on `main`

These changes are planned for v1.0.1. The v1.0.0 downloads keep their original behavior.

The kernel consumes map entries in order. A free port farther down the queue cannot cover an empty entry at the cursor. The publisher fills gaps in place and keeps up to 8 qualified replacements when at least 16 entries are available. It never moves an unspent port to another live entry. A new SYN may have consumed the old entry while the update was being prepared.

The scheduler checks the next 16 positions for expiry within 180 seconds. During the second half of a normal 15-minute interval, it can bring the next retest forward when at least 3 entries are about to expire and the gaps plus expiring entries outnumber the replacements. This requires a full batch of 8 eligible candidates. The batch uses the next scheduled round, adds no exploration and leaves the 125-second cooldown in place. A burst or a change in the RTT distribution can still cause ordinary fallback.

Eligible targets start one at a time. The minimum gap is 30 seconds at 4 probes per second and 58 seconds at 2. The scheduler counts from the last actual start, including after a pause. Targets with more connections recorded today for the same WAN, source address and destination start first.
