# Changelog

## [1.0.0](docs/releases/v1.0.0.md)

- Select source ports for new IPv4 TCP connections on one or more existing WANs. Track real handshakes separately from discovery, retests and random controls.
- Add latency-band detection, percentile selection, bounded inventory, cooldown, ordinary fallback and load protection.
- Provide a standalone UCI service, optional DNS monitoring, local history and a LuCI package with two switchable dashboards.
- Ship signed x86_64 kits for OpenWrt and ImmortalWrt 24.10 and 25.12. See [compatibility](docs/compatibility.md) and [field measurements](docs/results.md).

首版提供多出口 IPv4 TCP 源端口优选、独立核心、双版 LuCI、负载保护、域名检查、历史查询和 x86_64 安装套件。[中文发行说明](docs/releases/v1.0.0.md#中文说明)
