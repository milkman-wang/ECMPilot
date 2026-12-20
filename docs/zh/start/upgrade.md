# 升级与包回退

先判断需要恢复的是设置还是程序。仅设置出错时，从「全局设置」载入对应历史版本，预览出口、地址与端口差异后应用。软件版本不匹配或升级后无法工作时，再处理软件包。

## 原位升级

ECMPilot 使用 `ecmp-optimizer` 和 `luci-app-ecmp-optimizer`。安装核心和面板的配套版本。已使用这些包名的路由器继续沿用原服务、UCI、历史、站点文件和菜单地址。不要重复添加目标。

1. 在可信设备保存原安装包、校验值、可信公钥和 `/etc/config/ecmp_optimizer`。按需保存 `/etc/ecmp-optimizer` 及已有的 `/etc/luci-ecmp-optimizer/sites.json`。记录当前启动状态。备份仅限自己保管。
2. 处理未提交的 UCI 变更。按[安装页](../install.md)核验套件，用 `sh install.sh install` 同时升级两包。核对 `-opkg` 或 `.apk-new` 模板，保留当前配置。仅使用核心的设备执行 `sh install.sh core`。
3. 对照备份核查端口、出口、排除项和 DNS 策略。检查 `/etc/init.d/ecmp-optimizer status`。已启用时，用 `ubus call ecmp-optimizer status` 核对目标和运行状态。面板使用 `ubus call luci.ecmp_optimizer snapshot`，检查 `compatible` 与历史。

既有连接保留原 NAT 映射。核心重启后按冷却规则重新建立库存，预热期间新连接使用普通端口。建议在业务低峰升级。配置版本位于 `/etc/ecmp-optimizer/versions`，历史位于 `/etc/ecmp-optimizer/history`。保留浏览器中原站点数据即可继续使用已有偏好。同一标签页的草稿需核对配置版本。

## 退回旧包

先验证旧包、公钥和配套版本。执行 `/etc/init.d/ecmp-optimizer stop` 并等待 `pidof ecmp-optimizer` 无输出，避免与旧进程同时运行。保留专表，勿执行 `withdraw`。替换下方文件名为真实文件名。

- 24.10 使用 `opkg --force-downgrade install ./<旧核心>.ipk ./<旧面板>.ipk`。
- 25.12 在空临时目录只放入已验证的旧版 APK 公钥，保持原公钥文件名，将目录路径赋给 `keys`。使用 `apk --no-network --repositories-file /dev/null --keys-dir "$keys" verify ./<旧核心>.apk ./<旧面板>.apk` 验签。将 `verify` 换成 `add --simulate` 核对仅涉及预期包，再换成 `add` 执行回退。

较早的包可能没有安装脚本。核对并按需恢复原配置。原来开机启用时执行 `/etc/init.d/ecmp-optimizer enable`，原来运行时执行 `/etc/init.d/ecmp-optimizer start`。重新检查版本、进程、菜单和接口。旧面板未注册且需要重载共享 rpcd 时，先安排管理维护窗口并保留独立的管理连接。


## 确认恢复

核对旧包版本、面板写入状态与目标数量。确认已有会话仍在，再按[新建连接验证](verify.md)检查新发放。需要彻底恢复原 NAT 时参见[卸载](uninstall.md)。
