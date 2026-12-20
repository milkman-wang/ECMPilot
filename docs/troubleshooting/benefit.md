# High hit rate but little improvement

Separate allocation, probe quality and business impact. A high count of preferred ports can coexist with a worse P95.

## Check locally

```sh
ubus call ecmp-optimizer history '{"kind":"target","limit":8}'
```

1. Select one target, one WAN and completed windows. Confirm actual new business handshakes and a random control in the same period. Empty paired coverage cannot establish a zero gain.
2. Compare mean, median and P95 alongside sample sizes, retransmissions and failed attempts. A few fast reconnects can dominate a short interval. See [metric definitions](../evaluation/metrics.md).
3. Check [upstream NAT](nat.md), address churn and whether the network distributes traffic by port. Strong probe results and weak business results can also reflect ageing or traffic that reuses existing connections.

## Recover and verify

For repeated deterioration, compare like windows and return this target to observation while investigating. Disable the target if probing is no longer justified. The 2% label never triggers automatic deactivation.
