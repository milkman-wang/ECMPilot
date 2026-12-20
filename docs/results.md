# What changed in a live network

[简体中文](zh/results.md) · [Production case](practice/production.md) · [Run a local comparison](evaluation/experiment.md)

An early deployment of core 0.2.0-r1 tracked 24 fixed IPv4 TCP endpoints across three uplinks for 2 h 41 min 03 s. **3,626 of 3,636 new connections used preferred ports.** Mean handshake RTT was **2.60 ms lower (4.15%)** than concurrent random probes, weighted by valid preferred business samples. One target's P95 rose despite a lower mean.

All 3,636 connections received a SYN-ACK, including 10 that fell back to ordinary ports. Four involved retransmissions. There were zero recorded failures, timeouts or port conflicts. Of 2,104 graded independent retests, 1,958 qualified again (93.06%).

<!-- interactive -->

## Handshake RTT

| Uplink | Targets | Preferred / new | Hit rate | Valid preferred / control RTTs | Mean reduction | Reduction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 15 | 2,550 / 2,560 | 99.61% | 2,269 / 1,301 | 2.83 ms | 4.72% |
| B | 7 | 966 / 966 | 100% | 864 / 528 | 1.78 ms | 2.72% |
| C | 2 | 110 / 110 | 100% | 94 / 176 | 4.50 ms | 3.50% |
| All | 24 | 3,626 / 3,636 | 99.72% | 3,227 / 2,005 | 2.60 ms | 4.15% |

All 24 targets had lower means and medians. For 21, either measure fell by at least 2%. That threshold describes effect size only. It carries no significance test and does not disable a target. P95 fell on 23 targets.

**T02 had a 100% hit rate and a slower tail.** On 170 valid business samples and 72 controls, the mean fell from 56.620 to 55.983 ms. P95 rose from 75.772 to 76.520 ms, an increase of 0.748 ms. A workload sensitive to slow requests needs its own application measurements.

## How to read the numbers

The counters span 9,663 seconds. Packet captures cover two shorter periods totaling 8,523 seconds (2 h 22 min 03 s). The clock below starts at the beginning of the counter period. Each end is exclusive.

| Elapsed seconds | Valid preferred / control | Ordinary fallback | Mean reduction |
| --- | ---: | ---: | ---: |
| 0–4,527 | 1,812 / 989 | 0 | 4.02% |
| 5,459–9,455 | 1,415 / 1,016 | 8 | 4.25% |

- Of 3,230 preferred and 2,008 control handshakes in the captures, three in each group had repeated SYNs. The latency comparison excludes those six. Eight ordinary fallbacks were recorded separately. Two more took place outside capture coverage.
- Each target's control consists of ordinary-range TCP probes on random ports during the same periods. We pooled the two periods within each target. Business and control samples need not arrive in pairs. No customer traffic was randomly assigned to a control group.
- Each target contributes its own difference in milliseconds and its own percentage reduction. Weighting each by valid preferred samples gives busier targets more influence. Giving every target equal weight yields **3.49 ms and 3.98%**. [Metric definitions](evaluation/metrics.md) explain why the two reductions move in different directions.

A SYN-ACK cannot identify the physical path or establish application health. Probe timing, upstream NAT, traffic mix and return paths can bias the comparison. The histogram and CDF pool raw counts by latency bucket. Different target mixes can move those curves independently of the per-target gains.

## Which experiments are comparable?

| Experiment | Observation | What it establishes |
| --- | --- | --- |
| Original tunnel, before packaging | 505 WebSocket samples over about 4.5 h | The client could keep its winning connection. |
| Same-port reconnects, before packaging | 240 TCP handshakes over about 61 min | 95 of 96 repeats stayed in the original latency band at one endpoint. |
| Scheduled retests, 0.1.0-r18 and 0.1.0-r23 | 14 targets, six rounds, delays from 150 to 3,210 s | 1,256 of 1,344 retests beat their contemporary control median. |
| Field deployment, 0.2.0-r1 | 24 targets, two captures within one short run | Allocation and latency of new business connections under real demand. |

These are independent observations. [Stability and reuse](evaluation/stability.md) describes their limits and missing long-term evidence. The public v1.0.0 packages have [separate isolated validation](compatibility.md). [Overhead](evaluation/overhead.md) covers probes, forwarding, storage and LuCI.

## Recalculate the snapshot

From a source checkout with Python 3.9 or newer, run the [offline calculator](../tools/research/recalculate.py). It uses the standard library, verifies the file checksums and checks that the counts agree across tables.

```sh
python3 tools/research/recalculate.py
python3 tools/research/recalculate.py --target T02 --measure p95
python3 tools/research/recalculate.py --group A --measure median --weight equal
```

The first command returns `gain_ms` of about 2.598 and `gain_pct` of about 4.1497. The second returns −0.748 ms. A negative reduction means a slowdown. For a separate download, keep all nine CSVs, the metadata and checksum file together and pass the directory with `--data`.

| Download | Coverage |
| --- | --- |
| [Targets](public/data/targets.csv) · [Windows](public/data/windows.csv) · [Trend](public/data/trend.csv) | Anonymous endpoint aggregates and relative intervals |
| [Histogram and CDF](public/data/histogram.csv) | Counts in 25 ms bins |
| [Reconnects](public/data/reconnect.csv) · [Retest age](public/data/age.csv) | Separate studies with no shared endpoint IDs |
| [Resources](public/data/resources.csv) · [Overhead](public/data/overhead.csv) · [LuCI](public/data/panel.csv) | Sampled resource use and separate UI measurements |
| [Metadata](public/data/metadata.json) · [SHA-256](public/data/SHA256SUMS) | Versions, units, inclusion rules and file integrity |

The site reads a static snapshot. It does not contact a router. The data omit addresses, ports, wall-clock times, providers, equipment and raw events. Published aggregates support recalculation of the weighted comparisons. They cannot reproduce individual packets, exact pooled quantiles or confidence intervals from raw observations.
