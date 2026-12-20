# System requirements and support

[简体中文](zh/compatibility.md) · [Installation](install.md) · [Resource protection](design.md#load-protection)

Published kits support **x86_64** versions of OpenWrt and ImmortalWrt. Check `DISTRIB_RELEASE` and `DISTRIB_ARCH` in `/etc/openwrt_release` before choosing a kit.

<!-- interactive -->

## Supported x86_64 families

| System | Verified release | Kernel | Package |
| --- | --- | --- | --- |
| OpenWrt 25.12 | 25.12.7 | 6.12.122 | APK |
| ImmortalWrt 25.12 | 25.12.2 | 6.12.103 | APK |
| OpenWrt 24.10 | 24.10.8 | 6.6.144 | IPK |
| ImmortalWrt 24.10 | 24.10.7 | 6.6.159 | IPK |

Use Linux 6.6 or later with fw4, nftables NAT and Conntrack. Check kernel modules and package feeds on other patch releases. The installer checks architecture and release family. Verify the firmware and network stack separately.

For a fresh installation, use the [v1.0.0 kit](download.md). Both the core and dashboard are `1.0.0-r1`. With those versions in place, you can [update LuCI alone to 1.0.0-r2](download.md#panel-update).

## Memory and storage

- **512 MiB** or more is recommended. The installer has no RAM minimum. Probes can slow down below 256 MiB of available memory.
- With dependencies installed, both packages use about 10 MiB. Leave room for dependencies, upgrades and unpacking in `/tmp`.
- Service and traffic history and port history can each use up to 64 MiB. Writes must leave 16 MiB free. To allow both stores to fill, keep at least 144 MiB free after installation, plus headroom for the system and upgrades. Consider write endurance on small flash devices.

[Check memory, storage and the actual WAN](start/preflight.md) · [Compatibility test report](development/compatibility-report.md)

## Other platforms

No ARM64 kit has been released. SNAPSHOT, prereleases and other architectures or release families are outside support. Avoid cross-architecture installs. Selection applies to IPv4 TCP only. IPv6 and UDP traffic is outside its scope.

## Frequently asked questions

**Can I use one WAN or a dynamic public address?** Yes. The pool rebuilds on address changes. Keep your current routing policy.

**What about upstream NAT or a side router?** Check whether OpenWrt handles the connection and whether the source port remains stable. [Check the topology and mapping](start/preflight.md)

**Does the existing firewall still apply?** Forwarding policy remains in force. Matching source NAT runs before normal fw4 masquerading. Observe mode also isolates ports. [Check for conflicts](advanced/isolation.md) or [restore ordinary NAT](start/uninstall.md).

**Why are my charts empty?** Look for matching new connections, a complete reporting interval and free space. [Check hits](troubleshooting/hits.md) · [Check history](luci/history.md)
