# Retests and changes over time

A fast first sample may reflect a quiet moment. Retesting asks whether the same port remains competitive after the previous connection has cleared. This is a test of measured RTT persistence, with no knowledge of the physical route.

## Qualification timeline

1. Record a valid SYN to SYN-ACK observation. Count retransmission or a missing handshake separately.
2. Wait for the port to leave Conntrack and respect the 125-second reuse barrier. Do not keep redialing to test an idle interval.
3. For a percentile candidate, compare the independent result with both relevant medians. A delayed or missing comparison is distinct from a measured failure.
4. Keep eligible ports out of allocation while occupied, reserved, excluded or cooling. With replacements, start rotating older quality records at 45 minutes. They expire at 60 minutes. A clean business handshake can refresh quality.

## Interpret retention

Use the same target and time range for `kept / checked`. When `checked` is zero the retention rate is unknown. Compare [port age groups](../results.md) and the control series. A simultaneous rise in both series can reflect congestion.

The optional `validation_batches=2` study consumes part of the same probe budget without feeding the pool. See the [study schedule](../configuration.md#modes). Do not combine its delayed reconnects with ordinary production handshakes.
