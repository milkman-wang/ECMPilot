# The server sees another source port

A router-side lookup and a public observation describe different points on the connection. Compare them only when you can identify the same new TCP connection at a server you control.

## Check locally

```sh
nft list table ip ecmp_optimizer
ubus call ecmp-optimizer status
```

1. Identify the actual output device and public IPv4. Match a new arrival by destination, time and client activity. An application behind a load balancer may see the balancer instead of the original peer.
2. A changing public port can indicate another NAT after OpenWrt. A matching port once cannot prove long-term preservation or a stable physical path. Compare several independent arrivals privately.
3. Check competing postrouting logic and reserved ports using the [isolation guide](../advanced/isolation.md). Check `conflicts` alongside handshake failures. Keep unrelated policies untouched.

## Recover and verify

Disable this target if preservation is unreliable. Re-enable after a controlled owner-side check. Do not upload peer addresses, packet captures or port lists.
