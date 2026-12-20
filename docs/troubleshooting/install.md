# Installation failed or LuCI is missing

Keep the original packages. Run the [preflight checks](../start/preflight.md) and identify whether the failure involves signature verification, dependencies or the LuCI menu.

## Check locally

```sh
cat /etc/openwrt_release
uname -r
df -h / /tmp
```

1. Compare the firmware, kernel and `DISTRIB_ARCH` with [supported systems](../compatibility.md). An ARM processor cannot use an x86_64 file. A mismatched kernel module needs a matching firmware feed.
2. On 25.12 the stock uploader rejects an unfamiliar APK key. Use the [signed kit](../install.md) with its temporary key directory. A bad fingerprint or digest calls for a new trusted copy. Keep verification enabled.
3. A core-only installation has no menu. With both packages installed, sign in again and check `ubus call luci.ecmp_optimizer snapshot`. For read-only status, check versions and permissions. Use the [panel update](../download.md#panel-update) only when both installed packages are at 1.0.0-r1.

## Recover and verify

A new install starts disabled. Add a target, enable the service and [wait for startup](../start/first-target.md). For a failed upgrade, restore the [previous signed pair](../start/upgrade.md).
