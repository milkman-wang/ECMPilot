# How long does a fast port stay fast?

[简体中文](../zh/evaluation/stability.md) · [Data and charts](../results.md) · [Retests and drift](../advanced/retest.md)

In one early test, 95 of 96 connections reopened with the same source port stayed in their original latency band. The test covered one WAN and three idle intervals. It cannot identify the physical route or predict how long another network preserves a mapping.

## Keeping the winning tunnel

The original tunnel client tried 16 connections about every 15 minutes. It measured median RTT and jitter with WebSocket Ping/Pong and required at least a 3% reduction on both the first and independent checks. New streams used the winning socket while existing streams finished on the previous one.

In the reported example the first switch took RTT from 139.59 to 128.51 ms, a reduction of 11.08 ms (about 7.9%). Over the next 4.5 hours, 505 monitoring samples had a median of 129.4 ms and a maximum of 133.9 ms.

The operator reported these figures without individual samples or a simultaneous control series. Keeping the winning socket avoided redialing. ECMPilot assigns a source port to a **new** TCP connection. It has no access to the WebSocket session and uses a different selection rule.

## Reconnecting with the same port

The reconnect test held the public source address, server address, TCP destination port and protocol fixed. Both ends matched SYN and SYN-ACK sequence information. Idle time ran from the previous close to the next SYN. The test lasted about 61 min 25 s.

The first 96 ports fell into two bands. A fixed dividing line of 134.829 ms put 46 below it and 50 above it. Three disjoint groups of 32 ports each returned once. Every group also included 16 interleaved fresh random ports. All 240 handshakes were usable.

| Planned idle | Actual idle, seconds | Fast stayed fast | Slow stayed slow | Fresh ports in fast band |
| --- | ---: | ---: | ---: | ---: |
| 5 min | 300.05–300.97 | 16 / 16 | 16 / 16 | 11 / 16 |
| 15 min | 900.05–901.86 | 14 / 15 | 17 / 17 | 7 / 16 |
| 60 min | 3,600.05–3,601.59 | 15 / 15 | 17 / 17 | 7 / 16 |

For selection, the useful comparison is **45 of 46 previously fast ports versus 25 of 48 fresh ports** in the fast band. The single change occurred in the 15-minute group. Each delay used different ports. There is no complete 30-minute comparison and no evidence that waiting longer improves the odds. [Reconnect aggregates](../public/data/reconnect.csv)

A repeated client-side port is insufficient when another NAT can rewrite it. Confirm the public tuple at your own server. Even an unchanged tuple and similar RTT can be consistent with multiple routes and different reverse paths.

## Retesting the fastest fifth

A later experiment sampled 14 endpoints. Four rounds on 0.1.0-r18 ran within an observation span of 1 h 55 min 36 s. Two further rounds on 0.1.0-r23 fell within 2 h 09 min 40 s. These are separate collection spans. The table reports actual time from each candidate's initial SYN to its retest.

Each round began with 96 exploratory ports per target. From the fastest fifth of valid results, 16 were drawn without replacement. Four went to each delay. A random ordinary-range control accompanied each retest. The order of the two attempts varied.

| Planned delay, s | Observed range, s | Complete RTT pairs | Below control median | Mean reduction, equal targets |
| ---: | ---: | ---: | ---: | ---: |
| 150 | 150.1–210.8 | 336 | 310 / 336 | 4.56% |
| 1,040 | 1,040.2–1,109.6 | 336 | 313 / 336 | 4.80% |
| 2,840 | 2,840.1–2,895.9 | 335 | 318 / 336 | 5.09% |
| 3,210 | 3,210.1–3,253.5 | 336 | 315 / 336 | 4.16% |

One of the 1,344 controls failed, leaving 1,343 complete RTT pairs. A retest passed only when its RTT fell strictly below the median of valid controls for its target, round and delay. Other controls in the affected group still allowed that candidate to be graded. In total **1,256 of 1,344 retests passed (93.45%)**. [Retest intervals](../public/data/age.csv)

The observed rates do not show a steady decline across these delays. Groups are small within each target and nearby attempts can share queueing conditions. The result cannot set a universal expiration time. The current `validation_batches=2` option runs two rounds per initialization. Each round needs at least 80 valid samples out of 96 to select 16 ports. Study candidates stay out of the live pool.

## What the router can reuse

A candidate must survive the 125-second hold and have no conflicting Conntrack entry. Cooling and quality age are separate. Rotation can start after 45 minutes and the evidence expires at 60 minutes. A changed egress address invalidates the old inventory. An eligible port can also be retired before expiry to protect the allocation lease.

Even when a port stayed fast in the 60-minute test, the live service would need a fresh measurement by then. The routine field result of 1,958 / 2,104 uses [the current qualification rule](metrics.md#probe). The scheduled experiment required a result strictly below its group median.

## What remains unknown

The 24-target field run lasted 2 h 41 min 03 s. Published data do not yet cover a full 24-hour, 7-day or 30-day field comparison.

For a [longer comparison](experiment.md), separate egress address changes, service restarts and policy changes. Report gaps and the number of intervals with both business and control RTTs. Compare peak and quiet periods, the slow tail, fallbacks, retransmissions and application errors. A single good hour cannot answer those questions.
