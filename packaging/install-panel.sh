#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
# Verify the signed outer archive before using this installer.
set -eu
cd "$(dirname "$0")"
mode=${1:-verify}
case "$mode" in
    verify|update|rollback) ;;
    *) echo "Usage: sh install-panel.sh [verify|update|rollback]" >&2; exit 2 ;;
esac
usign -V -p ecmpilot.pub -m SHA256SUMS -x SHA256SUMS.sig
sha256sum -c SHA256SUMS
. /etc/openwrt_release
[ "$DISTRIB_ARCH" = "@ARCH@" ] || { echo "Wrong architecture" >&2; exit 1; }
core='@CORE@'
panel='@PANEL@'
from=$core
to=$panel
if [ "$mode" = rollback ]; then
    from=$panel
    to=$core
fi

# The kit contains the matching, already released original panel for an offline rollback.
case "$DISTRIB_RELEASE" in
    25.12.*)
        installed() {
            awk -v pkg="$1" '$0=="P:" pkg {found=1} /^V:/ && found {print substr($0,3);exit} !NF {found=0}' /lib/apk/db/installed
        }
        ;;
    24.10.*)
        installed() {
            opkg status "$1" | awk '/^Status:/ && $NF == "installed" {ok=1} /^Version:/ {v=$2} END {if(ok) print v}'
        }
        ;;
    *) echo "Unsupported firmware" >&2; exit 1 ;;
esac
[ "$(installed ecmp-optimizer)" = "$core" ] || { echo "Requires ecmp-optimizer $core" >&2; exit 1; }
[ "$(installed luci-app-ecmp-optimizer)" = "$from" ] || { echo "Expected LuCI $from" >&2; exit 1; }

case "$DISTRIB_RELEASE" in
    25.12.*)
        keys=$(mktemp -d)
        trap 'rm -f "$keys/ecmpilot.rsa.pub"; rmdir "$keys"' EXIT
        if [ "$mode" = rollback ]; then
            cp rollback.rsa.pub "$keys/ecmpilot.rsa.pub"
        else
            cp ecmpilot.rsa.pub "$keys/"
        fi
        offline_apk() {
            apk --no-network --repositories-file /dev/null --keys-dir "$keys" "$@"
        }
        file="./luci-app-ecmp-optimizer-$to-@ARCH@.apk"
        offline_apk verify "$file"
        [ "$mode" != verify ] || exit 0
        offline_apk add --simulate "$file"
        offline_apk add "$file"
        ;;
    24.10.*)
        file="./luci-app-ecmp-optimizer_${to}_@ARCH@.ipk"
        set -- --noaction
        [ "$mode" != rollback ] || set -- "$@" --force-downgrade
        opkg "$@" install "$file"
        [ "$mode" != verify ] || exit 0
        shift
        opkg "$@" install "$file"
        ;;
esac
[ "$(installed ecmp-optimizer)" = "$core" ]
[ "$(installed luci-app-ecmp-optimizer)" = "$to" ]
