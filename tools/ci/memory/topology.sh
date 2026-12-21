#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
# Two virtual uplinks lead to two independent copies of one test address.
set -eu
test "$(pwd)" = /root/ci
test -b /dev/vdc
test -z "$(ip netns list)"
test -z "$(ip route show default)"
test "$(cat /proc/sys/net/ipv4/ip_forward)" = 1
for dev in /sys/class/net/*; do test ! -e "$dev/device"; done

for pair in 'client lan0 lanpeer' 'primary test0 srvpeer' 'alternate test1 altpeer'; do
    set -- $pair
    ip netns add "$1"
    ip link add "$2" type veth peer name "$3"
    ip link set "$3" netns "$1"
    ip link set "$2" up
    ip -n "$1" link set lo up
    ip -n "$1" link set "$3" up
done
ip addr add 203.0.113.1/29 dev lan0
ip -n client addr add 203.0.113.2/29 dev lanpeer
ip -n client addr add 203.0.113.3/29 dev lanpeer
ip -n client route add 192.0.2.20/32 via 203.0.113.1 dev lanpeer
ip -n primary addr add 198.51.100.2/30 dev srvpeer
ip -n alternate addr add 198.51.100.6/30 dev altpeer
for ns in primary alternate; do ip -n "$ns" addr add 192.0.2.20/32 dev lo; done

ubus call network add_dynamic '{"name":"test_wan","device":"test0","proto":"static","ipaddr":["198.51.100.1/30"],"defaultroute":false,"peerdns":false}'
ubus call network add_dynamic '{"name":"alt_wan","device":"test1","proto":"static","ipaddr":["198.51.100.5/30"],"defaultroute":false,"peerdns":false}'
for i in $(seq 1 12); do
    if ip -4 -o addr show dev test0 | grep -qF '198.51.100.1/30' &&
       ip -4 -o addr show dev test1 | grep -qF '198.51.100.5/30'; then break; fi
    sleep 1
done
ip route add 192.0.2.20/32 via 198.51.100.2 dev test0 src 198.51.100.1
ip route add 192.0.2.20/32 via 198.51.100.6 dev test1 table 211
ip rule add pref 12101 from 203.0.113.3/32 to 192.0.2.20/32 lookup 211
sleep 2
nft -f - <<'EOF'
insert rule inet fw4 forward iifname "lan0" oifname { "test0", "test1" } ip saddr 203.0.113.0/29 ip daddr 192.0.2.20 tcp dport { 443, 444 } counter accept
insert rule inet fw4 forward iifname { "test0", "test1" } oifname "lan0" ip daddr 203.0.113.0/29 ip saddr 192.0.2.20 tcp sport { 443, 444 } ct state established counter accept
add table ip fixture
add chain ip fixture nat { type nat hook postrouting priority 99; policy accept; }
add rule ip fixture nat iifname "lan0" oifname { "test0", "test1" } ip saddr 203.0.113.0/29 ip daddr 192.0.2.20 tcp dport { 443, 444 } counter masquerade
EOF
ip route get 192.0.2.20 from 203.0.113.2 iif lan0 | grep 'test0'
ip route get 192.0.2.20 from 203.0.113.3 iif lan0 | grep 'test1'
test -z "$(ip route show default)"
for ns in primary alternate client; do test -z "$(ip -n "$ns" route show default)"; done

# The server delays replies to even and odd client ports by 4 and 31 ms.
on_server() { ip netns exec primary tc "$@"; }
on_server qdisc add dev srvpeer root handle 1: prio bands 2 priomap 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1
on_server qdisc add dev srvpeer parent 1:1 handle 10: netem delay 4ms
on_server qdisc add dev srvpeer parent 1:2 handle 20: netem delay 31ms
on_server filter add dev srvpeer protocol ip parent 1: prio 1 u32 match ip protocol 6 0xff match ip dport 0 0x1 flowid 1:1
on_server qdisc show dev srvpeer
on_server filter show dev srvpeer parent 1:
