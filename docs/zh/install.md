# 安装 ECMPilot

[English](../install.md) · [兼容范围](compatibility.md) · [配置](configuration.md)

先检查系统、空间和出口。使用独立于测试目标的管理连接。已有配置先备份 `/etc/config/ecmp_optimizer`。

```sh
cat /etc/openwrt_release
uname -r
df -h / /tmp
grep MemAvailable /proc/meminfo
ubus call network.interface.wan status
```

[首版](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0)面向 `x86_64`。以系统的 `DISTRIB_ARCH` 为准。已验证的原版镜像需要从各自官方签名源补齐以下依赖。

| 系统 | 依赖安装 |
| --- | --- |
| 25.12 | `apk update && apk add conntrack` |
| 24.10 | `opkg update && opkg install conntrack ucode-mod-uloop` |

面板另需 LuCI。内核模块必须与固件匹配。依赖或签名验证失败时停止安装，先核对固件和软件源。

## 校验和安装套件

从同一发行页下载 `ECMPilot-v1.0.0-x86_64.tar.gz`、`ecmpilot.pub`、`SHA256SUMS`、`SHA256SUMS.sig`，传到路由器 `/tmp` 下的空目录。先核对发行页身份，将公钥的 SHA-256 与发行说明对照。同一目录下载的公钥本身不能独立证明发布者身份。

```sh
sha256sum ecmpilot.pub
```

指纹一致后在该目录执行以下命令。

```sh
(
  set -e
  kit=ECMPilot-v1.0.0-x86_64.tar.gz
  usign -V -p ecmpilot.pub -m SHA256SUMS -x SHA256SUMS.sig
  awk -v name="$kit" '$2 == name { print }' SHA256SUMS > kit.sha256
  test "$(wc -l < kit.sha256)" -eq 1
  sha256sum -c kit.sha256
  tar xzf "$kit"
  cd ECMPilot-1.0.0-x86_64
  sh install.sh verify
  sh install.sh install
)
```

只装核心时，最后一条改为 `sh install.sh core`。安装器校验套件内签名、架构和包格式。APK 公钥仅供本次命令使用，系统信任库保持原样。安装面板会重载 rpcd，登录过期时重新进入 LuCI。新装默认停用，目标数为零。

## 图形安装

**24.10** 在可信电脑上完成套件校验、解压。进入「系统 → 软件包 → 上传软件包」，先安装 `ecmp-optimizer_1.0.0-r1_x86_64.ipk`，再安装 `luci-app-ecmp-optimizer_1.0.0-r1_x86_64.ipk`，逐次核对依赖。重新登录后进入「服务 → ECMPilot」。

**25.12** 原版 LuCI 可以上传 APK，默认信任库会拒绝项目签名。请用上面的签名套件安装，再进入 LuCI 配置。保留签名验证。

## 首次优选

1. 选择有权探测的服务。查询实际选路出口的 `l3_device`，优先选择地址稳定的目标。
2. 在「服务 → ECMPilot → 目标管理」新增目标，填写 IPv4、TCP 端口和出口，选择「观察」。在「全局设置」启用服务，预览并确认变更。
3. 等待探索和 125 秒冷却。连续分布还需要一次独立复测。多目标共用探测预算，完成时间随目标数增加。
4. 在「收益分析」比较复测和随机对照。改为「优选」后建立新连接，检查发放、回退、真实握手 RTT 和 P95。图表使用已结算区间，可能比实时库存晚一个统计周期。

点「经典版」切换界面。新版资源加载失败可直接访问 `/cgi-bin/luci/admin/services/ecmp_optimizer?ecmp_ui=classic`。点「新版」返回。两版共用服务和配置。

## 命令行配置

以下命令适用于全新安装。按需修改逻辑接口名，将 `192.0.2.10` 替换为获准探测的自有服务 IPv4。示例使用 TCP 443 和观察模式，保留原有选路。提交前核对变更。

```sh
wan=wan
dev=$(ubus call "network.interface.$wan" status | jsonfilter -e '@.l3_device')
address=192.0.2.10
test -n "$dev" && test -n "$address" && test "$address" != 192.0.2.10 && (
  set -e
  uci set ecmp_optimizer.gateway=target
  uci set ecmp_optimizer.gateway.enabled=1
  uci set ecmp_optimizer.gateway.wan="$wan"
  uci set ecmp_optimizer.gateway.device="$dev"
  uci set ecmp_optimizer.gateway.address="$address"
  uci set ecmp_optimizer.gateway.port=443
  uci set ecmp_optimizer.gateway.mode=observe
  uci set ecmp_optimizer.gateway.dns=fixed
  uci set ecmp_optimizer.main.enabled=1
  uci changes ecmp_optimizer
)
```

确认仅包含预期变更后，再执行下段。没有列出变更时先检查地址和接口。

```sh
uci commit ecmp_optimizer &&
/etc/init.d/ecmp-optimizer enable &&
/etc/init.d/ecmp-optimizer reload && (
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    state=$(ubus -S call ecmp-optimizer status 2>/dev/null | jsonfilter -e '@.state' 2>/dev/null)
    [ "$state" = running ] && break
    sleep 1
  done
  ubus call ecmp-optimizer status
)
```

重载后，接口可能暂时不可用或显示 `offline`。轮询结束后若仍未显示 `running`，先用 `logread -e ecmp-optimizer` 查看日志，保留观察模式。

