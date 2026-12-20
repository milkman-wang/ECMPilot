# 三条出口，两种不同的告警信号

[English](../../practice/production.md) · [完整实测](../results.md) · [多 WAN 选线](multi-wan.md)

早期部署中，**T19 有 7 条新连接未命中优选，T02 全部命中，握手 P95 却升高了。** 两个目标需要分别排查。只有确认缺货由供给不足引起，增加库存才有针对性。

## 部署边界

原有分流规则决定使用哪条线路。ECMPilot 在选路后为新连接分配端口。已有连接沿用原来的 Conntrack 映射。

```text
客户端 → 选线策略 → OpenWrt 出口 NAT → A → 15 个目标
                                  → B →  7 个目标
                                  → C →  2 个目标
```

实测核心版本为 0.2.0-r1，计数时长为 2 小时 41 分 03 秒。

| 指标 | T19 · A | T03 · A | T02 · B |
| --- | ---: | ---: | ---: |
| 优选数 / 新建连接数 | 223 / 230 | 46 / 49 | 191 / 191 |
| 缺货回退 | 7 | 3 | 0 |
| 期末可用库存 / 目标值 | 88 / 128 | 84 / 128 | 24 / 32 |
| 有效优选 / 随机对照 RTT | 200 / 144 | 38 / 149 | 170 / 72 |
| 对照 → 优选均值，毫秒 | 54.730 → 53.605 | 158.381 → 151.181 | 56.620 → 55.983 |
| 对照 → 优选 P95，毫秒 | 56.708 → 55.170 | 165.217 → 154.694 | 75.772 → 76.520 |

[逐目标汇总](../../public/data/targets.csv)中，握手延迟的采集时段较短。T19 有 5 条回退落在该时段内，另 2 条发生在时段外。三条出口合计 10 条回退，全部收到 SYN-ACK。

## 先接入一个目标

选择 IPv4 地址和 TCP 端口固定、允许只建连而不发送数据的服务。按[安装前检查](../start/preflight.md)确认当前出口线路。存在上级 NAT 时，到服务端核对实际源端口。端口被改写可能使优选失效。

已有部署先检查未提交的变更，再查看 `l3_device` 和当前 IPv4。

```sh
uci changes ecmp_optimizer
ubus call network.interface.wan status
```

处理完待提交变更后，在现有 `/etc/config/ecmp_optimizer` 中追加名称唯一的目标。示例默认停用。启用前替换保留地址、远端端口、逻辑 WAN 和设备名。LuCI 会拒绝文档示例地址。

```uci
config target 'sample'
    option enabled '0'
    option wan 'wan'
    option device 'pppoe-wan'
    option address '192.0.2.20'
    option port '443'
    option mode 'observe'
    option strategy 'auto'
    option stock '32'
```

- 策略先用 `auto`。分档清楚时识别快档，分档不明显时按百分位筛选。库存下限从 32 起步，减少初期探测次数。T19 的目标值已达 128，仍然出现过回退。
- 按[首个目标](../start/first-target.md)启用服务和这个目标，保持 `observe`。观察模式仍会发起探测，并把匹配的新连接隔离在普通 NAT 端口区间。出口继续由原策略选择。
- 等待首批 96 个端口完成探索、冷却和必要的复测。检查 `stats.explore.Valid` 和备用端口数 `spare`。观察期间 `available` 可能为零。只将这个目标改成 `live`，预览并应用，等待出现可用端口。同一服务器经不同出口设备访问时，分别添加目标。

## 验证效果

保留一条已建立的连接。记录状态，按既有路由另建一条独立 TCP 连接，等计数刷新后再读一次状态。复用连接池中的旧连接不会产生新握手。

```sh
ubus call ecmp-optimizer status
ubus call ecmp-optimizer history '{"kind":"target","target":"sample","limit":8}'
```

对比 `issued`、`fallback_empty` 和 `fallback_inactive` 的增量，确认旧连接仍能传输数据。在目标详情的**端口库存**查看可用数量、上次验证和使用记录。

![模拟端口库存、握手延迟和使用记录](../../assets/screen/next-ports.png)

**T19** 先查回退时段的新建连接数、冷却数量、备用库存和资源状态。轮到的位置为空时，即使后面还有可用端口，本次连接也会回退。只看期末库存无法判断是否缺货。调整下限前先检查[库存与补充](../advanced/inventory.md)。

**T02** 的均值改善了 0.637 毫秒，P95 却升高了 0.748 毫秒。先在不同负载下重复比较，检查应用响应时间，并按[本地对照实验](../evaluation/experiment.md)保留超时和重传计数。

## 恢复原行为

改回 `observe` 可暂停优选、保留探测和普通端口隔离。要恢复原 NAT，在 LuCI 停用该目标并应用。也可使用以下等效命令，先确认没有无关的 UCI 暂存变更。

```sh
uci set ecmp_optimizer.sample.enabled='0'
uci changes ecmp_optimizer
```

确认差异仅包含这一项后继续。

```sh
uci commit ecmp_optimizer
/etc/init.d/ecmp-optimizer reload
ubus call ecmp-optimizer status
```

确认运行列表已移除该目标，新连接使用原 NAT，其他目标继续工作。已有映射自然结束。停止整个服务仍会保留普通端口隔离，[完全撤销](../start/uninstall.md)需另行操作。
