# Load protection

The global warm-up limit is 8 starts per second and 8 in flight. Regular work uses 4 and 4. Each target is capped at 4 starts per second and 2 in flight. A shortage after activation stays within the regular budget.

## Read the guard state

Every 3 consecutive warnings lower the rate and concurrency by one step, from 8 to 4 to 2. The minimum gaps are 126, 252 and 505 ms. A hard limit or an unreadable Conntrack limit pauses probes and preferred assignments. New connections can use ordinary ports. Existing mappings stay in place. Each step requires 5 continuously healthy minutes. A pause clears to 2, then 4. Only unfinished warm-up can return to 8. A new warning restarts the timer. [All thresholds](../design.md#load-protection) · [Memory tiers](../compatibility.md#memory-tiers)

Three consecutive failures or retransmissions for a target can defer that target by 15 minutes. Check `retry_after` before interpreting a quiet target as global load protection.

## Reduce work safely

In [Monitoring](../luci/monitoring.md), check service CPU, peak per-core soft IRQ load, available memory and Conntrack usage against [measured overhead](../evaluation/overhead.md). For sustained load, stagger activation, remove unnecessary targets and size each pool for demand. Keep protection thresholds in place.
