# Selecting a port for the next connection

[简体中文](zh/design.md) · [Configuration](configuration.md) · [Measurements](results.md)

ECMP can assign different next hops to different five-tuples. ECMPilot tests a practical question. With the same egress address, destination, protocol and source port, does the next TCP handshake still tend to be fast? A fast handshake alone cannot identify a physical route.

## The packet path

1. Existing routing and policy rules choose the egress. In the IPv4 `ip ecmp_optimizer` table, a postrouting NAT chain at priority 98 matches the final device, destination address and TCP port. Replies, DNAT and established traffic bypass selection.
2. A matching initial SYN can consume one map slot under a ten-second lease. The kernel assigns the source port. The application waits for neither a probe nor a userspace packet verdict. Conntrack keeps the binding for the connection.
3. When a lookup misses, ordinary NAT takes over immediately. During observation, startup, a pause or lease expiry, new matches also use ordinary ports. Disabling the service leaves this isolation until [withdrawal](install.md#troubleshooting).
4. The daemon checks the egress, Conntrack, allocation counters and available ports every four seconds. It can retire or replace an unconsumed slot atomically. Other slots retain their indexes. A retired key can cause a fallback even if a later key is usable.

Preferred ports occupy 61000–65535. Ordinary allocation and random controls use 1024–60999. Both respect configured exclusions. Reserve ports needed by other mappings. Avoid competing source NAT for the same traffic and avoid reusing the probe mark `0x45434d50` in policy rules.

## Measuring and qualifying

Probes bind to the current source IPv4 address and device, connect with a 2.5-second timeout, then close without application data. A marked local probe retains its chosen source port. The packet observer measures SYN to SYN-ACK. Retransmitted or missing handshakes are counted separately and excluded from the clean RTT distribution. There is no TLS handshake or application health check.

- Cold start draws 96 new ports, followed by batches of up to 32 with a discovery ceiling of 512. All targets share a limit of four concurrent probes, at least 252 ms between launches.
- The latest 96 valid exploration and control observations form a local baseline. With enough samples, auto mode looks for a gap between two populated bands. It checks the gap against 1 ms, the interquartile range and the distance between band centers. Low-band discoveries can qualify immediately.
- With a continuous distribution, the fastest fifth are candidates. An independent retest must be at least as fast as both the rolling median and the current control median. A suspected baseline shift from a small control batch triggers more sampling before invalidation.
- The ordinary cycle is 15 minutes after a batch. Low inventory can accelerate replenishment. Rounds normally use up to eight controls and eight retests. Below one quarter of the target this rises to 16 each. Discovery is capped at 96 per maintenance batch. Three consecutive unsuccessful or retransmitted probes defer that target for 15 minutes.

## Lifetime and reuse

The configured floor is 32, 64 or 128. Repeated demand pressure or a confirmed miss can double the goal up to 128. A full day of surplus can halve it down to the floor. The goal is a scheduling target, never a guaranteed stock level.

Each port is scoped to a target, WAN, local egress address and remote endpoint. A new WAN address discards the old inventory. Busy, excluded, pending, reserved and cooling ports are ineligible. A released port must clear Conntrack and the 125-second hold. A clean real handshake below the current cutoff can renew quality. Stale entries are rotated with spare capacity starting at 45 minutes, staggered by port. Evidence expires at 60 minutes. A lease safety margin can retire a slot earlier.

Ports measured together can expire together. A gap at the allocation cursor sends that connection to ordinary NAT even when later slots still have stock.

## Counters

| Field | Meaning |
| --- | --- |
| `issued` | Successful preferred lookups. Confirm end-to-end preservation on your server when upstream NAT may rewrite ports. |
| `fallback_empty` | A live lookup missed a slot. |
| `fallback_inactive` | Selection was bypassed, including observation, pilot bypass and lease expiry. |
| `non_initial`, `probe_nat` | Loose tracking of non-initial traffic and marked probes. Neither belongs in the business hit rate. |
| `stock`, `available`, `spare`, `cooling` | Goal, unspent slots, eligible reserves and held inventory. |
| `checked`, `kept` | Graded port retests and those meeting the quality cutoff. |

Use counter differences within one uninterrupted target lifetime. A full matching-flow hit rate divides issued by issued plus both fallback types. Report observation and pilot windows separately. P95 is the nearest-rank 95th percentile. RTT jitter here is the population standard deviation.

## Load protection

| Metric | Warning | Hard pause |
| --- | ---: | ---: |
| Service CPU, one core | ≥5% | ≥10% |
| Mean system CPU | ≥75% | ≥90% |
| Busiest core softirq | ≥60% | ≥80% |
| Service memory | ≥24 MiB | ≥32 MiB |
| Available system memory | <256 MiB | <128 MiB |
| Conntrack usage | ≥60% | ≥80% |

Three consecutive warnings reduce the budget to two concurrent probes with 505 ms spacing. A hard limit pauses selection immediately. Each recovery step needs five uninterrupted healthy minutes. Paused targets first return at reduced speed. A missing Conntrack limit also blocks selection.

## Limits

ECMP can ignore ports, change its hash, or rebalance flows. Upstream NAT can change the publicly visible five-tuple. Return-path variation and short-lived queueing can dominate RTT. Hardware acceleration and unusual policy routing need local verification. ECMPilot cannot move an established TCP connection, select an ISP, speed up a server or guarantee lower application latency.
