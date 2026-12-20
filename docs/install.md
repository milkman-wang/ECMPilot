# Install ECMPilot

[中文](zh/install.md) · [Compatibility](compatibility.md) · [Configuration](configuration.md)

Check the router first. Use a management path that stays available if your test service is unreachable. Back up any existing `/etc/config/ecmp_optimizer` before changing packages.

```sh
cat /etc/openwrt_release
uname -r
df -h / /tmp
grep MemAvailable /proc/meminfo
ubus call network.interface.wan status
```

The initial [release](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) is for `x86_64`. Use the image's `DISTRIB_ARCH`, not the CPU family alone. The stock systems tested needed these packages from their own signed feeds.

| System | Prerequisites |
| --- | --- |
| 25.12 | `apk update && apk add conntrack` |
| 24.10 | `opkg update && opkg install conntrack ucode-mod-uloop` |

The panel also needs an existing LuCI installation. Use matching kernel modules for your firmware. Stop when a dependency or signature check fails. Keep temporary files in a new directory on the router.

## Verify and install the kit

Download `ECMPilot-v1.0.0-x86_64.tar.gz`, `ecmpilot.pub`, `SHA256SUMS` and `SHA256SUMS.sig` from the same release. Copy these four files to a new directory under `/tmp`. Authenticate the release page and compare the SHA-256 of `ecmpilot.pub` with the fingerprint in its release notes. A key downloaded alongside the archive does not independently establish who published it.

```sh
sha256sum ecmpilot.pub
```

Continue after the fingerprint matches. Run in that directory.

```sh
(
  set -e
  kit=ECMPilot-v1.0.0-x86_64.tar.gz
  usign -V -p ecmpilot.pub -m SHA256SUMS -x SHA256SUMS.sig
  awk -v name="$kit" '$2 == name { print }' SHA256SUMS > kit.sha256
  test "$(wc -l < kit.sha256)" -eq 1
  sha256sum -c kit.sha256
  tar xzf "$kit"
  cd ECMPilot-1.0.0-x86_64
  sh install.sh verify
  sh install.sh install
)
```

Use `sh install.sh core` in place of the last command for a standalone service. The installer checks the signed inner manifest, architecture and package format. APK trust is scoped to the command. The system keyring is unchanged. Installing the LuCI package reloads rpcd. Reopen LuCI if your session expires. A fresh configuration has zero targets and is disabled.

## Graphical installation

On **24.10**, verify and extract the kit on a trusted computer. In **System → Software → Upload Package**, install `ecmp-optimizer_1.0.0-r1_x86_64.ipk` first, then `luci-app-ecmp-optimizer_1.0.0-r1_x86_64.ipk`. Confirm the dependency lists. Open **Services → ECMPilot** in a new session.

On **25.12**, the stock LuCI uploader can transfer an APK but rejects this project's signing key. Use the signed kit above, then continue in LuCI. Keep signature verification enabled.

## First target

1. Pick an endpoint you may probe. Check `l3_device` in the status of the WAN your policy already selects. Avoid endpoints selected by a changing CDN.
2. Open **Services → ECMPilot → 目标管理**. Add a target with the correct IPv4, TCP port and WAN. Start in **观察**. In **全局设置**, enable the service. Preview and confirm the changes.
3. Wait for discovery and the 125-second reuse barrier. A continuous RTT distribution also needs a second successful measurement. Other targets share the global probe budget, so a large configuration takes longer.
4. In **收益分析**, check that retests improve on random probes. Change the target to **优选** and open new connections. Watch preferred assignments, ordinary fallback, actual business RTT and P95. Charts use closed intervals and can lag the live stock by up to a reporting interval.

**经典版** switches to the classic view. If the new bundle cannot load, open `/cgi-bin/luci/admin/services/ecmp_optimizer?ecmp_ui=classic`. Use **新版** to return. Both read the same service and configuration.

## CLI configuration

On a fresh install, replace the logical name if needed. Replace `192.0.2.10` with the IPv4 address of a service you have permission to probe. Review the generated configuration before committing. This example uses TCP 443 and observation mode. It never changes a route.

```sh
wan=wan
dev=$(ubus call "network.interface.$wan" status | jsonfilter -e '@.l3_device')
address=192.0.2.10
test -n "$dev" && test -n "$address" && test "$address" != 192.0.2.10 && (
  set -e
  uci set ecmp_optimizer.gateway=target
  uci set ecmp_optimizer.gateway.enabled=1
  uci set ecmp_optimizer.gateway.wan="$wan"
  uci set ecmp_optimizer.gateway.device="$dev"
  uci set ecmp_optimizer.gateway.address="$address"
  uci set ecmp_optimizer.gateway.port=443
  uci set ecmp_optimizer.gateway.mode=observe
  uci set ecmp_optimizer.gateway.dns=fixed
  uci set ecmp_optimizer.main.enabled=1
  uci changes ecmp_optimizer
)
```

Continue only when the changes match your intent. An empty result calls for an address and interface check.

```sh
uci commit ecmp_optimizer &&
/etc/init.d/ecmp-optimizer enable &&
/etc/init.d/ecmp-optimizer reload && (
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    state=$(ubus -S call ecmp-optimizer status 2>/dev/null | jsonfilter -e '@.state' 2>/dev/null)
    [ "$state" = running ] && break
    sleep 1
  done
  ubus call ecmp-optimizer status
)
```

