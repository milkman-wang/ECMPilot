# TCP proxy tunnel

`Applications → local proxy:1080 → OpenWrt → remote gateway:8443`

## Identify the outer socket

Check the proxy's remote peer while a tunnel is active. The local listener accepts application connections. ECMPilot needs the remote IPv4 and TCP port visible to OpenWrt. A CDN, a second proxy or a load-balanced endpoint can change that peer. Require permission for short unauthenticated TCP handshakes. Check connection limits and service-side alarms first.

![Example details showing one remote endpoint and the selected WAN](../assets/guide/en/details.png)

## Start with a small pool

Use 32 because many inner requests can share one outer connection. Use `fixed` for one IPv4 and `auto` to handle continuous RTT distributions. Enable observation only for the actual peer, then review the probes and [switch to live](../start/first-target.md).

[Download example](../../examples/proxy.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'tunnel'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.31'
	option port '8443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
```

## Test and recover

Open another authorized client session using a separate tunnel process. Keep the original tunnel active. Opening another tab or sending WebSocket Ping can reuse the same socket. Verify a new server-side accept and [one assignment](../start/verify.md). Compare matched handshake samples separately from application round trips.

When source ports are rewritten or connection limits are tight, disable this target and apply. Close only your temporary client. Keep the existing proxy, routes and sessions.
