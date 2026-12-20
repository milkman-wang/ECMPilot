# High hit rate but little improvement

A high hit rate can coincide with a worse P95. Check assignments, probe results and application timing separately.

## Check locally

```sh
ubus call ecmp-optimizer history '{"kind":"target","limit":8}'
```

1. Select one target, one WAN and a completed period. Look for new application handshakes and random controls in that period. Missing samples leave the gain unknown.
2. Compare mean, median and P95 alongside sample sizes, retransmissions and failed attempts. A few fast reconnects can dominate a short interval. See [metric definitions](../evaluation/metrics.md).
3. Check [upstream NAT](nat.md), address churn and whether the network distributes traffic by port. Strong probe results and weak business results can also reflect ageing or traffic that reuses existing connections.

## Recover and verify

For repeated slowdowns, switch to Observe and compare periods with similar load. Disable the target to stop probes. A gain below 2% does not turn it off automatically.
