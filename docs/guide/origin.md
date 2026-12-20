# From one tunnel to a port pool

The first observation was simple. A TCP tunnel with the same source address and destination could settle near 129 ms or 140 ms when only the local source port changed. That is consistent with ECMP hashing. Queueing, NAT and changes on the return path can also change latency.

## Keeping the winning socket

An early client opened 16 real tunnel connections at a time, measured WebSocket Ping/Pong RTT and jitter, then repeated the comparison independently. A candidate needed at least 3% lower RTT. The client kept the winning TCP connection for new logical streams. Existing streams drained naturally. The search ran every 15 minutes.

On one tunnel, RTT went from 139.59 to 128.51 ms, about 7.9% lower. Over the next 4.5 hours, 505 samples had a median of 129.4 ms and a maximum of 133.9 ms. That experiment measured a specific application connection.

## Closing the socket changes the question

A router cannot hand a pre-authenticated tunnel to arbitrary clients. It can test a source port, close the measurement connection and decide whether to use the port again after cooldown.

In a separate, pre-release study, three groups of 32 source ports were retested after 5, 15 and 60 minutes. In those groups, 32, 31 and 32 ports respectively returned to the same latency band. The 30-minute group was not completed. The 96 initial connections, 96 retests and 48 random controls made 240 handshakes. [Aggregated observations](../public/data/reconnect.csv).

## What the router can claim

The router measures TCP handshakes and can reuse a **port**, not the tunnel client’s authenticated session. Its automatic policy can accept a distinct fast band directly. Its percentile policy independently retests candidates. The original client's 3% switch rule does not control this router. The 2% used in field reports is a reporting category.

One endpoint retaining a band 95 times out of 96 does not predict every other network. [Read the implementation](../design.md) and [repeat the study on a service you control](../evaluation/experiment.md).
