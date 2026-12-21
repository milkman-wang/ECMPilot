# Download ECMPilot

Choose the signed kit for OpenWrt or ImmortalWrt 24.10 or 25.12. **x86_64** is supported. **ARM64** kits are experimental and tested in QEMU only. Check `DISTRIB_ARCH` in `/etc/openwrt_release`.

The router must control the source port of new IPv4 TCP connections. Verify the mapping behind another NAT. Use a stable TCP service that allows probes. [Memory guide](compatibility.md#memory-tiers) · 256 MiB for light use, 384 MiB for a few targets, 512 MiB recommended, 1 GiB for more headroom.

[Check fit](guide/fit.md) · [Pre-installation checklist](start/preflight.md) · [Tested versions](compatibility.md)

## New installation

**v1.0.1** includes the core and both LuCI views. Both packages are at `1.0.1-r1`. Use the same kit for a core-only installation. [Installation guide](install.md)

<!-- interactive -->

<a id="panel-update"></a>

## LuCI only for v1.0.0 · x86_64

**1.0.0-r2** adds English and Chinese help to both dashboards. The core and LuCI must **both** be installed at `1.0.0-r1` before updating. The installer updates only LuCI. Save drafts and keep a separate management connection open because reloading rpcd may sign you out. [Update and rollback](start/upgrade.md)

<!-- panel -->

## Verify the publisher

Save each release in a separate directory. Download the archive, `SHA256SUMS`, `SHA256SUMS.sig` and `ecmpilot.pub` together. Authenticate the release page through a trusted channel. Compare `sha256sum ecmpilot.pub` with the fingerprint in the [v1.0.1 release notes](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.1) or the corresponding row below.

| Release and verification files | Public key SHA-256 |
| --- | --- |
| [Full kit v1.0.1](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.1) | `23294e9c4ce68b58e33b48c12fed829006b361454f952a358b3da7f253ec9570` |
| [Full kit v1.0.0](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) | `a3424eb46d8b6726abeee7c79cf1158807729b2d09e1dcab9bc6f26b0336700e` |
| [LuCI update 1.0.0-r2](https://github.com/nxtrace/ECMPilot/releases/tag/luci-v1.0.0-r2) | `cb749f79d16a702925dc2a7f47d1ea576309d4c8c80638bf44d3b386bb873937` |

The kits use different keys. Follow the matching guide to verify the signature and archive before unpacking. Stop if any check fails.

## Other downloads

- [Bilingual offline manual](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip) · [SHA-256](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip.sha256). Unpack and open `index.html`.
- [Disabled configuration examples](configuration.md) · [JSON schemas](reference/versions.md)
- [AI reference packs](development/ai.md) · [Field measurements](results.md) · [Source and release history](development/changes.md)
