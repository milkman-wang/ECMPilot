# SPDX-License-Identifier: GPL-3.0-only
"""Choose all router jobs or rerun failed cases after a fixture change."""
import json
import os
import re
import subprocess

ARM = [{"system": s, "arch": "aarch64_" + a}
       for s in ("ow24", "ow25", "iw24", "iw25")
       for a in ("generic", "cortex-a53", "cortex-a72", "cortex-a76")]
X86 = [{"ram": r, "version": "25.12.7", "mode": "memory"} for r in (256, 384, 512, 1024)]
X86 += [{"ram": 1024, "version": v, "mode": mode}
        for mode in ("upgrade", "rollback")
        for v in ("25.12.7", "24.10.8", "24.10.7", "25.12.2")]


def main():
    branch = os.environ["GITHUB_REF_NAME"]
    arm, x86 = ARM, X86
    retry = re.fullmatch(r"codex/verified-retry-(\d+)", branch)
    if retry:
        repo = os.environ["GITHUB_REPOSITORY"]
        jobs = json.loads(subprocess.check_output([
            "gh", "api", f"repos/{repo}/actions/runs/{retry[1]}/jobs?per_page=100",
        ]))["jobs"]
        failures = {j["name"] for j in jobs if j["conclusion"] in ("failure", "timed_out", "cancelled")}
        # Match only our fixed cases. Never pass previous job text to a shell.
        arm = [c for c in arm if "arm64 ({system}, {arch})".format(**c) in failures]
        x86 = [c for c in x86 if "x86-router ({ram}, {version}, {mode})".format(**c) in failures]
    elif branch.startswith("codex/verified-cases-"):
        # Select individual fixtures without repeating successful guest runs.
        wanted = set(branch.removeprefix("codex/verified-cases-").split("-"))
        arm_cases = {c["system"] + c["arch"].rsplit("-", 1)[-1].removeprefix("aarch64_"): c for c in arm}
        x86_cases = {("m" + str(c["ram"]) if c["mode"] == "memory"
                      else c["mode"][0] + c["version"].replace(".", "")): c for c in x86}
        if wanted - (arm_cases.keys() | x86_cases.keys()):
            raise SystemExit("Unknown router case")
        arm = [c for code, c in arm_cases.items() if code in wanted]
        x86 = [c for code, c in x86_cases.items() if code in wanted]
    elif branch.startswith("codex/verified-arm-"):
        x86 = []
    elif branch.startswith("codex/verified-memory-"):
        arm = []
    if not (arm or x86):
        raise SystemExit("No matching router jobs")

    with open(os.environ["GITHUB_OUTPUT"], "a") as out:
        for name, cases in (("arm", arm), ("x86", x86)):
            if cases:
                print(name + "=" + json.dumps({"include": cases}), file=out)


if __name__ == "__main__":
    main()
