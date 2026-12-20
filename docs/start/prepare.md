# Choose the first service

Choose a service that allows short connection probes. Note the **remote public IPv4 address, remote TCP port and current WAN**. For a hostname, check which IPv4 address the client actually uses.

## Follow the outer connection

Consider an application using a local proxy on `127.0.0.1:1080`. Its proxy client opens an encrypted TCP connection to a gateway listening on port `443`. Only the connection between the client and gateway leaves the router.

```text
Application → 127.0.0.1:1080 → proxy client
                                  ↓ new TCP connection
                           OpenWrt → current WAN → gateway:443
```

Use the gateway's real public IPv4 and `443`. The local listener, the website opened through the tunnel and the client's ephemeral port each identify a different part of the exchange. Confirm the outer transport in the client profile or server logs. The same configuration does not cover a QUIC or UDP tunnel.

![Remote IPv4, destination port and outgoing interface in the target editor](../assets/guide/en/first-target.png)

The guide uses **WAN A**, logical interface `demo_a`, device `example-a` and `198.51.100.11:443`. Use your own WAN and remote address. LuCI rejects documentation addresses.

Screenshot from [LuCI 1.0.0-r2](../download.md#panel-update).

## Check which WAN carries the traffic

Look up the current logical interface under **Network → Interfaces**. For an interface named `wan`, run this read-only command on OpenWrt.

```sh
ubus call network.interface.wan status
```

Look for `up`, a usable IPv4 address and `l3_device`. On PPPoE, the L3 device can differ from the Ethernet device below it. Confirm the existing policy with an independent new connection from the actual client. A lookup from the router can use different policy rules than forwarded traffic. On multi-WAN setups, check the upstream policy first. [Multi-WAN and iKuai](../practice/multi-wan.md).

**Expected:** the intended remote socket consistently leaves through the selected device. If the WAN changes, fix the existing policy before enabling selection. If the public port may be rewritten again, [check upstream NAT](../troubleshooting/nat.md).

## Check operational limits

- A server may log short connections even when they close right after the handshake. Check rate limits and alert thresholds.
- Identify any matching source NAT rules or reserved port ranges. The plugin separates ports 61000–65535 from ordinary traffic on 1024–60999 for matching connections. [Check conflicts](../advanced/isolation.md).
- Keep a backup of existing settings, the installed packages and trusted public keys. Keep an independent management connection.

Complete the [pre-installation checklist](preflight.md), then [install the signed kit](../install.md).
