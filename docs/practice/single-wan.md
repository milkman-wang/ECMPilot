# One service on a single WAN

A small office opens a new TLS connection to the same gateway many times a day. The gateway has one public IPv4 address, allows short TCP handshakes and reports the source port. Use this case to tell whether a port tested on the router remains useful to a client behind it.

## Match the exit

`Client → OpenWrt → wan (pppoe-wan) → gateway:443`

Check the actual device and IPv4 from the router. Keep a management session independent of this service.

```sh
ubus call network.interface.wan status
```

Use the logical interface name in `wan` and the reported `l3_device` in `device`. The server must see the expected egress address. When an upstream gateway translates source ports unpredictably, [check NAT first](../troubleshooting/nat.md).

![Example target editor with a WAN, an IPv4 address and a remote TCP port](../assets/guide/en/first-target.png)

## Start with observation

Use the [first target walkthrough](../start/first-target.md) or adapt the sections below. Set a floor of 32 because arrivals are sparse. Keep `auto` so that continuous results require a retest. Leave DNS fixed while testing one address. Replace the example values, preview the changes and enable the service and just this target in `observe`. Observation starts real probes and ordinary-port isolation.

[Download example](../../examples/single-wan.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

```uci
# Documentation address only. Replace address, wan and device before enabling.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option resolver '127.0.0.1:53'
	option dns_interval '30'

config target 'gateway'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.20'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
```

## Check an independent handshake

1. Check that valid exploration samples grow. Wait for the 125-second cooldown and any required retest. Observation can still show zero available slots.
2. Change only the target to `live` and apply. Wait for available ports. Record `issued`, `fallback_empty` and `fallback_inactive` with `ubus call ecmp-optimizer status`.
3. Keep the first session and start another physical TCP connection. Check the server for a new accept. With no competing arrivals, a rise of 1 in `issued` and unchanged fallbacks means a slot was consumed.
4. In a closed window, [compare matched business and control RTT](../start/verify.md). A single connection can demonstrate assignment. It cannot establish a persistent latency gain.

![Illustrative dashboard with preferred hits, ordinary fallback and available slots](../assets/guide/en/hits.png)

## Recover

Return this target to `observe` to suspend preferred assignment. To stop new probes, disable the target, apply and confirm the entry has left the active set. Restore any original configuration. For complete removal of this dedicated installation, [stop and withdraw the table](../start/uninstall.md). Leave established sessions running.
