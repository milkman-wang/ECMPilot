#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
set -eu
test "$(pwd)" = /root/ci
test -b /dev/vdc
test -z "$(ip route show default)"
for dev in /sys/class/net/*; do test ! -e "$dev/device"; done
. ./case
. /etc/openwrt_release
test "$DISTRIB_ID" = "$distribution"
test "$DISTRIB_ARCH" = x86_64
test "$DISTRIB_TARGET" = x86/64
test "$(uname -m)" = x86_64
test "$(uname -r)" = "$kernel"
test "$DISTRIB_RELEASE" = "$firmware"

dependencies() {
    echo "$DISTRIB_ID $DISTRIB_RELEASE $DISTRIB_TARGET $DISTRIB_ARCH $(uname -r)" > evidence/system.txt
    if [ "$package_format" = apk ]; then
        : > repos
        for index in "$PWD"/feed/*/packages.adb; do
            apk --no-network --repositories-file /dev/null verify "$index"
            echo "$index" >> repos
        done
        apk --no-network --repositories-file "$PWD/repos" add conntrack ip-full kmod-veth kmod-netem kmod-sched-prio tc-tiny
    else
        for dir in feed/*; do
            gzip -dc "$dir/Packages.gz" > "$dir/Packages"
            usign -V -P /etc/opkg/keys -m "$dir/Packages" -x "$dir/Packages.sig"
            for file in "$dir"/*.ipk; do
                digest=$(sha256sum "$file" | cut -d ' ' -f 1)
                filename=${file##*/}
                awk -v want="$filename" -v hash="$digest" '
                    /^Package: /   { name = $2; file = ""; sum = "" }
                    /^Filename: /  { file = $2 }
                    /^SHA256sum: / { sum = $2 }
                    file == want && sum == hash && index(file, name "_") == 1 { found = 1 }
                    END { exit !found }
                ' "$dir/Packages" || { echo "Unsigned filename or digest: $filename $digest"; exit 1; }
                echo "Index verified: $filename $digest"
            done
        done
        opkg install "$PWD"/feed/*/*.ipk
    fi
    conntrack -V
    command -v jsonfilter
    ucode -e 'require("ubus"); require("uloop"); require("fs");'
    test -r /proc/net/nf_conntrack
}

old_pair() {
    # The outer kit is pinned by its release SHA-256 on the host.
    tar xzf ECMPilot-v1.0.0-x86_64.tar.gz
    sh ECMPilot-1.0.0-x86_64/install.sh install
    if [ "$package_format" = apk ]; then
        tar xzf ECMPilot-LuCI-v1.0.0-r2-x86_64.tar.gz
        sh ECMPilot-LuCI-v1.0.0-r2-x86_64/install-panel.sh update
    fi
}

install_pair() {
    if [ "$1" = rollback ]; then
        tar xzf ECMPilot-v1.0.0-x86_64.tar.gz
        cd ECMPilot-1.0.0-x86_64
    else
        cd new
    fi
    usign -V -p ecmpilot.pub -m SHA256SUMS -x SHA256SUMS.sig
    sha256sum -c SHA256SUMS
    if [ "$package_format" = apk ]; then
        mkdir keys
        cp ecmpilot.rsa.pub keys/
        offline_apk() { apk --no-network --repositories-file /dev/null --keys-dir "$PWD/keys" "$@"; }
        offline_apk verify ./*.apk
        offline_apk add --simulate ./*.apk
        offline_apk add ./*.apk
    else
        if [ "$1" = rollback ]; then set -- --force-downgrade; else set --; fi
        opkg "$@" --noaction install ./*.ipk
        opkg "$@" install ./*.ipk
    fi
}

case "$1" in
    deps) dependencies ;;
    old) old_pair ;;
    new|rollback) install_pair "$1" ;;
    *) exit 2 ;;
esac
