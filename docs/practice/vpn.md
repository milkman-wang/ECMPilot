# VPN and remote access over TCP

`Remote client → existing WAN → VPN gateway:1194/TCP → internal services`

## Check the transport

This example assumes a VPN explicitly configured for TCP. The port number alone cannot identify the protocol. Check the outer connection in the client, keep a separate administrative path and obtain the gateway owner's permission. A UDP tunnel carrying inner TCP traffic has no matching outer TCP handshake. For a direct remote desktop session, use its actual public TCP gateway.

![Demonstration of endpoint, mode and WAN columns in target management](../assets/guide/en/manage.png)

## Protect the main session

The existing session may last all day, so use a 32-port floor, `auto` and `observe`. Verify the device also used by the backup client. Enable selection only after checking samples. Observation can still affect source ports used by a gateway allowlist.

[Download example](../../examples/vpn.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'remote'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.32'
	option port '1194'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
```

## Verify without reconnecting the operator

Use an authorized second account or a test profile allowed to connect in parallel. Check a new handshake on the expected WAN, then separately confirm login and application access. A preferred port cannot validate authentication. Where concurrent login would evict the first session, wait for the next natural connection.

Disable the test target and restore its prior policy if authentication or connectivity changes. Keep the operator connected. See [address translation](../troubleshooting/nat.md).
