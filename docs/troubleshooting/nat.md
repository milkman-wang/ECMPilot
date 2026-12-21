# The server sees another source port

Match the same new TCP connection at the router and server, then compare the source ports each side records.

## Check locally

```sh
nft list table ip ecmp_optimizer
ubus call ecmp-optimizer status
```

1. Identify the actual output device and public IPv4. Match a new arrival by destination, time and client activity. An application behind a load balancer may see the balancer instead of the original peer.
2. An upstream NAT may change the port after OpenWrt. Check several fresh connections. A single match cannot establish long-term stability or identify a physical path. When the port changes with every connection but holds while another connection from the same source port stays open, configure an [anchor](../reference/target.md#anchor).
3. Check competing postrouting logic and reserved ports using the [isolation guide](../advanced/isolation.md). Check `conflicts` alongside handshake failures. Keep unrelated policies untouched.

## Recover and verify

Disable the target if ports change frequently. Re-enable it after the two sides agree across multiple new connections.
