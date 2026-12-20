# 新连接未命中

同一目标前后读取两次，期间保持配置和运行实例不变。保留旧连接，另建独立的外层 TCP 连接。只比较计数增量。

## 本地核对

```sh
ubus call ecmp-optimizer status
nft list table ip ecmp_optimizer
```

1. 三项都不增长时排查连接复用、IPv6、UDP、DNAT 和实际出口。代理或 DNS 改动后核对远端地址和端口。
2. `fallback_inactive` 增加表示当时未启用优选分配。检查 `observe`、`pilot` 的来源限制、预热、保护状态和分配规则是否到期。
3. `fallback_empty` 增加表示轮到的位置为空，检查[库存与冷却](inventory.md)。`issued` 增加表示本机分配成功，还要核实服务端看到的源端口和握手结果。

## 恢复与确认

只修正不匹配的目标，再观察一次独立连接，然后[核对配对样本](benefit.md)。排查期间保留普通回退。
