# Changelog

## [1.0.1](docs/releases/v1.0.1.md)

- Reserve qualified ports for gaps near the front of the queue and bring a scheduled retest forward when several entries are about to expire.
- Start frequently used targets first. Allow up to 8 probes per second during warm-up, then 4 during maintenance. Display both limits in LuCI. [Algorithm](docs/development/algorithm.md)
- Select memory thresholds by visible RAM. Package four experimental ARM64 variants alongside x86_64. [Test coverage](docs/compatibility.md)

合格替补优先补齐队首空位，端口集中到期时可提前复测。常用目标先启动。预热每秒最多 8 次，常规维护 4 次，面板分开展示。按可见总内存调整保护阈值。在 x86_64 之外新增四种实验性 ARM64 套件。[算法](docs/zh/development/algorithm.md) · [验证范围](docs/zh/compatibility.md)

## [LuCI 1.0.0-r2](https://github.com/nxtrace/ECMPilot/releases/tag/luci-v1.0.0-r2) and handbook

- Add a [bilingual handbook](https://ecmpilot.nxtrace.org/en/), local planning tools, data downloads, an offline edition and independent documentation builds.
- Add English and Chinese guidance to both dashboards. The standalone x86_64 update requires both original packages at 1.0.0-r1. [Check your router](docs/start/preflight.md) and [verify the update](docs/download.md#panel-update). The original kit and its signatures are unchanged.

新增[双语手册](https://ecmpilot.nxtrace.org/zh/)、本地计算器、数据及离线下载。两版面板提供双语帮助，独立更新要求核心和面板均已安装 1.0.0-r1。原套件与签名保留。[安装前检查](docs/zh/start/preflight.md) · [校验面板更新](docs/zh/download.md#panel-update)

## [1.0.0](docs/releases/v1.0.0.md)

- Select source ports for new IPv4 TCP connections on one or more existing WANs. Track real handshakes separately from discovery, retests and random controls.
- Add latency-band detection, percentile selection, bounded inventory, cooldown, ordinary fallback and load protection.
- Provide a standalone UCI service, optional DNS monitoring, local history and a LuCI package with two switchable dashboards.
- Ship signed x86_64 kits for OpenWrt and ImmortalWrt 24.10 and 25.12. See [compatibility](docs/compatibility.md) and [field measurements](docs/results.md).

首版提供多出口 IPv4 TCP 源端口优选、独立核心、双版 LuCI、负载保护、域名检查、历史查询和 x86_64 安装套件。[中文发行说明](docs/releases/v1.0.0.md#中文说明)
