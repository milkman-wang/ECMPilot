# Download ECMPilot

The signed kits support **x86_64 routers running OpenWrt or ImmortalWrt 24.10 or 25.12**. The router must control the outgoing source port for matching new IPv4 TCP connections. The service needs a verifiable public IPv4 address, a stable TCP port and permission for periodic short connections.

A public IPv4 address on the WAN is ideal. Behind CGNAT, a routed modem or additional NAT layers, verify that port mappings stay consistent. If faster ports do not stay faster on retest, selection may offer no benefit.

[Check fit](guide/fit.md) · [Pre-installation checklist](start/preflight.md) · [Tested versions](compatibility.md)

## New installation

**v1.0.0** includes the core and both LuCI views. Both packages are at `1.0.0-r1`. Use the same kit for a core-only installation. [Installation guide](install.md)

<!-- interactive -->

<a id="panel-update"></a>

## LuCI update only

**1.0.0-r2** adds English and Chinese help to both dashboards. The core and LuCI must **both** be installed at `1.0.0-r1` before updating. The installer updates only LuCI. Save drafts and keep a separate management connection open because reloading rpcd may sign you out. [Update and rollback](start/upgrade.md)

<!-- panel -->

## Verify the publisher

Use a separate directory for each release. Download the archive, `SHA256SUMS`, `SHA256SUMS.sig` and `ecmpilot.pub` from the same release. Authenticate the release through a trusted channel and compare the output of `sha256sum ecmpilot.pub` with the fingerprint below.

| Release and verification files | Public key SHA-256 |
| --- | --- |
| [Full kit v1.0.0](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) | `a3424eb46d8b6726abeee7c79cf1158807729b2d09e1dcab9bc6f26b0336700e` |
| [LuCI update 1.0.0-r2](https://github.com/nxtrace/ECMPilot/releases/tag/luci-v1.0.0-r2) | `cb749f79d16a702925dc2a7f47d1ea576309d4c8c80638bf44d3b386bb873937` |

The kits use different keys. Follow the matching guide to verify the signature and archive before unpacking. Stop if any check fails.

## Other downloads

- [Bilingual offline manual](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip) · [SHA-256](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip.sha256). Unpack and open `index.html`.
- [Disabled configuration examples](configuration.md) · [JSON schemas](reference/versions.md)
- [AI reference packs](development/ai.md) · [Field measurements](results.md) · [Source and release history](development/changes.md)
