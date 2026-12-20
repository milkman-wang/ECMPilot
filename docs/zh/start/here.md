# 从这里开始

先选一个允许短连接探测、经常新建 TCP 连接的固定服务。使用代理时，本机监听端口只负责接收客户端请求。要填的是**远端服务地址、远端 TCP 端口和流量实际经过的出口设备**。

<!-- interactive -->

## 完成第一次优选

先用[单 WAN](../practice/single-wan.md) 和一个目标验证。观察模式会主动探测并隔离两段源端口，开启观察前就需要检查现有 NAT 规则。

1. 完成[安装前检查](preflight.md)，[选择业务和出口](prepare.md)。
2. [安装签名套件](../install.md)，新装默认停用。
3. [添加首个目标](first-target.md)，等待探索、必要的复测和冷却。
4. [另建一条 TCP 连接](verify.md)。先确认是否命中，再对比已结算且有配对样本的时段。

## 按任务查找

| 要做的事 | 推荐阅读 |
| --- | --- |
| 判断是否适用 | [本地自检](../guide/fit.md) · [路径模拟](../design.md) |
| 保持既有分流 | [多 WAN 与爱快](../practice/multi-wan.md) |
| 查找无可用端口的原因 | [库存不足](../troubleshooting/inventory.md) · [没有命中](../troubleshooting/hits.md) |
| 估算增加目标的代价 | [本地计算器](../evaluation/calculators.md) |
| 核实优选效果 | [实测数据](../results.md) · [统计方法与数据](../evaluation/metrics.md) |
| 已装原版双包 | [仅更新 LuCI](upgrade.md#panel-update) |
| 恢复原状 | [版本回退](upgrade.md) · [撤销与卸载](uninstall.md) |
| 参与开发 | [架构](../development/architecture.md) · [构建](../build.md) · [AI 资料包](../development/ai.md) |

一条长时间保持连接的隧道，只有建立时能使用一次优选。ECMPilot 不会迁移已建立的连接。
