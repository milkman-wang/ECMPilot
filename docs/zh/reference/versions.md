# 版本与 JSON 结构

[稳定版](https://ecmpilot.nxtrace.org/latest/zh/reference/versions)与 [v1.0](https://ecmpilot.nxtrace.org/v1.0/zh/reference/versions) 为兼容补丁共用同一手册。[开发版](https://ecmpilot.nxtrace.org/next/zh/reference/versions)目前指向相同修订。该入口没有对应的独立新版软件。

## 已发布版本

| 用途 | 核心 | LuCI | 面板 API |
| --- | --- | --- | --- |
| [完整套件 v1.0.1](../download.md) | `1.0.1-r1` | `1.0.1-r1`，双语 | 1 |
| [初版 v1.0.0](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) | `1.0.0-r1` | `1.0.0-r1`，中文 | 1 |
| [双语面板更新](../download.md#panel-update) | 保留 `1.0.0-r1` | `1.0.0-r1` 升至 `1.0.0-r2` | 1 |

独立更新要求已安装原版双包。编辑前核对[快照](cli.md)中的 `compatible`。API 编号相同也需检查包版本。

## 结构文件

以下 JSON Schema 2020-12 说明管理接口的规范化数据。构建时对照 Go 定义核对字段名和数据类型。原始备份与 UCI 文本使用其他格式。

- [config.schema.json](https://ecmpilot.nxtrace.org/schemas/config.schema.json) 对应 `config`，包含 `main` 和 `targets`。服务对象开放 `enabled`、`stock`、`exclude_preferred_ports` 和 `dns_interval`。
- [targets.schema.json](https://ecmpilot.nxtrace.org/schemas/targets.schema.json) 对应 `config.targets` 数组。目标的 `stock` 为 0 表示继承全局下限。LuCI 批量文本导入另有格式。
- [versions.schema.json](https://ecmpilot.nxtrace.org/schemas/versions.schema.json) 对应 `versions` 响应。`rows` 最多 10 条，含 `id`、Unix 秒时间戳 `at` 及目标数 `count`。不含私有配置正文。

## 仍需路由器校验的项目

地址是否可用、区间顺序和容量、当前设备、重复目标及配置版本由路由器核对。预览返回的规范化结果可能与原输入不同。解析器等 UCI 专用项见[服务参数](global.md)与[目标参数](target.md)。完整版本和凭证只保存在可信环境。
