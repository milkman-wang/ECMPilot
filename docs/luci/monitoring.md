# Monitoring

[简体中文](../zh/luci/monitoring.md) · [Load protection](../advanced/resources.md) · [Resource cost](../evaluation/overhead.md)

**Monitor** covers the router and all targets. When several services stop receiving preferred ports together, check **Health → Protection** and compare event times with the resource chart. For a single service, start in [Target details](details.md).

![Simulated service CPU of 0.54%, resident memory of 11.3 MiB and 1,768 of 32,768 Conntrack entries](../assets/guide/en/monitoring.png)

## Resources

Cards show current values. Charts track CPU and peak memory over time. In this simulation, watch for a rise in service memory (11.3 MiB) or a drop in available system memory (358.0 MiB). Compare with [measured costs](../evaluation/overhead.md).

| Protection metric | Warning | Hard pause |
| --- | ---: | ---: |
| Service CPU, one core | ≥ 5% | ≥ 10% |
| Service resident memory | ≥ 24 MiB | ≥ 32 MiB |
| System CPU, average | ≥ 75% | ≥ 90% |
| Highest per-core soft IRQ | ≥ 60% | ≥ 80% |
| Available system memory | < 256 MiB | < 128 MiB |
| Conntrack utilization | ≥ 60% | ≥ 80% |

Three consecutive warnings reduce global concurrency to two and space probe starts at least 505 ms apart. A hard threshold or an unreadable Conntrack limit immediately pauses probes and preferred assignments. Matching new flows use ordinary ports. Existing flows keep their mappings.

Recovery requires five continuously healthy minutes per step. A hard pause first returns to reduced speed. Another five healthy minutes restore the normal rate. Any new warning restarts the timer. A single healthy snapshot is insufficient.

## Probe cost

| Field | Meaning |
| --- | --- |
| Global rate | Starts over the last 60 seconds divided by 60. Normal starts are at least 252 ms apart |
| Concurrency | Active probes and current limit. All targets share a normal limit of four |
| Traffic today | Metered transmit and receive bytes since midnight on the router |
| Metered today | Metered attempts divided by all probe attempts. With partial coverage, the displayed byte total covers only metered probes |
| WAN table | Bytes sent and received, retests and metering coverage over the selected period. The period may differ from today |

When estimating the [probe budget](../evaluation/calculators.md#budget), separate warm-up, early refills and throttling. For application throughput, check the traffic counters on the interface.

## Health and events

1. Verify **Core service**, **Last snapshot**, **Configuration** and **API**. For stale or read-only status, refresh and check package compatibility and write permissions.
2. Align rate limits, pauses and recoveries under **Events**. Check per-core soft IRQ even when average CPU looks normal. Near the Conntrack limit, look for bursts and long-lived flows. Keep existing tracking entries intact.
3. Compare increments for port conflicts, empty fallbacks and inactive fallbacks. For one affected service, inspect [source port conflicts](../advanced/isolation.md) and [cooldowns](ports.md). For history write failures, [check storage and logs](../troubleshooting/logs.md).
4. Leave protection enabled. To reduce probe demand, disable low-priority targets and apply. After recovery, restore them one by one. Observe continues probing, and pausing page refresh leaves the core running.
