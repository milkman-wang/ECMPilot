# Installation failed or LuCI is missing

First determine whether the failure happened before signature verification, during dependency resolution or after a successful package install. Keep the original packages.

## Check locally

```sh
cat /etc/openwrt_release
uname -r
df -h / /tmp
```

1. Compare the firmware, kernel and `DISTRIB_ARCH` with [supported systems](../compatibility.md). An ARM processor cannot use an x86_64 file. A mismatched kernel module needs a matching firmware feed.
2. On 25.12 the stock uploader rejects an unfamiliar APK key. Use the [signed kit](../install.md) with its temporary key directory. A bad fingerprint or digest calls for a new trusted copy. Keep verification enabled.
3. After a core-only install, a missing menu is expected. With both packages installed, reopen LuCI and check `ubus call luci.ecmp_optimizer snapshot`. A read-only response can indicate a version mismatch or insufficient permissions.

## Recover and verify

A new install starts disabled. Add a target, enable the service and [wait for startup](../start/first-target.md). For a failed upgrade, restore the [previous signed pair](../start/upgrade.md).
