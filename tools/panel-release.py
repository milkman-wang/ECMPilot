#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Build the standalone panel update for the existing x86_64 v1.0.0 kit."""
import argparse
import hashlib
import json
import shutil
import tempfile
from pathlib import Path

from build import ROOT, PANEL, apk, checksums, ipk, payload, run, tar_gz
from release import sources


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--keys", type=Path, required=True)
    parser.add_argument("--original", type=Path, required=True)
    parser.add_argument("--npm-cache", type=Path)
    args = parser.parse_args()
    keys, old, out = args.keys.resolve(), args.original.resolve(), args.out.resolve()
    if keys.is_relative_to(ROOT):
        parser.error("Keep signing keys outside the source tree")
    out.mkdir(parents=True, exist_ok=True)
    if any(out.iterdir()):
        parser.error("Release output must be empty")
    release = json.loads((ROOT / "docs/public/releases.json").read_text())
    if release["tag"] != "v1.0.0" or (ROOT / "VERSION").read_text().strip() != "1.0.0":
        parser.error("This panel targets the original v1.0.0 core only")
    hashes = {v["name"]: v["sha256"] for v in release["assets"]}
    arch, core, panel = "x86_64", "1.0.0-r1", "1.0.0-r2"
    prefix = f"ECMPilot-LuCI-v{panel}"
    with tempfile.TemporaryDirectory() as tmp:
        stage, kit = Path(tmp) / "payload", Path(tmp) / "kit"
        kit.mkdir()
        # The RPC build must check the installed core, not its own package revision.
        payload(stage, PANEL, core, arch)
        ipk(stage, PANEL, panel, arch, kit, require_core=core)
        apk(stage, PANEL, panel, arch, kit, keys, require_core=core)
        for file in kit.iterdir():
            shutil.copyfile(file, out / file.name)
        for name in [f"{PANEL}-{core}-{arch}.apk", f"{PANEL}_{core}_{arch}.ipk", "ecmpilot.rsa.pub"]:
            original = (old / name).read_bytes()
            if hashlib.sha256(original).hexdigest() != hashes[name]:
                raise SystemExit("Original asset mismatch: " + name)
            # Preserve both key basenames for apk, without changing the system keyring.
            dest = "rollback.rsa.pub" if name == "ecmpilot.rsa.pub" else name
            (kit / dest).write_bytes(original)
        script = (ROOT / "packaging/install-panel.sh").read_text()
        for field, value in [("CORE", core), ("PANEL", panel), ("ARCH", arch)]:
            script = script.replace("@" + field + "@", value)
        (kit / "install-panel.sh").write_text(script)
        checksums(kit, keys)
        run("sha256sum", "-c", "SHA256SUMS", cwd=kit)
        with tempfile.TemporaryDirectory() as trust:
            for revision, key in [(core, "rollback.rsa.pub"), (panel, "ecmpilot.rsa.pub")]:
                shutil.copyfile(kit / key, Path(trust) / "ecmpilot.rsa.pub")
                run("apk", "--no-network", "--repositories-file", "/dev/null", "--keys-dir", trust,
                    "verify", kit / f"{PANEL}-{revision}-{arch}.apk")
        manifest = [(prefix + "-" + arch + "/" + f.name, 0o755 if f.suffix == ".sh" else 0o644, f.read_bytes())
                    for f in sorted(kit.iterdir())]
        (out / f"{prefix}-{arch}.tar.gz").write_bytes(tar_gz(manifest))
    (out / f"{prefix}-source.tar.gz").write_bytes(sources("LuCI-v" + panel, args.npm_cache))
    fingerprint = hashlib.sha256((keys / "ecmpilot.pub").read_bytes()).hexdigest()
    notes = (ROOT / "packaging/panel-release.md").read_text().replace("@KEY_SHA256@", fingerprint)
    (out / "RELEASE.md").write_text(notes)
    checksums(out, keys)


if __name__ == "__main__":
    main()
