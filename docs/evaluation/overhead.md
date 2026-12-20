# What it costs to run ECMPilot

[简体中文](../zh/evaluation/overhead.md) · [Resource protection](../advanced/resources.md) · [Storage](../advanced/storage.md)

On a 24-target deployment of core 0.2.0-r1, the service averaged **1.797% of one CPU core** and **15.270 MiB of resident memory** during the sampled period. Short-lived helpers raised the observed combined peak to **28.160 MiB** in a separate audit. Plan for the peak alongside other services on the router.

## CPU, memory and Conntrack

The first capture supplied 377 status samples at 12-second intervals over 4,512 seconds. The [resource series](../public/data/resources.csv) groups those samples into 5-minute periods, including the remaining seconds in the last period. [Summary measurements](../public/data/overhead.csv) use all the samples.

| Metric | Mean | Observed high | Scope |
| --- | ---: | ---: | --- |
| Service CPU | 1.797% | 3.027% | 100% is one core. P95 was 2.421%. |
| Service RSS | 15.270 MiB | 15.781 MiB | Core and status process at sampling time |
| Conntrack entries | 7,077.21 | 8,716 | Whole router, limit 63,488 |

The highest observed system Conntrack usage was 13.73%. That includes unrelated connections. A separate 900.03-second audit sampled the service and temporary children around 225 control cycles. Their largest simultaneous RSS sum was 28,836 KiB. Ordinary periodic polling can miss helpers. RSS also counts shared pages in multiple processes.

All 377 snapshots belonged to one service run. None showed the core offline, a guard activation or a paused target. Sampling cannot exclude brief events between checks, memory growth over days or interruptions after this period.

## Probe traffic

Across 9,663 seconds the service attributed bytes to 12,473 of 12,473 marked probes. Outbound traffic was 2,134,520 bytes and inbound traffic was 1,156,780 bytes. That is about **1.29 attempts per second** and **2.725 kbit/s** combined.

`(2,134,520 + 1,156,780) × 8 / 9,663 / 1,000 ≈ 2.725`

These are bytes visible to Conntrack. Link framing, encapsulation and unrelated traffic are outside the calculation. When byte accounting is unavailable, check `probes_accounted` alongside attempts. Missing bytes do not establish zero cost.

The public release shares a ceiling of four concurrent probes across all targets and spaces launches by at least 252 ms. Discovery, independent retests and replenishment compete for that budget. [Planning tools](calculators.md) estimate demand from your own traffic.

## Forwarding cost

For 3,235 clean forwarded handshakes, the same initial SYN was matched at ingress and egress. The sample consists of 3,227 preferred and 8 ordinary handshakes in the two capture windows.

| Router transit time | Measured |
| --- | ---: |
| Median | 38 µs |
| P95 | 77 µs |
| Maximum | 9,662 µs |

This includes the router's existing forwarding work and queueing. There was no simultaneous, otherwise identical run with selection disabled. These measurements cannot isolate the incremental cost of the NAT rule. They also do not measure Internet RTT or sustained throughput.

## History and storage

The closing snapshot reported 340 KiB for system and business history and 248 KiB for port records. Prior archives were present. This footprint cannot predict a daily write rate or flash lifetime.

The public release budgets up to 64 MiB for each of the two stores. Persistent writes stop before free space would fall below 16 MiB. Allow at least 144 MiB after installation to use both full budgets, plus space for system updates. Retention can shorten under pressure. Power loss can remove unflushed records.

On the tested x86_64 systems the package pair used roughly 10 MiB with dependencies present. The [compatibility checks](../compatibility.md) recommend at least 512 MiB of RAM on similar systems, with more than 256 MiB available under ordinary load.

## LuCI in a separate run

Panel 0.2.0-r7 used the deployed static assets and read-only status and history calls through an isolated login environment. A 16-second closed-tab baseline provided the reference. The [LuCI measurements](../public/data/panel.csv) include concurrent activity in shared web processes. They measure router resources, excluding browser memory.

| Action | Duration | Web CPU change | Mean extra RSS | Peak extra RSS |
| --- | ---: | ---: | ---: | ---: |
| One foreground overview | 120.01 s | +0.7169 pp | +0.1315 MiB | +10.2605 MiB |
| Three rapid view switches | 19.26 s | +5.4868 pp | +0.4124 MiB | +8.4167 MiB |

Here **pp** means percentage points. The foreground peak exceeded an 8 MiB allowance despite a small average. A short switching burst is a different workload from leaving a tab open. Do not add peaks from separate observations as if they occurred together.

## Verify on your router

```sh
ubus call ecmp-optimizer status
ubus call ecmp-optimizer history '{"kind":"resource","limit":8}'
df -h / /tmp
grep MemAvailable /proc/meminfo
```

Compare quiet and busy periods on the same device. Record `ServiceCPU`, `ServiceRSSKiB`, available memory, Conntrack usage, `probe_limit`, `guard` and `history_error`. Repeat with LuCI closed and open. When limits interrupt selection, record ordinary fallback and [check the cause](../advanced/resources.md) before expanding the deployment.
