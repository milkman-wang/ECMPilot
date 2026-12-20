# Load protection

All targets share a single probe schedule. The normal limit is 4 in flight, with at least 252 ms between starts. A cold start with many targets takes longer because the scheduler preserves these limits.

## Read the guard state

See the [warning and pause thresholds](../design.md#load-protection). Three successive warnings reduce concurrency to 2 and spacing to 505 ms. A hard threshold pauses probing immediately. An unreadable Conntrack ceiling also triggers a pause. Each step toward recovery requires 5 healthy minutes. Recovery from pause passes through the reduced rate.

Three consecutive failures or retransmissions for a target can defer that target by 15 minutes. Check `retry_after` before interpreting a quiet target as global load protection.

## Reduce work safely

Inspect [monitoring](../luci/monitoring.md) for service CPU, the busiest core's soft interrupts, free memory and connection tracking. Separate a short cold-start peak from sustained growth. Stagger target activation, reduce unnecessary targets with their owner's approval and keep stock floors proportional to demand. Preserve all protection thresholds. Compare with the [measured overhead](../evaluation/overhead.md).
