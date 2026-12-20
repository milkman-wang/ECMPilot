#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
set -eu
umask 077
root=$(cd "$(dirname "$0")/.." && pwd -P)
mkdir -m 700 "$1"
dir=$(cd "$1" && pwd -P)
case "$dir/" in "$root/"*) echo "Use a key directory outside this checkout." >&2; exit 1;; esac
openssl genrsa -traditional -out "$dir/release.rsa" 3072
openssl rsa -in "$dir/release.rsa" -pubout -out "$dir/ecmpilot.rsa.pub"
usign -G -s "$dir/release.sec" -p "$dir/ecmpilot.pub" -c "ECMPilot distribution"
usign -F -p "$dir/ecmpilot.pub"
