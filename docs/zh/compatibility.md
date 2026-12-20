# 系统要求与支持范围

[English](../compatibility.md) · [安装](install.md) · [负载保护](design.md#负载保护)

已发布的套件适用于 **x86_64** 的 OpenWrt 和 ImmortalWrt。查看 `/etc/openwrt_release` 中的 `DISTRIB_RELEASE` 与 `DISTRIB_ARCH`，再选择对应版本。

<!-- interactive -->

## 正式支持的 x86_64 系列

| 系统 | 已验证版本 | 内核 | 软件包 |
| --- | --- | --- | --- |
| OpenWrt 25.12 | 25.12.7 | 6.12.122 | APK |
| ImmortalWrt 25.12 | 25.12.2 | 6.12.103 | APK |
| OpenWrt 24.10 | 24.10.8 | 6.6.144 | IPK |
| ImmortalWrt 24.10 | 24.10.7 | 6.6.159 | IPK |

需要 Linux 6.6 及以上、fw4、nftables NAT 和 Conntrack。其他补丁版本请核对内核模块和软件源。安装器会检查架构和版本系列，仍需自行核对固件和网络组件。

全新安装使用 [v1.0.0 双包](download.md)，核心与面板均为 `1.0.0-r1`。已有这两个版本时可单独[更新 LuCI 至 1.0.0-r2](download.md#panel-update)。

## 内存和存储

- 建议至少 **512 MiB** 内存。安装器不限制内存容量。日常可用内存低于 256 MiB 时可能触发降速。
- 依赖就绪后两包约占 10 MiB。另留依赖、升级和 `/tmp` 解压空间。
- 系统及业务、端口历史各最多 64 MiB。写入后需保留 16 MiB 可用空间。要保留完整容量，安装后至少留出 144 MiB，再给系统和升级留余量。小容量闪存需考虑写入寿命。

[查看内存、空间和实际出口](start/preflight.md) · [兼容性技术报告](development/compatibility-report.md)

## 其他平台

ARM64 暂无正式套件。SNAPSHOT、预发布版及其他架构或版本系列不在支持范围内。请勿跨架构安装。当前仅处理 IPv4 TCP，IPv6 和 UDP 不参与优选。

## 常见问题

**单 WAN 或动态公网可以用吗？** 可以。换址后重新建立库存，无需更改当前出口线路。

**上游还有 NAT 或使用旁路设备呢？** 关键是业务是否经过 OpenWrt，以及源端口能否稳定保留。[核对网络结构和映射](start/preflight.md)

**现有防火墙还生效吗？** 转发策略保持不变。匹配连接的源 NAT 早于常规 fw4 地址伪装。观察模式也会隔离端口，启用前先[核对冲突](advanced/isolation.md)。完整恢复原 NAT 请看[撤销步骤](start/uninstall.md)。

**图表为空怎么办？** 检查是否有匹配的新连接、完整统计周期和可用空间。[排查命中](troubleshooting/hits.md) · [核对历史](luci/history.md)
