#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-only
"""Run one x86_64 router case. Only the Actions host fetches the pinned inputs."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import selectors
import shutil
import subprocess
import tarfile
import tempfile
import time
import zlib

from report import summarize

HERE = Path(__file__).resolve().parent
IMAGES = json.loads((HERE / "openwrt.json").read_text())
OLD = {
    "v1.0.0": ("ECMPilot-v1.0.0-x86_64.tar.gz", "e9939759275751fc29a0d77a2eeffad4fbdd0ebe61ef72a3dbfcd185dd13085b"),
    "luci-v1.0.0-r2": ("ECMPilot-LuCI-v1.0.0-r2-x86_64.tar.gz", "82132f6e206ae3dc59a1dd17678b239c3009292b717bdf4afcc160a280b1cd47"),
}


def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def fetch(item):
    url, dest, digest = item
    dest.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([
        "curl", "-q", "--fail", "--silent", "--show-error", "--location", "--retry", "3",
        "--proto", "=https", "--proto-redir", "=https", "--connect-timeout", "15",
        "--max-time", "100", "--output", dest, url,
    ], check=True)
    # OpenWrt can rebuild an IPK in a rolling userspace feed without
    # renaming it. setup.sh checks the signed current filename/hash pair.
    rebuilt_ipk = dest.suffix == ".ipk" and dest.parent.name in ("base", "extra")
    if digest and sha(dest) != digest and not rebuilt_ipk:
        raise ValueError(f"Unexpected SHA-256 for {dest.name}")


def prepare(args, work):
    payload = work / "payload"
    payload.mkdir()
    image = IMAGES[args.version]
    distro = image["distribution"]
    vendor = distro.lower()
    base = f"https://downloads.{vendor}.org/releases/{args.version}/"
    file = f"{vendor}-{args.version}-x86-64-generic-ext4-combined.img.gz"
    downloads = [(base + "targets/x86/64/" + file, work / file, image["image"])]
    apk = args.version.startswith("25.")
    for section, feed in image["feeds"].items():
        folder = payload / "feed" / section
        for name, digest in feed["files"].items():
            downloads.append((base + feed["path"] + name, folder / name, digest))
        # Rolling indexes must verify against the keys in the pinned guest.
        for name in (["packages.adb"] if apk else ["Packages.gz", "Packages.sig"]):
            downloads.append((base + feed["path"] + name, folder / name, None))
    if args.upgrade or args.rollback:
        for tag, (name, digest) in OLD.items():
            if (args.rollback or not apk) and tag.startswith("luci-"):
                continue
            url = f"https://github.com/nxtrace/ECMPilot/releases/download/{tag}/{name}"
            downloads.append((url, payload / name, digest))
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(fetch, downloads))

    disk = work / "router.img"
    # 24.10 has additional fwtool metadata following the gzip stream.
    disk.write_bytes(zlib.decompress((work / file).read_bytes(), 31))
    if sha(disk) != image["disk"]:
        raise ValueError(f"Unexpected {distro} system image")

    pair = payload / "new"
    pair.mkdir()
    version = (HERE.parents[2] / "VERSION").read_text().strip() + "-r1"
    if not re.fullmatch(r"\d+\.\d+\.\d+-r1", version):
        raise ValueError("Invalid package version")
    packages = ["ecmp-optimizer", "luci-app-ecmp-optimizer"]
    allow = {"ecmpilot.pub", "ecmpilot.rsa.pub"}
    for name in packages:
        allow.update({f"{name}-{version}-x86_64.apk", f"{name}_{version}_x86_64.ipk"})
    manifest = (args.packages / "SHA256SUMS").read_text().splitlines()
    listed = {line.split()[1] for line in manifest}
    needed = {n for n in allow if n.endswith(".apk" if apk else ".ipk")}
    if not needed <= listed or not listed <= allow or not {"ecmpilot.pub", "ecmpilot.rsa.pub"} <= listed:
        raise ValueError("Expected the signed binary output of tools/build.py")
    for name in sorted(listed | {"SHA256SUMS", "SHA256SUMS.sig"}):
        src = args.packages / name
        if src.is_symlink() or not src.is_file():
            raise ValueError(f"Invalid package input {name}")
        shutil.copyfile(src, pair / name)
    for name in ("guest.sh", "setup.sh", "topology.sh"):
        shutil.copyfile(HERE / name, payload / name)
    (payload / "case").write_text(
        f"distribution={distro}\nkernel={image['kernel']}\npackage_format={'apk' if apk else 'ipk'}\n"
        f"firmware={args.version}\nram={args.ram}\nversion={version}\n"
        f"upgrade={int(args.upgrade)}\nrollback={int(args.rollback)}\n"
    )
    env = dict(os.environ, CGO_ENABLED="0", GOOS="linux", GOARCH="amd64", GOAMD64="v1",
               GOWORK="off", GOTOOLCHAIN="local", GOPROXY="off", GOFLAGS="")
    subprocess.run(["go", "build", "-trimpath", "-buildvcs=false", "-ldflags=-s -w",
                    "-o", payload / "fixture", "fixture.go"], cwd=HERE, env=env, check=True)
    hashes = {p.relative_to(payload).as_posix(): sha(p) for p in sorted(payload.rglob("*")) if p.is_file()}
    (payload / "checksums").write_text("".join(f"{value}  {key}\n" for key, value in hashes.items()))
    with tarfile.open(work / "input.tar", "w", format=tarfile.USTAR_FORMAT) as archive:
        for path in sorted(payload.rglob("*")):
            archive.add(path, arcname=path.relative_to(payload).as_posix(), recursive=False)
    with (work / "results.img").open("wb") as f:
        f.truncate(24 << 20)
    rebuilt = {path.name: {"baseline": expected, "download": sha(path)}
               for _, path, expected in downloads if path.suffix == ".ipk" and sha(path) != expected}
    evidence = {"url": downloads[0][0], "image": image["image"], "disk": sha(disk),
                "payload": hashes, "rebuilt_ipks": rebuilt}
    (args.output / "inputs.json").write_text(json.dumps(evidence, indent=2) + "\n")


def export(work, output):
    with tarfile.open(work / "results.img", "r:") as archive:
        for item in archive:
            if item.isdir() and item.name in (".", "./"):
                continue
            name = item.name.removeprefix("./")
            if not item.isfile() or not re.fullmatch(r"[A-Za-z0-9_-]+\.(jsonl?|log|txt)", name):
                raise ValueError("Unexpected guest evidence entry")
            with (output / name).open("xb") as f:
                shutil.copyfileobj(archive.extractfile(item), f)


def send_line(vm, sel, log, line):
    # Module loading can drop serial input. Never execute a partial command.
    for attempt in range(3):
        if attempt:
            vm.stdin.write(b"\x15")  # discard the unsubmitted line
            vm.stdin.flush()
            time.sleep(0.2)
        for char in line:
            vm.stdin.write(bytes([char]))
            vm.stdin.flush()
            time.sleep(0.025)
        echoed = b""
        deadline = time.monotonic() + 3
        while time.monotonic() < deadline:
            if not sel.select(0.25):
                continue
            data = os.read(vm.stdout.fileno(), 16384)
            if not data:
                raise RuntimeError("QEMU exited before the console was ready")
            log.write(data)
            log.flush()
            echoed = (echoed + data)[-8192:]
            if echoed.endswith(line):
                vm.stdin.write(b"\r")
                vm.stdin.flush()
                return
    raise RuntimeError("Serial command echo mismatch")


def boot(args, work):
    kvm = os.access("/dev/kvm", os.R_OK | os.W_OK)
    accel, cpu = ("kvm", "host") if kvm else ("tcg", "max")
    cmd = [
        "qemu-system-x86_64", "-machine", f"pc,accel={accel}", "-cpu", cpu,
        "-m", str(args.ram), "-smp", "2", "-nodefaults", "-no-reboot",
        "-display", "none", "-monitor", "none", "-serial", "stdio", "-nic", "none",
        "-drive", "if=virtio,format=raw,file=router.img,snapshot=on",
        "-drive", "if=virtio,format=raw,file=input.tar,readonly=on",
        "-drive", "if=virtio,format=raw,file=results.img",
    ]
    (args.output / "qemu.json").write_text(json.dumps(cmd, indent=2) + "\n")
    distro = IMAGES[args.version]["distribution"]
    # procd may start askconsole before the hostname is set. setup.sh
    # checks the actual distro, kernel, release and package architecture.
    prompt = re.compile(rb"root@(?:\(none\)|OpenWrt|ImmortalWrt):[^#\r\n]*#")
    print(f"{distro} {args.version} {args.ram} MiB, {accel}, no NIC", flush=True)
    start = time.monotonic()
    end = start + (360 if args.rollback else 1050 if args.upgrade else 1730)
    env = {"PATH": os.environ["PATH"], "HOME": str(work), "TMPDIR": str(work), "LC_ALL": "C"}
    with (args.output / "serial.log").open("wb") as log, selectors.DefaultSelector() as sel:
        vm = subprocess.Popen(cmd, cwd=work, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                              stderr=subprocess.STDOUT, env=env)
        try:
            sel.register(vm.stdout, selectors.EVENT_READ)
            buf, phase = b"", 0
            enter_retries = 2
            while True:
                if time.monotonic() > (end if phase == 3 else start + 150):
                    raise TimeoutError(f"Guest timeout, console phase {phase}")
                if not sel.select(5):
                    # askconsole can miss the first Enter while loading modules.
                    # Only retry before any shell command has been sent.
                    if phase == 1 and enter_retries:
                        vm.stdin.write(b"\r")
                        vm.stdin.flush()
                        enter_retries -= 1
                    continue
                data = os.read(vm.stdout.fileno(), 16384)
                if not data:
                    break
                log.write(data)
                log.flush()
                buf = (buf + data)[-8192:]
                if phase == 0 and b"Please press Enter to activate this console" in buf:
                    vm.stdin.write(b"\r")
                    vm.stdin.flush()
                    phase, buf = 1, b""
                if phase == 1 and prompt.search(buf):
                    # Wait on the host, before typing anything into the guest.
                    time.sleep(8)
                    send_line(vm, sel, log, b"umask 077; mkdir /root/ci && cd /root/ci")
                    time.sleep(0.5)
                    send_line(vm, sel, log, b"tar xf /dev/vdb && sh guest.sh; sync; poweroff")
                    phase, buf = 2, b""
                if phase == 2 and b"CI_STAGE boot" in buf:
                    phase = 3
                if b"CI_STAGE " in buf:
                    for text in re.findall(rb"CI_STAGE ([a-z0-9_-]+)\r?\n", buf):
                        print("Guest:", text.decode(), flush=True)
                    buf = buf[buf.rfind(b"\n")+1:]
            if vm.wait(timeout=10) or phase != 3:
                raise RuntimeError("Unexpected QEMU exit")
        finally:
            if vm.poll() is None:
                vm.terminate()
                try:
                    vm.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    vm.kill()
                    vm.wait()
    export(work, args.output)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--version", choices=IMAGES, default="25.12.7")
    parser.add_argument("--ram", type=int, required=True, choices=(256, 384, 512, 1024))
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--upgrade", action="store_true")
    mode.add_argument("--rollback", action="store_true")
    parser.add_argument("--packages", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if (os.environ.get("GITHUB_ACTIONS") != "true" or os.environ.get("RUNNER_OS") != "Linux"
            or os.environ.get("RUNNER_ARCH") != "X64" or os.geteuid() == 0):
        parser.error("Use a non-root x64 Linux GitHub Actions runner")
    if args.upgrade or args.rollback:
        if args.ram != 1024:
            parser.error("Upgrades and rollbacks require 1024 MiB")
    elif args.version != "25.12.7":
        parser.error("Memory checks require OpenWrt 25.12.7")
    os.umask(0o077)
    args.output.mkdir(parents=True, exist_ok=True)
    if any(args.output.iterdir()):
        parser.error("Use an empty evidence directory")
    image = IMAGES[args.version]
    result = {"passed": False, "upgrade": args.upgrade, "rollback": args.rollback,
              "nominal_mib": args.ram, "openwrt": args.version,
              "distribution": image["distribution"], "version": args.version, "kernel": image["kernel"],
              "arch": "x86_64"}
    try:
        with tempfile.TemporaryDirectory(prefix="ecmpilot-") as tmp:
            work = Path(tmp)
            prepare(args, work)
            boot(args, work)
        summarize(args.output, result)
        result["passed"] = True
    except Exception as exc:
        result["error"] = str(exc)
        raise
    finally:
        text = json.dumps(result, indent=2)
        (args.output / "result.json").write_text(text + "\n")
        print(text)


if __name__ == "__main__":
    main()
