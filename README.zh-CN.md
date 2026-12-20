<p align="center"><img src="docs/assets/logo.png" width="116" height="116" alt=""></p>

<h1 align="center">ECMPilot</h1>
<p align="center">在既定出口上，为新建 TCP 连接选择实测延迟更低的源端口。</p>
<p align="center">
  <a href="https://github.com/nxtrace/ECMPilot/actions/workflows/ci.yml"><img src="https://github.com/nxtrace/ECMPilot/actions/workflows/ci.yml/badge.svg" alt="构建检查"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0--only-2160cd" alt="GPL-3.0-only"></a>
  <a href="docs/zh/compatibility.md"><img src="https://img.shields.io/badge/OpenWrt%20%2B%20ImmortalWrt-24.10%20%7C%2025.12-008674" alt="OpenWrt 与 ImmortalWrt 24.10 和 25.12"></a>
</p>

[English](README.md) · [官网与手册](https://ecmpilot.nxtrace.org/zh/) · [安装](docs/zh/install.md) · [配置](docs/zh/configuration.md) · [实测结果](docs/zh/results.md) · [下载](https://github.com/nxtrace/ECMPilot/releases/latest)

同一个服务，换个 TCP 源端口，握手延迟可能相差数毫秒。一条长连接可能把这个差异延续几个小时。在使用五元组进行等价多路径分配（ECMP）的网络上，ECMPilot 通过真实 TCP 握手发现并复测较快的源端口，留给后续新连接使用。

每个目标指定 IPv4、TCP 目的端口和出口设备。路由器完成选路后，ECMPilot 再匹配本机及下游转发的新连接。原有连接沿用既有 NAT 映射。

**[下载 x86_64 套件](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0)** · [核对设备](docs/zh/compatibility.md) · [首次优选](docs/zh/install.md#首次优选)

## 适用场景

一条北京至法兰克福的隧道曾在 129 与 140 毫秒附近出现两档 RTT。最初的实验直接复用获胜的连接。路由器插件复用经过筛选的源端口，作用于下一次新建。两类结果见[研究起点](docs/zh/guide/origin.md)。

适合有权定期探测的固定 TCP 服务，例如跨地域 RPC、远程接入网关和长连接隧道。服务端需要允许周期性建立 TCP 连接并在不发送应用数据的情况下关闭。

- **先观察**。比较随机对照与同端口复测的延迟。观察模式下，匹配的新连接仍使用普通区间的 NAT。
- **逐个启用**。优选模式发放近期验证的端口。库存不足时立即回退普通端口，业务无需等待补货。
- **核对收益**。对比真实握手、同期对照、重传和 P95。上游 NAT 改写端口、回程变化或 ECMP 重新分配都可能使收益消失。

## 实测结果

这套算法的早期部署覆盖 3 条线路、24 个目标。3,636 条新连接中，3,626 条获得优选端口，10 条普通回退，全部收到握手响应。在可比较的采样时段内，按有效优选连接数加权的平均握手 RTT 改善 **4.15%**，其中一个目标的 P95 升高。

观察时段较短，对照来自随机 TCP 探测。不同网络上的结果会有差异。[样本量、计算方法与局限](docs/zh/results.md)

[![运行概览、收益趋势和连接趋势](docs/assets/guide/zh/overview.png)](docs/assets/guide/zh/overview.png)

*双语帮助更新版使用演示数据。* [手机](docs/assets/screen/next-phone.png) · [深色](docs/assets/guide/zh/overview-dark.png) · [端口明细](docs/assets/guide/zh/ports.png) · [经典版](docs/assets/guide/zh/classic.png)

## 安装

[选定业务](docs/zh/start/prepare.md) → [验签安装](docs/zh/install.md) → [添加目标](docs/zh/start/first-target.md) → [新建连接并验证](docs/zh/start/verify.md) → [排查未命中](docs/zh/troubleshooting/hits.md)

| 组件 | 内容 |
| --- | --- |
| `ecmp-optimizer` | 独立 Go 服务、UCI、procd 和 ubus |
| `luci-app-ecmp-optimizer` | 可选 LuCI 包，含 Vue / Naive UI 新版与经典版 |
| `ECMPilot-v1.0.0-x86_64.tar.gz` | APK、IPK、签名校验文件和安装脚本 |

新装默认关闭。按[安装指南](docs/zh/install.md)完成校验后，在「服务 → ECMPilot」添加目标。首版覆盖已验证的 Linux 6.6+、fw4、nftables 和 Conntrack NAT 环境，范围为 IPv4 TCP。相近配置建议从 512 MiB 内存起步，并预留历史存储空间。[已验证版本和限制](docs/zh/compatibility.md)

## 参考

- [优选原理、NAT 边界和保护](docs/zh/design.md)
- [全部 UCI 参数](docs/zh/configuration.md) · [单 WAN](examples/single-wan.uci) · [多 WAN](examples/multi-wan.uci)
- [排障、回退与卸载](docs/zh/install.md#故障排查)
- [从源码构建](docs/zh/build.md) · [更新日志](CHANGELOG.md) · [参与贡献](CONTRIBUTING.md) · [安全报告](SECURITY.md)

版权所有 © 2026 ECMPilot 贡献者。项目代码按 [GPL-3.0-only](LICENSE) 发布，不提供担保。[第三方许可和对应源码](NOTICE.md)。
