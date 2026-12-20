# 新连接未命中

同一目标前后读取两次，期间保持配置和运行实例不变。保留旧连接，另建独立的外层 TCP 连接。只比较计数增量。

## 本地核对

```sh
ubus call ecmp-optimizer status
nft list table ip ecmp_optimizer
```

1. 三项都不增长时排查连接复用、IPv6、UDP、DNAT 和实际出口。代理或 DNS 改动后核对远端地址和端口。
2. `fallback_inactive` 增加表示当次没有激活发放。核对 `observe`、`pilot` 限制、预热、保护状态和授权到期。
3. `fallback_empty` 增加表示槽位查找未命中，检查[库存与冷却](inventory.md)。`issued` 增加代表本地查找命中，仍需核实上游端口与最终握手。

## 恢复与确认

只修正不匹配的目标，再观察一次独立连接，然后[核对配对样本](benefit.md)。排查期间保留普通回退。
