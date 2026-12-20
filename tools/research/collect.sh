#!/bin/sh
# SPDX-License-Identifier: GPL-3.0-only
# Local, read-only collection for ECMPilot v1.0.0 with panel API 1.
# Set umask 077 in the calling shell BEFORE redirecting private output.
set -eu
export LC_ALL=C

usage() {
    echo "usage: sh collect.sh quick | standard TARGET HOURS(1..24) | long TARGET DAYS(7 or 30)" >&2
    exit 2
}

if [ "$#" -eq 1 ] && [ "$1" = quick ]; then
    exec ubus -S call ecmp-optimizer status
fi

[ "$#" -eq 3 ] || usage
case "$2" in
    ''|*[!a-zA-Z0-9_]*) usage ;;
esac
[ "${#2}" -le 32 ] || usage
case "$1/$3" in
    standard/[1-9]|standard/1[0-9]|standard/2[0-4]) span=$((3600 * $3)) ;;
    long/7|long/30) span=$((86400 * $3)) ;;
    *) usage ;;
esac

api=$(ubus -S call ecmp-optimizer status | jsonfilter -e '@.panel_api')
if [ "$api" != 1 ]; then
    echo "An active core with panel API 1 is required." >&2
    exit 1
fi

# Stream just this target's closed intervals in one pass. Never buffer
# a month of samples on the router or write to its persistent storage.
end=$(date +%s)
start=$((end - span))
printf '{"format":1,"mode":"%s","target":"%s","from":%s,"to":%s}\n' "$1" "$2" "$start" "$end"
printf '{"kind":"target","target":"%s","from":%s,"to":%s}\n' "$2" "$start" "$end" |
    /usr/sbin/ecmp-optimizer panel
printf '{"finished":true}\n'
