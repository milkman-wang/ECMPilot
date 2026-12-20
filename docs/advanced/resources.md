# Load protection

All targets share a single probe schedule. The normal limit is 4 in flight, with at least 252 ms between starts. A cold start with many targets takes longer because the scheduler preserves these limits.

## Read the guard state

Check the [warning and pause thresholds](../design.md#load-protection). Three consecutive warnings allow at most two probes at once, with at least 505 ms between starts. A hard limit or an unreadable Conntrack ceiling pauses probing immediately. Each recovery step needs five healthy minutes, first from paused to reduced speed, then back to normal.

Three consecutive failures or retransmissions for a target can defer that target by 15 minutes. Check `retry_after` before interpreting a quiet target as global load protection.

## Reduce work safely

In [Monitoring](../luci/monitoring.md), check service CPU, peak per-core soft IRQ load, available memory and Conntrack usage against [measured overhead](../evaluation/overhead.md). For sustained load, stagger activation, remove unnecessary targets and size each pool for demand. Keep protection thresholds in place.
