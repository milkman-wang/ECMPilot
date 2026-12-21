# 下载 ECMPilot

适用于 OpenWrt 和 ImmortalWrt 24.10、25.12。**x86_64** 正式支持，**ARM64** 实验性支持，仅经 QEMU 验证。按 `/etc/openwrt_release` 中的 `DISTRIB_ARCH` 选择套件。

路由器需能控制新建 IPv4 TCP 连接的源端口。多层 NAT 下先核对映射，选择允许探测的固定 TCP 服务。[内存建议](compatibility.md#memory-tiers) · 256 MiB 轻量使用，384 MiB 少量目标，推荐 512 MiB，1 GiB 余量更充足。

[适用自检](guide/fit.md) · [安装前检查](start/preflight.md) · [已测版本](compatibility.md)

## 全新安装

**v1.0.1** 包含核心和两版 LuCI，包版本均为 `1.0.1-r1`。仅安装核心也使用此套件。[安装步骤](install.md)

<!-- interactive -->

<a id="panel-update"></a>

## 仅更新 v1.0.0 面板 · x86_64

**1.0.0-r2** 为新版与经典版面板加入中英文帮助。更新前，核心与面板都须为 `1.0.0-r1`。安装器只更新面板，重载 rpcd 时可能需要重新登录。先保存草稿并保留独立管理连接。[更新与回退](start/upgrade.md)

<!-- panel -->

## 核验发布者

每套文件单独存放。下载对应压缩包、`SHA256SUMS`、`SHA256SUMS.sig` 和 `ecmpilot.pub`。通过可信渠道核实发布来源，运行 `sha256sum ecmpilot.pub`，对照 [v1.0.1 发行说明](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.1)或下表对应版本的公钥指纹。

| 发布与校验 | 公钥 SHA-256 |
| --- | --- |
| [完整套件 v1.0.1](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.1) | `23294e9c4ce68b58e33b48c12fed829006b361454f952a358b3da7f253ec9570` |
| [完整套件 v1.0.0](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) | `a3424eb46d8b6726abeee7c79cf1158807729b2d09e1dcab9bc6f26b0336700e` |
| [面板更新 1.0.0-r2](https://github.com/nxtrace/ECMPilot/releases/tag/luci-v1.0.0-r2) | `cb749f79d16a702925dc2a7f47d1ea576309d4c8c80638bf44d3b386bb873937` |

两套公钥不同。按对应教程验签并校验压缩包后再解压。任一步不通过都应停止安装。

## 其他下载

- [双语离线手册](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip) · [SHA-256](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip.sha256)。解压后打开 `index.html`。
- [默认停用的配置示例](configuration.md) · [数据结构](reference/versions.md)
- [AI 专题资料](development/ai.md) · [实测数据](results.md) · [源码与更新记录](development/changes.md)
