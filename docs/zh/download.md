# 下载 ECMPilot

适用于 **OpenWrt 或 ImmortalWrt 24.10、25.12 系列的 x86_64 设备**。路由器需要控制目标业务新建 IPv4 TCP 连接的出口源端口。远端需有可核实的公网 IPv4 和稳定的 TCP 端口，并允许定期短连接。

推荐 WAN 直接持有公网 IPv4。使用 CGNAT、光猫路由或多层 NAT 时，先验证上游端口映射是否稳定。延迟差异无法复现时，优选可能没有收益。

[适用自检](guide/fit.md) · [安装前检查](start/preflight.md) · [已测版本](compatibility.md)

## 全新安装

**v1.0.0** 包含核心和两版 LuCI，包版本均为 `1.0.0-r1`。仅安装核心也使用此套件。[安装步骤](install.md)

<!-- interactive -->

<a id="panel-update"></a>

## 单独更新 LuCI

**1.0.0-r2** 为新版与经典版面板加入中英文帮助。更新前，核心与面板都须为 `1.0.0-r1`。安装器只更新面板，重载 rpcd 时可能需要重新登录。先保存草稿并保留独立管理连接。[更新与回退](start/upgrade.md)

<!-- panel -->

## 核验发布者

每套文件单独存放。下载对应压缩包、`SHA256SUMS`、`SHA256SUMS.sig` 和 `ecmpilot.pub`。通过可信渠道确认发布来源，运行 `sha256sum ecmpilot.pub`，对照所选版本的公钥指纹。

| 发布与校验 | 公钥 SHA-256 |
| --- | --- |
| [完整套件 v1.0.0](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) | `a3424eb46d8b6726abeee7c79cf1158807729b2d09e1dcab9bc6f26b0336700e` |
| [面板更新 1.0.0-r2](https://github.com/nxtrace/ECMPilot/releases/tag/luci-v1.0.0-r2) | `cb749f79d16a702925dc2a7f47d1ea576309d4c8c80638bf44d3b386bb873937` |

两套公钥不同。按对应教程验签并校验压缩包后再解压。任一步不通过都应停止安装。

## 其他下载

- [双语离线手册](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip) · [SHA-256](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip.sha256)。解压后打开 `index.html`。
- [默认停用的配置示例](configuration.md) · [数据结构](reference/versions.md)
- [AI 专题资料](development/ai.md) · [实测数据](results.md) · [源码与更新记录](development/changes.md)
