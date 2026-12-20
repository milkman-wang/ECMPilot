# Retests and changes over time

A single fast handshake may reflect a quiet moment. Retest the port after the connection clears to see whether its timing advantage lasts. RTT alone cannot identify a physical route.

## Qualification timeline

1. Record a valid SYN to SYN-ACK observation. Count retransmission or a missing handshake separately.
2. Wait for the port to leave Conntrack and respect the 125-second reuse barrier. Do not keep redialing to test an idle interval.
3. A percentile candidate must match or beat both the rolling median and the current random-control median. A missing or delayed control leaves the result undecided.
4. Keep eligible ports out of allocation while occupied, reserved, excluded or cooling. With replacements, start rotating older quality records at 45 minutes. They expire at 60 minutes. A clean business handshake can refresh quality.

<a id="interpret-retention"></a>

## Interpret the retest pass rate

Calculate the retest pass rate as `kept / checked` for one target and period. A zero denominator means there is no result yet. Compare [retest intervals](../results.md) with the simultaneous controls. If both groups slow down, check for congestion.

[Scheduled retests](../configuration.md#modes) share the usual probe budget. Keep their results separate from live handshakes. Study ports stay out of the live pool.
