# 数据库连接池与 RPC

`应用进程 → 既定出口 → 已认证 TCP 网关:443 → 私网服务`

## 先数物理连接

一个连接池可能用一次握手完成数千次查询。统计既有出口上实际访问网关的每分钟新建 TCP 数。数据库继续留在私网。确认短时探测不会被记为异常登录。对短连接设有惩罚的服务器不宜使用。

![服务负载和连接跟踪占用示例](../../assets/guide/zh/monitoring.png)

## 选择初始库存

小型连接池可从停用的[单 WAN 模板](../../../examples/single-wan.uci)开始。库存下限 32，固定地址，自动识别分档。替换为获准的网关和出口设备，在 LuCI 启用观察。保留原重试和连接池策略。

```uci
config target 'rpc_gateway'
    option enabled '0'
    option wan 'wan'
    option device 'pppoe-wan'
    option address '192.0.2.44'
    option port '443'
    option mode 'observe'
    option stock '32'
    option strategy 'auto'
    option dns 'fixed'
```

## 核对一次真实新建

[切换优选](../start/first-target.md)后，用独立客户端建立一条新的 TCP 连接。核对 `issued` 和服务端连接数。分别记录 TCP 握手、TLS、认证及首次读取耗时。HTTP/2 增加流或借用池中空闲连接都无法验证发放。

握手收益较小时可切回观察。要停止探测则停用目标。只关闭测试客户端，核对原连接池仍能服务。
