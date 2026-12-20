# Is my network a good fit?

The most useful test is whether the same source port tends to retain its advantage on the next connection. Check these six conditions before making any changes. The checklist runs locally and needs no address or credentials.

<!-- interactive -->

## Six checks

| Check | What to look for |
| --- | --- |
| Transport | The outer connection is IPv4 TCP. UDP, QUIC and IPv6 are outside this release. |
| Endpoint | One server IPv4 address and TCP port remain stable during the test. |
| Egress | The router sees these connections leave on the same device and IPv4 address. |
| Permission | The server operator allows repeated TCP handshakes with no application data. |
| Upstream NAT | If another device rewrites ports, verify the public tuple at the service. |
| New connections | A new remote TCP connection is created often enough to use the pool. |

## Read the result

A fixed endpoint with predictable egress and repeated fresh connections is a good candidate. Use observation first to check RTT bands and retest retention. A second NAT, changing IP or uncertain exit needs verification. A tunnel that stays open for months has few chances to benefit. Without permission, or with an unsupported transport, keep probes disabled.

A reliable port mapping alone cannot guarantee an improvement. [Compare measurements](../evaluation/metrics.md) before increasing stock.
