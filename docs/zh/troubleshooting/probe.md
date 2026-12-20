# 探测没有有效样本

先区分没有尝试、连接被拒绝和连接成功但时延样本无效。核对获准探测的远端 TCP 端口。

## 本地核对

```sh
ubus call ecmp-optimizer status
ubus call network.interface.wan status
```

1. 将 `wan` 换成实际逻辑接口。核实目标已启用、`device` 正确、有 IPv4 且服务运行。重载后短时间对象缺失可先[等待启动](../install.md)。
2. 没有尝试时查看 `guard`、`pause`、`pending` 和 `retry_after`。连续失败会让单目标延后 15 分钟。多个目标共享调度。
3. 尝试增加而有效样本不增时，分别检查超时、绑定失败和重传。由服务所有者确认监听和来源限制。TLS 或登录失败另查。

## 恢复与确认

对端不接受探测时停用目标。修正获准端点后应先有有效探索，再看[库存](inventory.md)。保持原限速。
