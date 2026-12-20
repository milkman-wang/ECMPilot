# TCP 代理隧道

`应用 → 本地代理:1080 → OpenWrt → 远端网关:8443`

## 找到外层连接

在隧道活跃时核对代理的远端连接。本地监听端口供应用接入，插件要匹配 OpenWrt 实际看到的远端 IPv4 和 TCP 端口。使用 CDN、链式代理或负载均衡时，远端端点可能变化。先确认对端允许短时未认证握手，核查连接限制和告警规则。

![示例详情中的远端端点与既定出口](../../assets/guide/zh/details.png)

## 从小库存开始

多个内层请求可能复用一条外层连接，先用 32。固定 IPv4 选 `fixed`，筛选用 `auto`，兼容连续 RTT 分布。只对实际对端启用观察，查看探测后再[切换优选](../start/first-target.md)。

[下载示例](../../../examples/proxy.uci) · 服务和目标均停用。替换保留地址及设备名后再启用。

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'tunnel'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.31'
	option port '8443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
```

## 验证与恢复

另开一个获准使用的客户端进程，建立独立隧道。原隧道保持在线。新开网页或发送 WebSocket Ping 可能复用已有连接。核对服务端新增接入和[一次发放](../start/verify.md)。握手样本与应用层往返延迟分开比较。

发现源端口被改写或对端连接压力过大，停用这个目标并应用。只关闭临时客户端，保留原代理、路由和会话。
