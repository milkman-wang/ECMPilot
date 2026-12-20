# ECMPilot

Verify the key fingerprint against the release page before trusting this kit.
Use the official system feeds to install missing dependencies first.
For 25.12 use `apk update && apk add conntrack`.
For 24.10 use `opkg update && opkg install conntrack ucode-mod-uloop`.
A full dashboard install also requires LuCI.

```sh
sha256sum ecmpilot.pub
usign -V -p ecmpilot.pub -m SHA256SUMS -x SHA256SUMS.sig
sha256sum -c SHA256SUMS
sh install.sh verify
sh install.sh install
```

Use `sh install.sh core` for a standalone install. New installations have probing disabled.
Go to **Services → ECMPilot** to add a TCP target you operate and select its existing WAN.
Keep a backup of `/etc/config/ecmp_optimizer` before upgrades. Read the [manual](https://github.com/nxtrace/ECMPilot/blob/v@SEMVER@/docs/install.md) for rollback and the [source](https://github.com/nxtrace/ECMPilot/releases/tag/v@SEMVER@) for this release.

## 中文

先从发行页核对公钥的 SHA-256，再验签并检查文件。用系统官方软件源补齐依赖后运行上方命令。仅安装核心可执行 `sh install.sh core`。新装默认关闭探测。在「服务 → ECMPilot」添加有权测试的目标，选择原出口。升级前备份 `/etc/config/ecmp_optimizer`。详见[安装和回退](https://github.com/nxtrace/ECMPilot/blob/v@SEMVER@/docs/zh/install.md)。
