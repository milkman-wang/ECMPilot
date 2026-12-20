# Keep NAT ranges separate

The plugin acts after route selection on matching new IPv4 TCP traffic. One source port cannot identify two simultaneous connections with an identical public tuple. Both allocation and probing must account for earlier connections and reservations.

## Reserve existing mappings

| Source port space | Use | Exclusion |
| --- | --- | --- |
| 1024–60999 | Ordinary NAT and random controls | Per target `exclude_ports` |
| 61000–65535 | Preferred ports and exploration | Global `exclude_preferred_ports` |

Check port forwards, inbound services, hairpin rules and other source NAT policies before enabling. Mark `0x45434d50` identifies the plugin's own probes. Do not reuse it. The postrouting priority is 98. Replies, DNAT and established mappings stay outside preferred assignment.

## Observe a collision safely

Read `nft list table ip ecmp_optimizer` and the affected target's `conflicts` and `fallback_empty` counters. A fallback can simply mean the slot is missing. Check whether the server actually sees the assigned port. [Diagnose upstream rewriting](../troubleshooting/nat.md).

Disable only the affected target during a conflict. Review exclusions and the remaining capacity before enabling it again. Do not flush Conntrack. Stopping the whole process leaves ordinary isolation until [withdrawal](../start/uninstall.md).
