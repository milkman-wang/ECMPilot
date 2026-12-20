# Port pool and records

[简体中文](../zh/luci/ports.md) · [Target details](details.md) · [Pool sizing](../advanced/inventory.md)

Open **Target details → Port pool**. These source ports are on the WAN side. The service still listens on its remote TCP port. Search by source port, filter by state, or sort by RTT, last verification or last use. The new UI shows details beside the list on wide screens. Tap a row on phones. Classic opens a separate detail dialog.

![Example pool with 34 tracked ports including 31 ready, two spare and one cooling](../assets/guide/en/ports.png)

## Why the list is larger than the ready count

The header reads **31 / 32** and the list contains **34** rows. The goal is 32 ready ports. The list includes reserves and other states that cannot be issued immediately.

| State | Available now? | What happens next |
| --- | --- | --- |
| Ready | Yes, in the assignment sequence | Matching new connections take slots in order. Sorting the view leaves that order unchanged |
| Spare | Awaiting publication | Can fill a gap when eligible |
| Cooling | No | Check the deadline and connection tracking |
| Pending | No | Waiting for an independent retest, queued or in progress |
| Busy | Already in use | Wait for release and cooldown |

The list covers tracked states for this target. Excluded ports are omitted. A notice that only ready ports are shown means the other states and timeline need a matching core version.

## Inspect one port

1. Choose source port `61100` in the example. Verify the **WAN, outbound IPv4 address, remote IPv4 address and TCP port**. Select the port again after an address change. The same number in a different scope has separate measurements.
2. Review the last verification, retest pass rate and last use. The rate divides retained ports by graded retests. Last use comes from an observed selected connection. Aggregate assignments cannot establish when a specific port was used.
3. Select 24 h, 7 d or 30 d. In **Retests and traffic**, separate discovery, independent retests and traffic. Classic labels traffic **Selected traffic**. Check the result column for failures and retransmissions. A missing RTT has no numeric value. Older observations may have only a [daily summary](history.md).

## Cooldown and expiry

![Learning target with measured RTTs and no ready ports during cooldown](../assets/guide/en/cooldown.png)

A port can have a measured RTT while cooling. The core enforces a 125-second cooldown and checks Conntrack, probe use and reservations. The quality check still applies when the timer ends. A qualifying live handshake without retransmission can refresh port quality. Staggered replacement starts after 45 minutes when suitable reserves exist. Quality expires 60 minutes after the qualifying measurement.

Seeing both stock and an empty-pool fallback? Compare assignment and fallback increments for the same period. Unused slots retain their indices. The next slot may be vacant while later slots still contain ports. A refill after the fallback can also explain the count. A single snapshot cannot distinguish these cases.

For recurring gaps, [check inventory](../troubleshooting/inventory.md), bursts of new connections, cooldowns, retest retention and protection status. Keep Conntrack intact and let the pool enforce reuse. An upstream NAT may rewrite the port again. [Verify it at the server](../troubleshooting/nat.md).
