# 程序架构

路由策略决定出口，内核分配端口，后台服务记录握手。新连接不需要等待主动探测。

## 从配置到新映射

1. 启动脚本读取 `main.enabled`，托管核心和 ucode 状态服务。Go 核心读取具名 UCI 段，校验匹配条件并跟踪当前出口地址。
2. 调度器限制探测速率和并发。测量与筛选逻辑产生候选，库存模块逐个检查待分配端口的占用、冷却和预留状态。
3. nftables 在最终出口设备匹配新建 IPv4 TCP SYN。NAT 查找命中时使用合格端口，未命中时立即用普通端口。Conntrack 保留后续映射。
4. 状态快照、统计窗口和限额归档供读取接口使用。管理接口先校验带版本的草稿，再应用配置。两版面板都不参与逐包转发。

## 源码入口

| 目录 | 核心职责 |
| --- | --- |
| [核心](../../../packages/ecmp-optimizer/main.go) | 调度、重载、保护与发布 |
| [库存](../../../packages/ecmp-optimizer/pool.go)与 [NAT](../../../packages/ecmp-optimizer/nft.go) | 预留、槽位维护和规则生成 |
| [管理](../../../packages/ecmp-optimizer/management/validate.go) | 参数校验、DNS 策略和配置版本 |
| [面板接口](../../../packages/luci-app-ecmp-optimizer/rpc/main.go) | 版本和权限边界 |
| [新版面板](../../../packages/luci-app-ecmp-optimizer-next/src/App.vue) | 交互视图和草稿 |

[隔离调试](debug.md) · [数据与隐私](security.md)
