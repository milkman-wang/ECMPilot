# Selecting a port for the next connection

[简体中文](zh/design.md) · [Configuration](configuration.md) · [Measurements](results.md)

Some networks use the TCP five-tuple to choose a path. ECMPilot compares source ports while keeping the WAN address, server address and TCP destination port fixed. New connections get priority access to ports that recently performed well. RTT alone cannot identify a physical route.

## The packet path

1. Existing routing and policy rules choose the egress. In the IPv4 `ip ecmp_optimizer` table, a postrouting NAT chain at priority 98 matches the final device, destination address and TCP port. Replies, DNAT and established traffic bypass selection.
2. During the ten-second lease, a matching initial SYN can take one slot. The kernel assigns the source port immediately, without waiting for a probe. Conntrack keeps the mapping for the connection.
3. When a lookup misses, ordinary NAT takes over immediately. During observation, startup, a pause or lease expiry, new matches also use ordinary ports. Disabling the service leaves this isolation until [withdrawal](install.md#troubleshooting).
4. Every four seconds the service checks the WAN, Conntrack, allocation counters and available ports. It can remove or replace an unused slot atomically, leaving other slots in place.

Preferred ports occupy 61000–65535. Ordinary allocation and random controls use 1024–60999. Both respect configured exclusions. Reserve ports needed by other mappings. Avoid competing source NAT for the same traffic and avoid reusing the probe mark `0x45434d50` in policy rules.

## Measuring and qualifying

Probes bind to the current source IPv4 address and device, connect with a 2.5-second timeout, then close without application data. A marked local probe retains its chosen source port. The packet observer measures SYN to SYN-ACK. Retransmitted or missing handshakes are counted separately and excluded from the clean RTT distribution. There is no TLS handshake or application health check.

- Cold start samples 96 new ports, then up to 32 more per batch, with an initial ceiling of 512. The global warm-up limit is 8 starts per second and 8 in flight. Regular work uses 4 and 4. Each target is capped at 4 starts per second and 2 in flight.
- Auto checks up to 96 recent valid discovery and control samples for two distinct latency bands. When the split is clear, ports in the faster band can qualify immediately. [Band detection](development/algorithm.md)
- With a continuous distribution, the fastest fifth are candidates. An independent retest must be at least as fast as both the rolling median and the current control median. A suspected baseline shift from a small control batch triggers more sampling before invalidation.
- The ordinary cycle is 15 minutes after a batch. Low inventory can accelerate replenishment. Rounds normally use up to eight controls and eight retests. Below one quarter of the target this rises to 16 each. Discovery is capped at 96 per maintenance batch. Three consecutive unsuccessful or retransmitted probes defer that target for 15 minutes.

## Lifetime and reuse

The configured floor is 32, 64 or 128. Repeated demand pressure or a confirmed miss can double the goal up to 128. A full day of surplus can halve it down to the floor. The goal is a scheduling target, never a guaranteed stock level.

Each pool belongs to a target, WAN, outbound address and server endpoint. A new WAN address invalidates the old pool. Busy, excluded, pending, reserved and cooling ports are ineligible. A released port must clear Conntrack and the 125-second hold. A qualifying handshake without retransmission can renew its rating.

With suitable spares, rotation starts after 45 minutes. Ratings expire at 60 minutes. A slot can be retired a little earlier to cover the allocation lease. If the next slot is empty the connection falls back, even when later slots hold usable ports.

<a id="anchor"></a>

## Upstream NAT anchor

Behind carrier CGNAT the server sees a second translation. Many CGNATs map endpoint-independently: while any session from an internal address and port is alive, every new connection from it gets the same public port. After the last session closes, the mapping lapses within seconds and the next connection gets another public port. A probe closes long before its port can be retested or issued, so the measured path is gone. Check this on your server first. [Check an upstream NAT](start/preflight.md#check-an-upstream-nat)

With `anchor` set on a target, the first probe of a preferred port waits until an idle TCP connection from the same WAN address, device and source port to the anchor endpoint is open. The anchor stays open while the port is queued, awaiting a retest, in inventory or published, and closes once no measurement can still be used. Targets with the same WAN address, device and anchor endpoint share it. TCP keepalive, 30 seconds idle and three probes 10 seconds apart, keeps the upstream session active.

- Opening an anchor counts as a probe start within the same rate and concurrency limits. If it fails, the probe is dropped without a result and the port cools down. Three consecutive connection failures defer the target for 15 minutes. A local bind conflict, `EADDRINUSE` or `EADDRNOTAVAIL`, only cools that port and does not count toward the deferral. An anchor that dies during a probe makes it a bind error.
- When an anchor closes, resets or times out, every measurement of that port is discarded, its slot is withdrawn and the port becomes a fresh candidate after cooldown. A retest never opens a new anchor.
- Each combination of WAN address, device and anchor endpoint holds at most 256 anchors. Separate devices form separate groups, and their limits add up. Each uses a socket, a Conntrack entry and one public port of the upstream NAT. Check the carrier's port quota.
- Anchors carry the probe mark and keep their source port. They never enter selection. Business connections to the target use a different five-tuple and keep ordinary Conntrack behavior.

Use a separate endpoint that accepts connections and keeps them open without sending data. Anchors cannot help when the upstream NAT maps per destination or randomizes every connection.

## Counters

| Field | Meaning |
| --- | --- |
| `issued` | Successful preferred lookups. Confirm end-to-end preservation on your server when upstream NAT may rewrite ports. |
| `fallback_empty` | A live lookup missed a slot. |
| `fallback_inactive` | Selection was bypassed, including observation, pilot bypass and lease expiry. |
| `non_initial`, `probe_nat` | Loose tracking of non-initial traffic and marked probes. Neither belongs in the business hit rate. |
| `stock`, `available`, `spare`, `cooling` | Goal, unspent slots, eligible reserves and held inventory. |
| `checked`, `kept` | Graded port retests and those meeting the quality cutoff. |
| `anchor` | With an anchor set: endpoint, open connections, limit and the totals `opened`, `failed`, `lost`, `limited`. |

Compare counter differences for one uninterrupted run. Keep Observe, Pilot and Live periods separate. See [hit rate, latency and retests](evaluation/metrics.md) for the calculations.

## Load protection

| Metric | Warning | Hard pause |
| --- | ---: | ---: |
| Service CPU, one core | ≥5% | ≥10% |
| Mean system CPU | ≥75% | ≥90% |
| Busiest core softirq | ≥60% | ≥80% |
| Service memory | ≥24 MiB | ≥32 MiB |
| Available memory, [by RAM tier](compatibility.md#memory-tiers) | Below 64–256 MiB | Below 32–128 MiB |
| Conntrack usage | ≥60% | ≥80% |

Every 3 consecutive warnings lower the rate and concurrency by one step, from 8 to 4 to 2. The minimum gaps are 126, 252 and 505 ms. A hard limit or an unreadable Conntrack limit pauses probes and preferred assignments. New connections can use ordinary ports. Existing mappings stay in place. Each step requires 5 continuously healthy minutes. A pause clears to 2, then 4. Only unfinished warm-up can return to 8. A new warning restarts the timer.

## Limits

ECMP can ignore ports, change its hash, or rebalance flows. Upstream NAT can change the publicly visible five-tuple. Return-path variation and short-lived queueing can dominate RTT. Hardware acceleration and unusual policy routing need local verification. ECMPilot cannot move an established TCP connection, select an ISP, speed up a server or guarantee lower application latency.
