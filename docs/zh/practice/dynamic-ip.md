# 网关地址动态变化

`客户端 → 既定出口 → gateway.example.org → 唯一公网 A 记录`

## 分清哪一端在变化

WAN 公网 IPv4 变更会让旧库存失效。远端 A 记录变化则改变目的地址。网关归属必须稳定，探测许可也要覆盖将来的地址。用可信解析器经 TCP 返回唯一真实 A 记录。轮换 CDN 或 Fake IP 不适合。

![解析核对页显示已保存地址和新发现的地址](../../assets/guide/zh/dns.png)

## 默认先提醒

选择 `notify`，每 30 分钟检查一次。出现提醒时旧地址仍保留，留出时间核查所有权及外部分流。重新学习期间用 32 个库存下限。启用前一起替换示例域名、地址和设备。

[下载示例](../../../examples/dynamic-dns.uci) · 服务和目标均停用。替换保留地址及设备名后再启用。

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'dynamic'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.60'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'notify'
	option domain 'gateway.example.org'
```

## 跟进地址变化

核实新地址和原分流策略。旧地址已不再归自己控制时，立即停用目标以停止探测。预览并应用新端点，核查新样本和一条独立 TCP 连接。已有连接保留原映射。

仅在所有可能的解析结果都获准、外部路由能独立跟随时选择 `auto`。两次解析须相隔至少一个检查周期，都返回相同、唯一、合规的地址。失败、多地址或冲突都会保留原地址。

## 恢复

归属不明确时先停用目标。确认后以 `fixed` 恢复可信地址，核对出口后重新启用。旧版本中已被重新分配的 IP 不可直接恢复。
