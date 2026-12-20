# System requirements and support

[简体中文](zh/compatibility.md) · [Installation](install.md) · [Resource protection](design.md#load-protection)

The first release targets IPv4 TCP on Linux 6.6 or later with fw4, Conntrack and nftables NAT. Check the firmware release and `DISTRIB_ARCH` in `/etc/openwrt_release`. The release kit accepts only its named architecture and the two release families below.

<!-- interactive -->

**Evidence levels** distinguish verified combinations, build-only artifacts, community reports and unverified platforms. Unsupported combinations fall outside the installer. A build or community report alone cannot establish device compatibility. Only x86_64 is published. Candidates for four ARM64 variants ran in QEMU on each of the four versions below. Physical devices remain unverified.

## Supported x86_64 families

| System | Verified release | Kernel | Format | GUI installation |
| --- | --- | --- | --- | --- |
| OpenWrt 25.12 | 25.12.7 | 6.12.122 | APK | Stock LuCI rejects an unfamiliar key. Use the signed kit. |
| ImmortalWrt 25.12 | 25.12.2 | 6.12.103 | APK | Use the signed kit. |
| OpenWrt 24.10 | 24.10.8 | 6.6.144 | IPK | Verified both through LuCI and the kit. |
| ImmortalWrt 24.10 | 24.10.7 | 6.6.159 | IPK | Use the signed kit. |

All four systems booted as 512 MiB x86_64 virtual machines. Checks covered standalone operation, the package pair, API and version detection, TCP measurement, local and forwarded flows, ordinary fallback and nonmatching traffic. Other patch releases can have different feeds or kernel modules.

An isolated network added two delay classes by source-port parity. Each system completed 96 valid initial measurements. Across 196 matching connections after warm-up, all 130 preferred allocations reached the faster class. The other 66 took the ordinary range after the small pool ran out. The 8 persistent streams continued across restart, package upgrade, downgrade and removal. A lower internal revision tested downgrade and the write guard for mismatched package versions.

Both 25.12 systems also upgraded in place from the original signed `ecmp-optimizer 0.2.0-r1` and `luci-app-ecmp-optimizer 0.2.0-r7` packages and rolled back. The fixtures used synthetic services and site files. UCI, resolver and exclusion settings, history, saved configuration versions and system trust stores survived. Another 4 streams stayed connected. A port edit retained the fixed DNS policy for an inherited domain. The core rebuilds its port pool on restart.

Both OpenWrt releases exercised real LuCI navigation, view switching, existing preference and draft keys, applying changes and read-only access. Both original v1.0.0 dashboards use Simplified Chinese. An earlier candidate with the same routing and protection logic also exercised a static gateway, DHCP address replacement, PPPoE with a test concentrator and load protection on OpenWrt 25.12.7. Hardware offload, vendor forks and individual physical routers require separate verification.

## Memory and storage

- **Plan for at least 512 MiB on similar systems.** Keep more than 256 MiB available under normal load. On a 256 MiB OpenWrt guest, the probe scheduler slowed down and a forced memory shortage triggered the hard pause. It could not satisfy the recovery threshold after the load was removed.
- The two packages added roughly 10 MiB to the tested root filesystems with dependencies present. Leave room for dependencies, upgrades and the unpacked kit in `/tmp`.
- Allow up to 64 MiB for service and connection history and another 64 MiB for port records. Persistent history writes stop before free space would fall below 16 MiB. For a full history budget, leave at least 144 MiB free after installation, plus space for the system and upgrades. Small overlays can lose historical coverage. Consider flash endurance.
- Retention targets are 7 days for resources and individual port events, 30 days for target intervals and port summaries, and 90 days for daily totals and events. Older files are removed first under space pressure. The current hour uses runtime storage. Rebooting can lose unflushed records.

## Other platforms

ARM64 builds for `aarch64_generic`, `aarch64_cortex-a53`, `aarch64_cortex-a72` and `aarch64_cortex-a76` are experimental until separately qualified and published. A matching CPU alone is insufficient. SNAPSHOT and prerelease firmware are experimental and outside stable support. Other architectures and firmware series are unverified. IPv6 and UDP are outside the scope of this release.

## Frequently asked questions

**Can it work with a single WAN?** Yes. The observed variation must occur on paths available through that WAN. With several WANs, add a separate target for each device. ECMPilot does not install policy routes.

**Does it work behind another NAT?** Only measurement can tell. Compare the public source port seen by a controlled server with the preferred port on the router. A rewritten port may invalidate the selection.

**Does it bypass the firewall?** Existing forwarding policy still applies. It creates source NAT for matching traffic before ordinary fw4 masquerading. Review prior NAT rules and reservations before enabling.

**Why can observation change my public port?** Ordinary and preferred ports are kept separate while measuring. To return to your original NAT configuration, stop the core and [withdraw its table](install.md#troubleshooting).

**Why are the charts empty?** Check that new TCP connections reach the matching WAN, wait for a complete reporting interval and check available space. Existing long-lived sessions supply no new handshake samples.
