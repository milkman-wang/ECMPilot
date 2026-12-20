<p align="center"><img src="docs/assets/logo.png" width="116" height="116" alt=""></p>

<h1 align="center">ECMPilot</h1>
<p align="center">Select TCP source ports with lower measured latency on the WAN you already use.</p>
<p align="center">
  <a href="https://github.com/nxtrace/ECMPilot/actions/workflows/ci.yml"><img src="https://github.com/nxtrace/ECMPilot/actions/workflows/ci.yml/badge.svg" alt="Build and verify"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--only-2160cd" alt="GPL-3.0-only"></a>
  <a href="docs/compatibility.md"><img src="https://img.shields.io/badge/OpenWrt%20%2B%20ImmortalWrt-24.10%20%7C%2025.12-008674" alt="OpenWrt and ImmortalWrt 24.10 and 25.12"></a>
</p>

[简体中文](README.zh-CN.md) · [Website and handbook](https://ecmpilot.nxtrace.org/en/) · [Install](docs/install.md) · [Configure](docs/configuration.md) · [Field results](docs/results.md) · [Download](https://github.com/nxtrace/ECMPilot/releases/latest)

A long-lived TCP connection can spend hours on a slower route. Where a network hashes the five-tuple for equal-cost multipath (ECMP), another source port may reach the same service faster. ECMPilot measures that difference with TCP handshakes and keeps a pool of recently verified ports for new connections.

Choose an IPv4 address, TCP destination port and outbound device. Your router still chooses the WAN. ECMPilot matches after routing and works for both forwarded traffic and connections from the router. Existing flows keep their NAT bindings.

**[Download the x86_64 kit](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0)** · [Check your router](docs/compatibility.md) · [First target](docs/install.md#first-target)

## When it helps

A Beijing–Frankfurt tunnel showed RTT bands near 129 and 140 ms. The [original experiment](docs/guide/origin.md) kept the fastest open socket. ECMPilot selects source ports for future connections.

Use it for a fixed TCP service that you operate or have permission to probe. Good candidates include regional RPC endpoints, remote-access gateways and tunnel servers. A service must tolerate periodic TCP connects that close without application data.

- **Test first.** Start in observation mode and compare random controls with port retests. In this mode matched new flows use ordinary-range NAT.
- **Enable per target.** Live mode assigns recently verified ports. No available port means immediate ordinary-range fallback. A shortage never queues an application connection.
- **Check the result.** Compare real handshake RTT, retransmissions and P95 against contemporaneous controls. A NAT farther upstream can rewrite the port. A different return path or a change in the ECMP hash can erase the benefit.

## What we measured

An earlier deployment of this selection algorithm covered 24 targets on three uplinks. Of 3,636 new connections, 3,626 received a preferred port and ten used ordinary fallback. All received a handshake response. The connection-weighted improvement in mean handshake RTT was **4.15%** in the matched capture windows. One target had a worse P95.

The field observation was short and used random TCP probes as a reference. Results depend on the network. [Read the sample counts and limitations](docs/results.md).

[![Dashboard with two latency and connection charts](docs/assets/guide/en/overview.png)](docs/assets/guide/en/overview.png)

*Sample data from the bilingual help update. The original v1.0.0 dashboards use Simplified Chinese.* [Mobile](docs/assets/screen/next-phone.png) · [Dark](docs/assets/guide/en/overview-dark.png) · [Port details](docs/assets/guide/en/ports.png) · [Classic](docs/assets/guide/en/classic.png)

## Deploy

[Choose a service](docs/start/prepare.md) → [Install](docs/install.md) → [Add one target](docs/start/first-target.md) → [Verify a new connection](docs/start/verify.md) → [Diagnose a miss](docs/troubleshooting/hits.md)

| Component | Purpose |
| --- | --- |
| `ecmp-optimizer` | Standalone Go service, UCI, procd and ubus |
| `luci-app-ecmp-optimizer` | Optional LuCI package with the Vue / Naive UI dashboard and classic fallback |
| `ECMPilot-v1.0.0-x86_64.tar.gz` | Both APK and IPK packages, signed checksums and an installer |

A fresh install is disabled. Use the [signed installer or LuCI](docs/install.md), then add a target in **Services → ECMPilot**. The initial release covers IPv4 TCP on tested Linux 6.6+ systems with fw4, nftables and Conntrack NAT. Plan for at least 512 MiB RAM on a comparable system and check available storage before enabling history. [Tested versions and limits](docs/compatibility.md).

## Reference

- [Algorithm, NAT boundaries and safety](docs/design.md)
- [All UCI options](docs/configuration.md) · [Single WAN](examples/single-wan.uci) · [Multiple WANs](examples/multi-wan.uci)
- [Verify, troubleshoot, roll back or uninstall](docs/install.md#troubleshooting)
- [Build from source](docs/build.md) · [Changes](CHANGELOG.md) · [Contribute](CONTRIBUTING.md) · [Report a vulnerability](SECURITY.md)

Copyright © 2026 ECMPilot contributors. Project code is licensed under [GPL-3.0-only](LICENSE), without warranty. [Third-party licenses and corresponding source](NOTICE.md).
