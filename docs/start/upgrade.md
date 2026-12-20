# Upgrade or roll back a package pair

First identify what changed. For a settings error, load the saved revision, inspect the exit, endpoint and exclusions, then apply the reviewed draft. Restore packages for a version mismatch or software regression.

## In-place upgrade

ECMPilot uses `ecmp-optimizer` and `luci-app-ecmp-optimizer`. Install the pair from the same release. Existing installations keep their service, UCI, history, site file and menu path. Retain existing targets.

1. Keep the old packages, checksums, trusted public keys and `/etc/config/ecmp_optimizer` on a trusted device. Back up `/etc/ecmp-optimizer` and any `/etc/luci-ecmp-optimizer/sites.json` as needed. Record whether the service is enabled at boot and running now. Keep backups private.
2. Resolve pending UCI edits. Verify the new kit using the [installation guide](../install.md) and run `sh install.sh install` for both packages or `sh install.sh core` for a standalone core. Keep the existing settings when comparing `-opkg` or `.apk-new` templates.
3. Compare ports, uplinks, exclusions and DNS policies with the backup. Check `/etc/init.d/ecmp-optimizer status`. For a running service, inspect `ubus call ecmp-optimizer status`. For LuCI, check `compatible` in `ubus call luci.ecmp_optimizer snapshot` and inspect history.

Existing connections retain their NAT mappings. A core restart rebuilds stock after cooldown. New connections use ordinary NAT while the service warms up. Schedule upgrades for a quiet period. Saved configurations live in `/etc/ecmp-optimizer/versions` and history in `/etc/ecmp-optimizer/history`. Browser preferences stay with the origin. Review the configuration revision before applying a same-tab draft.

## Roll back the package pair

Verify the previous packages, keys and matching versions. Stop the service with `/etc/init.d/ecmp-optimizer stop`. Wait until `pidof ecmp-optimizer` produces no output. Leave the plugin table in place and skip `withdraw`. Substitute the actual filenames below.

- On 24.10, use `opkg --force-downgrade install ./<previous-core>.ipk ./<previous-panel>.ipk`.
- On 25.12, place only the verified previous APK public key in an empty temporary directory, preserving its original filename. Set `keys` to that directory. Run `apk --no-network --repositories-file /dev/null --keys-dir "$keys" verify ./<previous-core>.apk ./<previous-panel>.apk`. Replace `verify` with `add --simulate` to review the plan. Proceed with `add` only when the plan touches the intended packages.

Early packages can lack install hooks. Check and restore settings as needed. Run `/etc/init.d/ecmp-optimizer enable` if previously enabled at boot and `/etc/init.d/ecmp-optimizer start` if previously running. Check versions, processes, menu and API. If registration of an older panel requires reloading the shared rpcd, schedule a management window and maintain separate administrative access.


## Confirm recovery

Check version, panel access, target count and established sessions. Then [verify a new connection](verify.md). For a full return to the previous NAT rules, see [removal](uninstall.md).
