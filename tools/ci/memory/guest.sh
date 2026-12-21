#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
set -eu
umask 077
test "$(pwd)" = /root/ci
test -b /dev/vdc
test -r /etc/openwrt_release
for dev in /sys/class/net/*; do test ! -e "$dev/device"; done
mkdir evidence
exec 3>&1
exec >> evidence/guest.log 2>&1
finish() {
    rc=$1
    trap - EXIT
    set +e
    touch release
    echo "$rc" > evidence/exit.txt
    dmesg | grep -iE 'out of memory|oom-kill|killed process' > evidence/oom.log
    logread | grep -E 'ecmp-optimizer|rpcd|ucode|nft' | tail -60 > evidence/service.log
    echo "CI_STAGE exporting" >&3
    tar cf - -C evidence . | dd of=/dev/vdc bs=65536
    sync
    exit "$rc"
}
trap 'finish "$?"' EXIT
stage() { echo "CI_STAGE $1" >&3; echo "$(date +%s) $1"; }
stage boot
sha256sum -c checksums
. ./case
chmod 700 fixture
export GOMAXPROCS=1
for i in $(seq 1 60); do
    if ubus list | grep -qx network && nft list table inet fw4 >/dev/null 2>&1; then break; fi
    sleep 1
done
nft list table inet fw4 >/dev/null
test -z "$(ip route show default)"
test ! -e /etc/config/ecmp_optimizer
test -x /www/cgi-bin/luci
cat /etc/openwrt_release
uname -r
cat /proc/swaps || true
grep -E '^Mem(Total|Available|Free)' /proc/meminfo
stage dependencies
sh setup.sh deps
stage links
sh topology.sh
ip netns exec primary ./fixture serve >evidence/server.log 2>&1 &
ip netns exec primary ./fixture second >evidence/second.log 2>&1 &
ip netns exec alternate ./fixture serve >evidence/alternate.log 2>&1 &
for server in server second alternate; do
    for i in $(seq 1 10); do
        if grep -q '^READY' "evidence/$server.log"; then break; fi
        sleep 1
    done
    grep '^READY' "evidence/$server.log"
done
client() { ip netns exec client ./fixture "$1"; }
client other >evidence/alternate-before.txt
trust() {
    if [ "$package_format" = apk ]; then
        sha256sum /etc/apk/keys/*
    else
        sha256sum /etc/opkg/keys/*
    fi
}
if [ "$rollback" = 1 ]; then trust > evidence/base-keys.txt; fi
stage initial_install
if [ "$upgrade" = 1 ]; then sh setup.sh old; else sh setup.sh new; fi
test "$(uci get ecmp_optimizer.main.enabled)" = 0
test ! -f /var/run/ecmp-optimizer/status.json
test -x /usr/libexec/rpcd/luci.ecmp_optimizer
test -s /www/luci-static/resources/view/ecmp-optimizer.js
test -z "$(uci changes ecmp_optimizer)"
uci set ecmp_optimizer.main.enabled=1
uci set ecmp_optimizer.main.stock=32
uci set ecmp_optimizer.main.exclude_preferred_ports='65530-65535'
for pair in 'first 443' 'second 444'; do
    set -- $pair
    uci set "ecmp_optimizer.$1=target"
    uci set "ecmp_optimizer.$1.enabled=1"
    uci set "ecmp_optimizer.$1.wan=test_wan"
    uci set "ecmp_optimizer.$1.device=test0"
    uci set "ecmp_optimizer.$1.address=192.0.2.20"
    uci set "ecmp_optimizer.$1.port=$2"
    uci set "ecmp_optimizer.$1.mode=live"
    uci set "ecmp_optimizer.$1.strategy=auto"
    uci set "ecmp_optimizer.$1.dns=fixed"
    uci set "ecmp_optimizer.$1.note=fixture-$1"
    uci set "ecmp_optimizer.$1.exclude_ports=6880-6999"
done
uci commit ecmp_optimizer
/etc/init.d/ecmp-optimizer enable
/etc/init.d/ecmp-optimizer start

get() { jsonfilter -i state -e "@.$1"; }
status=/var/run/ecmp-optimizer/status.json
last=""
sample() {
    cp "$status" state
    stamp=$(get updated)
    [ "$stamp" != "$last" ] || return 0
    last=$stamp
    pid=$(pidof ecmp-optimizer | awk '{print $1}')
    rss=$(awk '$1=="VmRSS:" {print $2}' /proc/"$pid"/status)
    mem=$(awk '$1=="MemAvailable:" {print $2}' /proc/meminfo)
    printf '{"stage":"%s","pid":%d,"rss_kib":%d,"available_kib":%d,"status":' "$phase" "$pid" "$rss" "$mem" >> evidence/samples.jsonl
    tr -d '\n' < state >> evidence/samples.jsonl
    echo '}' >> evidence/samples.jsonl
}
condition() {
    case "$phase" in
        old_start) [ "$(get probe_limit)" = 4 ] ;;
        new_start) [ "$(get probe_limit)" = 8 ] ;;
        old_ready) [ "$(get targets.first.available)" -gt 0 ] ;;
        first_probe) [ "$(get probe_starts)" -gt 0 ] ;;
        both_ready|full_recovery)
            [ "$(get probe_limit)" = 4 ] && [ -z "$(get guard)" ] &&
            [ "$(get targets.first.available)" -gt 0 ] && [ "$(get targets.second.available)" -gt 0 ] &&
            [ "$(get targets.first.state)" = live ] && [ "$(get targets.second.state)" = live ] ;;
        slow) [ "$(get system.Pressure)" = memory ] && [ "$(get probe_limit)" = 2 ] && [ -z "$(get guard)" ] ;;
        paused) [ "$(get guard)" = memory ] && [ "$(get probe_limit)" = 0 ] ;;
        ordinary) [ "$(get guard)" = memory ] && [ "$(get targets.first.fallback_inactive)" -gt "$inactive" ] ;;
        released) [ "$(get system.AvailableKiB)" -ge "$warn" ] && [ -z "$(get system.Pressure)" ] ;;
        resumed) [ -z "$(get guard)" ] && [ "$(get probe_limit)" = 2 ] ;;
        counted) [ "$(( $(get targets.first.issued) + $(get targets.first.fallback_empty) ))" -ge 72 ] ;;
        delivered) [ "$(get targets.first.issued)" -ge 2 ] ;;
    esac
}
wait_state() {
    phase=$1
    stage "$phase"
    until_time=$(($(date +%s) + $2))
    while [ "$(date +%s)" -lt "$until_time" ]; do
        if [ -s "$status" ]; then
            sample
            if condition; then
                cp state "evidence/$phase.json"
                return 0
            fi
        fi
        sleep 2
    done
    echo "timeout: $phase"
    exit 1
}
versions() {
    if [ "$package_format" = apk ]; then
        awk '/^P:/{p=substr($0,3)} /^V:/&&(p=="ecmp-optimizer"||p=="luci-app-ecmp-optimizer"){print p,substr($0,3)}' /lib/apk/db/installed
    else
        opkg list-installed | awk '$1=="ecmp-optimizer"||$1=="luci-app-ecmp-optimizer"{print $1,$3}'
    fi
}
snapshot() {
    for i in $(seq 1 20); do
        if ubus list | grep -qx luci.ecmp_optimizer; then break; fi
        sleep 1
    done
    versions > "evidence/$1-versions.txt"
    trust > "evidence/$1-keys.txt"
    test -z "$(uci changes ecmp_optimizer)"
    /etc/init.d/ecmp-optimizer enabled
    sha256sum /etc/config/ecmp_optimizer > "evidence/$1-config.txt"
    ubus -t 30 -S call ecmp-optimizer status > "evidence/$1-status.json"
    ubus -t 30 -S call luci.ecmp_optimizer snapshot '{"data":"{}"}' > "evidence/$1-snapshot.json"
}
hold() {
    ip netns exec client ./fixture "$1" > "evidence/$1.log" 2>&1 &
    echo "$!" > "$1.pid"
    sleep 2
    kill -0 "$(cat "$1.pid")"
    grep '^OK ' "evidence/$1.log" | head -1
}
checkpoint() {
    for id in ordinary preferred; do
        kill -0 "$(cat "$id.pid")"
        wc -l < "evidence/$id.log" >> "evidence/$1-counts.txt"
    done
}

stop_core() {
    /etc/init.d/ecmp-optimizer stop
    for i in $(seq 1 25); do
        if ! pidof ecmp-optimizer >/dev/null; then return 0; fi
        sleep 1
    done
    return 1
}

if [ "$rollback" = 1 ]; then
    wait_state new_start 40
    snapshot new
    stage rollback
    stop_core
    nft -n list table ip ecmp_optimizer >evidence/stopped-nft.txt
    sh setup.sh rollback
    if ! pidof ecmp-optimizer >/dev/null; then /etc/init.d/ecmp-optimizer start; fi
    wait_state old_start 40
    snapshot old
    stage remove
    stop_core
    /etc/init.d/ecmp-optimizer disable
    /etc/init.d/ecmp-optimizer withdraw
    for pkg in luci-app-ecmp-optimizer ecmp-optimizer; do
        if [ "$package_format" = apk ]; then
            apk --no-network --repositories-file /dev/null del "$pkg"
        else
            opkg remove "$pkg"
        fi
    done
    versions >evidence/removed-versions.txt
    trust >evidence/removed-keys.txt
    for i in $(seq 1 20); do
        if ! ubus list | grep -Eq '^(luci[.]ecmp_optimizer|ecmp-optimizer)$'; then break; fi
        sleep 1
    done
    ubus list >evidence/removed-ubus.txt
    if grep -Eq '^(luci[.]ecmp_optimizer|ecmp-optimizer)$' evidence/removed-ubus.txt; then exit 1; fi
    test ! -e /usr/sbin/ecmp-optimizer
    test ! -e /etc/init.d/ecmp-optimizer
    test ! -e /usr/libexec/rpcd/luci.ecmp_optimizer
    test ! -e /www/luci-static/resources/view/ecmp-optimizer.js
    test ! -e /var/run/ecmp-optimizer/status.json
    if pidof ecmp-optimizer >/dev/null; then exit 1; fi
    nft list tables >evidence/removed-nft.txt
    grep -qx 'table inet fw4' evidence/removed-nft.txt
    if grep -qx 'table ip ecmp_optimizer' evidence/removed-nft.txt; then exit 1; fi
    stage complete
    exit 0
fi

if [ "$upgrade" = 1 ]; then
    wait_state old_start 40
    snapshot old
    hold ordinary
    wait_state old_ready 260
    hold preferred
    checkpoint before
    stage upgrade
    sh setup.sh new
    wait_state new_start 45
    checkpoint after
    client once >evidence/cold.txt
else
    wait_state new_start 40
    hold ordinary
fi
snapshot new
wait_state first_probe 195
wait_state both_ready 300
nft -n list table ip ecmp_optimizer >evidence/ready-nft.txt
if [ "$upgrade" = 1 ]; then
    client burst >evidence/burst.log
    wait_state counted 45
else
    hold preferred
    checkpoint before
    warn=$(get system.MemoryWarnKiB)
    stop=$(get system.MemoryStopKiB)
    touch pressure-ok
    ./fixture pressure "$warn" "$stop" >evidence/pressure.log 2>&1 &
    holder=$!
    wait_state slow 65
    touch hard
    wait_state paused 35
    inactive=$(get targets.first.fallback_inactive)
    client once >evidence/paused-connection.txt
    wait_state ordinary 20
    nft -n list table ip ecmp_optimizer >evidence/paused-nft.txt
    touch release
    wait "$holder"
    wait_state released 40
    wait_state resumed 380
    wait_state full_recovery 420
    client once >evidence/recovered-connection.txt
    wait_state delivered 35
    checkpoint after
fi

stage inspect
client other >evidence/alternate-after.txt
checkpoint finish
snapshot final
ubus -t 30 -S call luci.ecmp_optimizer history '{"data":"{\"kind\":\"resource\",\"limit\":32}"}' >evidence/history.json
ip netns exec primary tc -s qdisc show dev srvpeer >evidence/queues.txt
test -z "$(ip route show default)"
nft -n list table ip ecmp_optimizer >evidence/final-nft.txt
du -sk /var/run/ecmp-optimizer/history >evidence/volatile.txt
stop_core
du -sk /etc/ecmp-optimizer/history >evidence/persisted.txt
find /etc/ecmp-optimizer/history -type f -exec wc -c {} \; >evidence/archives.txt
checkpoint stopped
stage complete
