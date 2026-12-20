# Compatibility test report

This report covers firmware, package handling and network behavior in v1.0.0. See [system requirements](../compatibility.md) to choose a kit and the [pre-installation checklist](../start/preflight.md) to check your network.

## Firmware and packages

Each stock image ran in a separate x86_64 virtual machine with 512 MiB of RAM. The public release shipped the core and LuCI at `1.0.0-r1`.

| Firmware | Kernel | Format | Installation |
| --- | --- | --- | --- |
| OpenWrt 25.12.7 | 6.12.122 | APK | Signed kit. Stock LuCI rejected the unfamiliar key. |
| ImmortalWrt 25.12.2 | 6.12.103 | APK | Signed kit |
| OpenWrt 24.10.8 | 6.6.144 | IPK | Signed kit and stock LuCI package upload |
| ImmortalWrt 24.10.7 | 6.6.159 | IPK | Signed kit |

All four systems covered standalone core operation, paired installation, API and version detection, TCP handshake measurement, port allocation, restart, upgrade, downgrade and removal. Network checks covered router-originated and forwarded connections, ordinary fallback and traffic outside the configured targets.

## Methods and data

An isolated network assigned a fast or slow delay class according to source port parity. Real TCP connections tested how the allocator handled distinct classes. The results cannot predict gains on an ISP path.

| Check | Result |
| --- | --- |
| Initial exploration | 96 valid samples on each system |
| Matching new connections after warm-up | 196 across all four systems |
| Preferred allocations | 130, all in the faster class |
| Ordinary fallbacks | 66 after the small pool ran out |
| Stream continuity | 8 long-lived connections kept exchanging data through service restart, paired upgrade, downgrade and removal |

The hit rate includes ordinary fallbacks in the denominator. The preferred-port retest pass rate requires separate counts of repeat measurements on the same ports.

## Upgrades and rollback

A lower internal revision exercised package downgrades and the write guard for mismatched versions. Both 25.12 systems also ran an in-place upgrade and rollback using the original signed core `0.2.0-r1` and LuCI `0.2.0-r7` packages under the same package names. These checks used synthetic targets and site files.

- UCI settings, resolver configuration, port exclusions, history, saved configuration versions and system trust stores survived.
- Editing the port of an inherited domain target preserved its fixed-address policy.
- Another 4 long-lived connections kept exchanging data throughout. A restarted core rebuilds its pool, so new connections during warm-up may use ordinary ports.

Both OpenWrt releases also covered native LuCI navigation, switching between views, existing preference and draft keys, applying changes and read-only access. The original dashboard uses Simplified Chinese. The separate [bilingual dashboard update](../download.md#panel-update) keeps the original core. See [upgrade and rollback](../start/upgrade.md) for versions and procedures.

## Failure cases and operating conditions

- **Signature checks.** Stock LuCI on OpenWrt 25.12.7 rejected the project's APK key. The signed kit uses a temporary key directory for each invocation and preserves the system trust store.
- **Memory pressure.** On a 256 MiB OpenWrt guest, probes slowed down. Added memory pressure triggered a hard pause. Available memory still fell short of the recovery threshold after the extra load ended. Below 256 MiB available triggers a warning, and below 128 MiB triggers a hard pause. Three consecutive warnings reduce the rate. Each recovery step takes 5 healthy minutes.
- **Address changes and protection.** On OpenWrt 25.12.7, an earlier candidate with the same routing and protection logic also covered a static gateway, DHCP address changes, PPPoE against a test concentrator and load protection.
- **Storage.** With dependencies present, the two packages added about 10 MiB to the root filesystem. Service and traffic history and port history are each capped at 64 MiB. Writes pause when they would leave less than 16 MiB free.

Retention targets are 7 days for resource and individual port records, 30 days for interval data and port summaries, and 90 days for daily totals and events. The service removes older files first when a store fills up. A restart can lose unflushed records from the current hour in runtime storage.

## Scope of the evidence

Candidates for `aarch64_generic`, `aarch64_cortex-a53`, `aarch64_cortex-a72` and `aarch64_cortex-a76` each ran in QEMU on all four firmware versions above. There are no published kits, physical board results or performance conclusions for these variants.

“Verified” applies only to the combinations and checks listed here. “Build only” confirms package creation. “Community report” records a user observation. “Unverified” means there is no matching evidence. Other patches, vendor forks, hardware offload and specific physical devices need separate checks.
