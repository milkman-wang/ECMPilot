#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
# Verify the archive and the release key fingerprint before running this script.
set -eu
cd "$(dirname "$0")"
mode=${1:-verify}
case "$mode" in verify|core|install) ;; *) echo "Usage: sh install.sh [verify|core|install]" >&2; exit 2;; esac
usign -V -p ecmpilot.pub -m SHA256SUMS -x SHA256SUMS.sig
sha256sum -c SHA256SUMS
. /etc/openwrt_release
[ "$DISTRIB_ARCH" = "@ARCH@" ] || { echo "Wrong package architecture: $DISTRIB_ARCH" >&2; exit 1; }
case "$DISTRIB_RELEASE" in
    25.12.*)
        keys=$(mktemp -d)
        trap 'rm -f "$keys/ecmpilot.rsa.pub"; rmdir "$keys"' EXIT
        cp ecmpilot.rsa.pub "$keys/"
        offline_apk() {
            apk --no-network --repositories-file /dev/null --keys-dir "$keys" "$@"
        }
        set -- ./ecmp-optimizer-@VERSION@-@ARCH@.apk
        [ "$mode" = core ] || set -- "$@" ./luci-app-ecmp-optimizer-@VERSION@-@ARCH@.apk
        offline_apk verify "$@"
        [ "$mode" != verify ] || exit 0
        offline_apk add --simulate "$@"
        offline_apk add "$@"
        ;;
    24.10.*)
        set -- ./ecmp-optimizer_@VERSION@_@ARCH@.ipk
        [ "$mode" = core ] || set -- "$@" ./luci-app-ecmp-optimizer_@VERSION@_@ARCH@.ipk
        [ "$mode" != verify ] || exit 0
        opkg --noaction install "$@"
        opkg install "$@"
        ;;
    *) echo "Unsupported release: $DISTRIB_RELEASE" >&2; exit 1;;
esac
