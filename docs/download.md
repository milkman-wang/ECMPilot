# Download ECMPilot

The signed x86_64 kit covers OpenWrt and ImmortalWrt 25.12 and 24.10. Check the [tested patch levels](compatibility.md) and `DISTRIB_ARCH` on the router before downloading.

<!-- interactive -->

## Verify the publisher

Use the [v1.0.0 release notes](https://github.com/nxtrace/ECMPilot/releases/tag/v1.0.0) to check the SHA-256 fingerprint of `ecmpilot.pub` against a source you trust.

```text
a3424eb46d8b6726abeee7c79cf1158807729b2d09e1dcab9bc6f26b0336700e
```

Keep `SHA256SUMS`, `SHA256SUMS.sig`, `ecmpilot.pub` and the archive together. The [installation guide](install.md) verifies the signature and the matching archive entry before extraction. Keep the previous packages and keys for [rollback](start/upgrade.md).

## Other downloads

- [Manual with both languages](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip) · [SHA-256](https://ecmpilot.nxtrace.org/ECMPilot-handbook.zip.sha256) — unpack on your computer and open `index.html`. The manual has no executable scripts. Its checksum covers the document build, separate from the signed firmware packages.
- [Disabled configuration examples](configuration.md) and [schemas](reference/versions.md).
- [Reference packs](development/ai.md) and the [measurement data](results.md).
- [Source archive and changelog](development/changes.md). The candidate LuCI language and help features shown in the guide are separate from the original v1.0.0 kit.
