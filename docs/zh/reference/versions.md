# 版本与 JSON 结构

[稳定版](https://ecmpilot.nxtrace.org/latest/zh/reference/versions)与 [v1.0](https://ecmpilot.nxtrace.org/v1.0/zh/reference/versions) 为兼容补丁共用同一手册。[开发版](https://ecmpilot.nxtrace.org/next/zh/reference/versions)目前指向相同修订。该入口没有对应的独立新版软件。

## 已发布版本

v1.0.0 的核心和 LuCI 均为 `1.0.0-r1`，面板 API 为 1。原版使用中文界面，教程展示的双语帮助更新独立打包。编辑前通过[快照](cli.md)核对 `compatible`。同一 API 编号仍需通过包版本检查。

## 结构文件

以下 JSON Schema 2020-12 说明管理接口的规范化数据。构建时对照 Go 定义核对字段名和数据类型。原始备份与 UCI 文本使用其他格式。

- [config.schema.json](https://ecmpilot.nxtrace.org/schemas/config.schema.json) 对应 `config`，包含 `main` 和 `targets`。服务对象开放 `enabled`、`stock`、`exclude_preferred_ports` 和 `dns_interval`。
- [targets.schema.json](https://ecmpilot.nxtrace.org/schemas/targets.schema.json) 对应 `config.targets` 数组。目标的 `stock` 为 0 表示继承全局下限。LuCI 批量文本导入另有格式。
- [versions.schema.json](https://ecmpilot.nxtrace.org/schemas/versions.schema.json) 对应 `versions` 响应。`rows` 最多 10 条，含 `id`、Unix 秒时间戳 `at` 及目标数 `count`。不含私有配置正文。

## 仍需路由器校验的项目

地址是否可用、区间顺序和容量、当前设备、重复目标及配置版本由路由器核对。预览返回的规范化结果可能与原输入不同。解析器等 UCI 专用项见[服务参数](global.md)与[目标参数](target.md)。完整版本和凭证只保存在可信环境。
