# 单 WAN 的固定网关

办公室每天多次连接同一台 TLS 网关。网关使用固定公网 IPv4，允许短时 TCP 握手，服务端能查看接入源端口。先在这里验证路由器测过的端口能否用于下游设备。

## 核对实际出口

`客户端 → OpenWrt → wan（pppoe-wan）→ 网关:443`

保留独立管理连接，在路由器上读取当前设备和 IPv4。

```sh
ubus call network.interface.wan status
```

`wan` 填逻辑接口名，`device` 填返回的 `l3_device`。服务端应看到预期出口地址。上级网关会不规则改写源端口时，先[核查 NAT](../troubleshooting/nat.md)。

![示例目标编辑页中的出口、IPv4 地址和远端 TCP 端口](../../assets/guide/zh/first-target.png)

## 先启用观察

按[首个目标](../start/first-target.md)配置，或参考下方片段。新建较少，库存下限用 32。保留 `auto`，延迟连续分布时仍要通过复测。先固定地址，避免解析变化影响判断。替换参数后预览变更，只启用服务和这个目标，模式选 `observe`。观察期间有真实探测和普通端口隔离。

[下载示例](../../../examples/single-wan.uci) · 服务和目标均停用。替换保留地址及设备名后再启用。

```uci
# Documentation address only. Replace address, wan and device before enabling.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option resolver '127.0.0.1:53'
	option dns_interval '30'

config target 'gateway'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.20'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
```

## 验证一次独立握手

1. 有效探索样本应持续增加。等候 125 秒冷却和必要的复测。观察时可用库存仍可能为零。
2. 只将目标改为 `live` 并应用。等待可用库存出现，用 `ubus call ecmp-optimizer status` 记录 `issued`、`fallback_empty` 和 `fallback_inactive`。
3. 保留原会话，另建一条独立 TCP 连接，核对服务端新增接入。没有并发新建时，`issued` 增加 1 且两项回退不变，说明已消耗一个优选槽位。
4. 等窗口结算后，[对比配对的业务与对照 RTT](../start/verify.md)。一条新连接足以核实发放，持续收益要看多个时段。

![示例概览中的优选命中、普通回退和可用库存](../../assets/guide/zh/hits.png)

## 恢复

切回 `observe` 可暂停优选发放。要停止新探测，停用该目标并应用，核对已从运行列表移除。恢复原配置。整套专用安装需要完全撤销时，再[停止核心并撤销专表](../start/uninstall.md)。保留已有连接。
