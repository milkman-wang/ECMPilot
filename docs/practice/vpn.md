# VPN and remote access over TCP

`Remote client → existing WAN → VPN gateway:1194/TCP → internal services`

## Check the transport

Check the client for TCP on the outer VPN connection and keep a separate management path. A port number alone cannot identify the protocol. ECMPilot cannot match TCP carried inside a UDP tunnel. For direct remote desktop access, use the public TCP gateway.

![Demonstration of endpoint, mode and WAN columns in target management](../assets/guide/en/manage.png)

## Protect the main session

For long sessions, start with a 32-port floor, `auto` and `observe`. Check that the backup client uses the same WAN. Review samples before switching to Live. Observe can still change source ports, which matters for gateway allowlists.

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

Use a test profile that permits concurrent logins or a second account. Verify the new handshake on the expected WAN, then check login and application access. If a second login would evict the first session, wait for the next natural connection.

Disable the test target and restore its prior policy if authentication or connectivity changes. Keep the operator connected. See [address translation](../troubleshooting/nat.md).
