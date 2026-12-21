# Pre-installation checklist

Check that the TCP connection passes through OpenWrt and that OpenWrt can assign its source port. A single WAN with a dynamic public IPv4 address works. PPPoE, multiple uplinks and administrative access to the server are all optional.

## Trace the connection

The diagrams run from the ISP to the client. Trace the connection in reverse from the client to find the device that opens or forwards the public TCP connection.

| Network layout | What to check |
| --- | --- |
| Bridged modem → OpenWrt with PPPoE → client | With a public IPv4 address on OpenWrt, proceed to the target checks. |
| ISP DHCP or static public IPv4 → OpenWrt → client | Both work. Check the gateway and the WAN carrying this service. |
| OpenWrt with a public WAN → iKuai policy routing → devices | Leave routing to iKuai. Select the WAN the traffic actually uses on OpenWrt. [Multi-WAN and iKuai](../practice/multi-wan.md) |
| Modem in router mode or ISP CGNAT → OpenWrt → client | Another NAT may rewrite the port. Verify the mapping and repeat the measurements. |
| Main router → client, with OpenWrt providing DNS only | Application traffic bypasses OpenWrt. It cannot assign a source port. |

An OpenWrt side router can run ECMPilot when it originates or forwards the actual TCP connection and controls the outgoing source port. DNS service or traffic visibility alone is insufficient.

## Compare WAN IPv4 addresses

1. In LuCI, open **Network → Interfaces** and note the IPv4 address on the WAN carrying the service. For PPPoE, inspect the dialed interface. Check each WAN separately.
2. Check the public IPv4 address from a client on **the same WAN** using a server connection log or a trusted IPv4 lookup service. Watch for a proxy, VPN or routing rule that sends the lookup elsewhere.
3. A mismatch often means upstream translation or a different route. **Matching addresses cannot prove that source ports are preserved.**

The RFC 1918 private ranges are `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. Providers often use `100.64.0.0/10` for shared space. An address outside these blocks may still belong to an [IANA special-purpose range](https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml) and lack public reachability.

The core uses the first IPv4 address on the outgoing device. Check the actual source when the device has several addresses. LuCI requires a public IPv4 address for the **remote target**. A private WAN address is allowed. When a dynamic WAN address changes, affected targets learn a new port pool.

## Check an upstream NAT

Use a service that can report incoming connections or ask its provider to compare the records.

1. Open several independent TCP connections over the same WAN to the same remote address and port. Match them by time and compare the WAN-side source addresses and ports on OpenWrt with those seen by the server.
2. Close the test connections. Once the port is reusable, reconnect from the same WAN-side source port after different intervals. Record whether the mapping is stable and whether the handshake RTT advantage persists.
3. Frequent remapping can make a port's previous performance hard to reproduce. When mapping records are unavailable, [observe and retest one target](first-target.md) before [comparing actual traffic](verify.md). A hit alone cannot establish port preservation.
4. Keep one connection from a WAN-side source port open to the intended anchor endpoint, then connect from the same source port to the target endpoint. When both servers report the same public address and port, the upstream NAT reuses the mapping between these two endpoints, and an [anchor](../reference/target.md#anchor) there can keep it for measured ports. A stable port toward a single remote address does not prove this: address-dependent mapping also reuses ports per remote address (RFC 5382, section 4.1).

## Pick a service

- Choose a service that allows repeated short connections over **IPv4 TCP**. Even connections closed immediately after the handshake can generate logs or trigger rate limits.
- Use a public remote IPv4 address and a stable TCP port, or a hostname whose resolved address you can verify. For several answers, select the one the client actually uses. For a proxy, use its remote listener. [Choose a service](prepare.md)
- Review existing source NAT rules and port reservations. Even Observe mode separates the ordinary range `1024–60999` from preferred ports `61000–65535`. [Check conflicts](../advanced/isolation.md)

## Check firmware and space

Run these read-only commands on the router. Replace `wan` in the last line with your logical interface name.

```sh
cat /etc/openwrt_release
uname -r
grep -E '^(MemTotal|MemAvailable):' /proc/meminfo
df -h / /tmp
ubus call network.interface.wan status
```

| Item | What to look for |
| --- | --- |
| Firmware and architecture | Match `DISTRIB_ARCH` to the kit. OpenWrt 25.12.7 and 24.10.8, ImmortalWrt 25.12.2 and 24.10.7. [x86_64 and experimental ARM64](../compatibility.md) |
| Network stack | Linux 6.6 or later, fw4, nftables NAT and Conntrack. Use kernel modules built for your firmware. The dashboard also needs LuCI. |
| Memory | 256 MiB for light use, 384 MiB for a few targets, 512 MiB recommended and 1 GiB for more headroom. Check `MemTotal` and `MemAvailable` against the [memory tiers](../compatibility.md#memory-tiers). |
| Installation | Both packages use about 10 MiB with dependencies in place. Allow extra space for dependencies, upgrades and unpacking in `/tmp`. |
| History | Service and traffic history and individual port records can each use up to 64 MiB. To keep both stores full, allow at least 144 MiB free after installation plus room for normal system activity. |
| WAN | Look for `up` set to true, an IPv4 address and the expected `l3_device`. |

Keep an independent management connection. Back up any existing settings, then [download the kit](../download.md) and [verify and install it](../install.md).