The object may disappear briefly or report `offline` during reload. If the final state is still not `running`, stay in observation mode and inspect `logread -e ecmp-optimizer`.

To apply selection after reviewing the measurements, set `uci set ecmp_optimizer.gateway.mode=live`, commit and reload. An uncommitted UCI edit blocks panel changes. Reconcile that edit before switching tools.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| No service object | Check `uci get ecmp_optimizer.main.enabled`, `/etc/init.d/ecmp-optimizer status` and `logread -e ecmp-optimizer`. The core ubus object is present only while running. |
| WAN missing | Check the current logical name, L3 device and IPv4. A policy-only uplink without a default route may need an explicit [UCI target](configuration.md). |
| No preferred ports | Inspect `state`, `guard`, `pause`, `cooling`, `candidates`, `pending` and `retry_after`. Check outbound reachability, free memory and port exclusions. |
| No visible benefit | Verify the source tuple at your own server. Check for upstream NAT, unstable load balancing and changing destinations. Compare matched periods. |
| Read-only controls | Check `ubus call luci.ecmp_optimizer snapshot`, package revisions, login permissions, pending UCI edits and the service revision. |
| Missing history | Check `history_error`, free space and the system clock. The open hour is buffered in RAM. |
| Suspected NAT overlap | Run `nft list table ip ecmp_optimizer`. Inspect any other postrouting NAT or rule using mark `0x45434d50`. |

## Upgrade, rollback and removal

### In-place upgrade

ECMPilot uses `ecmp-optimizer` and `luci-app-ecmp-optimizer`. Install the pair from the same release. Existing installations keep their service, UCI, history, site file and menu path. Retain existing targets.

1. Keep the old packages, checksums, trusted public keys and `/etc/config/ecmp_optimizer` on a trusted device. Back up `/etc/ecmp-optimizer` and any `/etc/luci-ecmp-optimizer/sites.json` as needed. Record whether the service is enabled at boot and running now. Keep backups private.
2. Resolve pending UCI edits. Verify the new kit as above and run `sh install.sh install` for both packages or `sh install.sh core` for a standalone core. Keep the existing settings when comparing `-opkg` or `.apk-new` templates.
3. Compare ports, uplinks, exclusions and DNS policies with the backup. Check `/etc/init.d/ecmp-optimizer status`. For a running service, inspect `ubus call ecmp-optimizer status`. For LuCI, check `compatible` in `ubus call luci.ecmp_optimizer snapshot` and inspect history.

Existing connections retain their NAT mappings. A core restart rebuilds stock after cooldown. New connections use ordinary NAT while the service warms up. Schedule upgrades for a quiet period. Saved configurations live in `/etc/ecmp-optimizer/versions` and history in `/etc/ecmp-optimizer/history`. Browser preferences stay with the origin. Review the configuration revision before applying a same-tab draft.

### Roll back the package pair

Verify the previous packages, keys and matching versions. Stop the service with `/etc/init.d/ecmp-optimizer stop`. Wait until `pidof ecmp-optimizer` produces no output. Leave the plugin table in place and skip `withdraw`. Substitute the actual filenames below.

- On 24.10, use `opkg --force-downgrade install ./<previous-core>.ipk ./<previous-panel>.ipk`.
- On 25.12, place only the verified previous APK public key in an empty temporary directory, preserving its original filename. Set `keys` to that directory. Run `apk --no-network --repositories-file /dev/null --keys-dir "$keys" verify ./<previous-core>.apk ./<previous-panel>.apk`. Replace `verify` with `add --simulate` to review the plan. Proceed with `add` only when the plan touches the intended packages.

Early packages can lack install hooks. Check and restore settings as needed. Run `/etc/init.d/ecmp-optimizer enable` if previously enabled at boot and `/etc/init.d/ecmp-optimizer start` if previously running. Check versions, processes, menu and API. If registration of an older panel requires reloading the shared rpcd, schedule a management window and maintain separate administrative access.

### Restore ordinary NAT and uninstall

Wait for the service to stop before withdrawing its table.

```sh
(
  set -e
  /etc/init.d/ecmp-optimizer stop
  /etc/init.d/ecmp-optimizer disable
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    pidof ecmp-optimizer >/dev/null || break
    sleep 1
  done
  if pidof ecmp-optimizer >/dev/null; then exit 1; fi
  if nft list table ip ecmp_optimizer >/dev/null 2>&1; then
    /etc/init.d/ecmp-optimizer withdraw
  fi
)
```

Allow about 15 seconds. If the block fails or the process is still running, stop here and check the logs.

Stopping alone retains the ordinary-port isolation for matching destinations. Withdrawal removes the plugin table after the core has stopped. To uninstall, remove the panel first, then the core. Skip the panel command on standalone systems.

| System | Panel | Core |
| --- | --- | --- |
| 25.12 | `apk del luci-app-ecmp-optimizer` | `apk del ecmp-optimizer` |
| 24.10 | `opkg remove luci-app-ecmp-optimizer` | `opkg remove ecmp-optimizer` |

Check that the plugin table is absent and ordinary connections still work. Modified configuration and history can remain after removal. No Conntrack flush, WAN redial or router reboot is needed.
