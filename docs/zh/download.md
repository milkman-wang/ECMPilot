# 下载 ECMPilot

签名套件适用于 OpenWrt 和 ImmortalWrt 25.12、24.10 的 x86_64 设备。下载前核对[实测补丁版本](compatibility.md)和路由器上的 `DISTRIB_ARCH`。

<!-- interactive -->

## 核验发布者

从可信渠道确认 [v1.0.0 发布说明](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0)，核对 `ecmpilot.pub` 的 SHA-256 指纹。

```text
a3424eb46d8b6726abeee7c79cf1158807729b2d09e1dcab9bc6f26b0336700e
```

将 `SHA256SUMS`、`SHA256SUMS.sig`、`ecmpilot.pub` 和套件放在同一目录。按[安装教程](install.md)先验签、校验套件，再解压。保留旧包和对应公钥，便于[回退](start/upgrade.md)。

## 其他下载

- [双语离线手册](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip) · [SHA-256](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip.sha256)。在电脑解压后打开 `index.html`。手册不含可执行脚本，校验值只对应本次文档构建，与软件包签名分开。
- [默认停用的配置示例](configuration.md)及[数据结构](reference/versions.md)。
- [专题资料](development/ai.md)及[实测数据](results.md)。
- [源码包与更新记录](development/changes.md)。教程展示的双语界面和帮助入口属于独立的面板候选更新，原版 v1.0.0 套件未包含。