核对测量后，用 `uci set ecmp_optimizer.gateway.mode=live` 切换为优选，再提交并重载。未提交的 UCI 编辑会阻止面板写入，切换管理方式前先处理草稿。

## 故障排查

| 现象 | 检查 |
| --- | --- |
| 找不到服务对象 | 检查 `uci get ecmp_optimizer.main.enabled`、`/etc/init.d/ecmp-optimizer status` 和 `logread -e ecmp-optimizer`。核心运行时才注册 ubus 对象。 |
| 出口未显示 | 检查逻辑接口、三层设备和 IPv4。仅策略路由且没有默认路由的出口可先用 [UCI](configuration.md) 明确配置。 |
| 没有优选端口 | 检查 `state`、`guard`、`pause`、`cooling`、`candidates`、`pending`、`retry_after`，核对连通性、可用内存和排除端口。 |
| 收益不明显 | 在可控服务端核对源地址和端口，排查上游 NAT、动态负载均衡或目的地址变化，按同一时段比较。 |
| 控件只读 | 检查 `ubus call luci.ecmp_optimizer snapshot`、两包版本、登录权限、UCI 草稿和服务配置版本。 |
| 历史缺失 | 核对 `history_error`、空间和系统时间。当前小时暂存在内存。 |
| NAT 可能冲突 | 用 `nft list table ip ecmp_optimizer` 查看专表，核对其他源 NAT 及使用 `0x45434d50` 标记的规则。 |

## 升级、回退与卸载

### 原位升级

ECMPilot 使用 `ecmp-optimizer` 和 `luci-app-ecmp-optimizer`。安装核心和面板的配套版本。已使用这些包名的路由器继续沿用原服务、UCI、历史、站点文件和菜单地址。不要重复添加目标。

1. 在可信设备保存原安装包、校验值、可信公钥和 `/etc/config/ecmp_optimizer`。按需保存 `/etc/ecmp-optimizer` 及已有的 `/etc/luci-ecmp-optimizer/sites.json`。记录当前启动状态。备份仅限自己保管。
2. 处理未提交的 UCI 变更。按前文核验套件，用 `sh install.sh install` 同时升级两包。核对 `-opkg` 或 `.apk-new` 模板，保留当前配置。仅使用核心的设备执行 `sh install.sh core`。
3. 对照备份核查端口、出口、排除项和 DNS 策略。检查 `/etc/init.d/ecmp-optimizer status`。已启用时，用 `ubus call ecmp-optimizer status` 核对目标和运行状态。面板使用 `ubus call luci.ecmp_optimizer snapshot`，检查 `compatible` 与历史。

既有连接保留原 NAT 映射。核心重启后按冷却规则重新建立库存，预热期间新连接使用普通端口。建议在业务低峰升级。配置版本位于 `/etc/ecmp-optimizer/versions`，历史位于 `/etc/ecmp-optimizer/history`。保留浏览器中原站点数据即可继续使用已有偏好。同一标签页的草稿需核对配置版本。

### 退回旧包

先验证旧包、公钥和配套版本。执行 `/etc/init.d/ecmp-optimizer stop` 并等待 `pidof ecmp-optimizer` 无输出，避免与旧进程同时运行。保留专表，勿执行 `withdraw`。替换下方文件名为真实文件名。

- 24.10 使用 `opkg --force-downgrade install ./<旧核心>.ipk ./<旧面板>.ipk`。
- 25.12 在空临时目录只放入已验证的旧版 APK 公钥，保持原公钥文件名，将目录路径赋给 `keys`。使用 `apk --no-network --repositories-file /dev/null --keys-dir "$keys" verify ./<旧核心>.apk ./<旧面板>.apk` 验签。将 `verify` 换成 `add --simulate` 核对仅涉及预期包，再换成 `add` 执行回退。

较早的包可能没有安装脚本。核对并按需恢复原配置。原来开机启用时执行 `/etc/init.d/ecmp-optimizer enable`，原来运行时执行 `/etc/init.d/ecmp-optimizer start`。重新检查版本、进程、菜单和接口。旧面板未注册且需要重载共享 rpcd 时，先安排管理维护窗口并保留独立的管理连接。

### 恢复原 NAT 并卸载

确认核心已停止，再撤销专表。

```sh
(
  set -e
  /etc/init.d/ecmp-optimizer stop
  /etc/init.d/ecmp-optimizer disable
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    pidof ecmp-optimizer >/dev/null || break
    sleep 1
  done
  if pidof ecmp-optimizer >/dev/null; then exit 1; fi
  if nft list table ip ecmp_optimizer >/dev/null 2>&1; then
    /etc/init.d/ecmp-optimizer withdraw
  fi
)
```

等待最多约 15 秒。命令失败或进程仍在时，暂停卸载并查日志。

单独停止服务时，匹配目标仍保留普通端口隔离。核心停止后执行 `withdraw` 才撤销专表。卸载时先删面板，再删核心。仅安装核心时跳过面板命令。

| 系统 | 面板 | 核心 |
| --- | --- | --- |
| 25.12 | `apk del luci-app-ecmp-optimizer` | `apk del ecmp-optimizer` |
| 24.10 | `opkg remove luci-app-ecmp-optimizer` | `opkg remove ecmp-optimizer` |

完成后确认插件专表消失、普通连接可用。修改过的配置和历史可能保留。无需清空 Conntrack、重拨或重启路由器。
