# Target details

[简体中文](../zh/luci/details.md) · [Manage targets](manage.md) · [Port pool](ports.md)

Select a name in **Overview** or open **Details** from the row menu. Check the remote IP and TCP port, the selected WAN and its current address. A service name can stay the same while a new address or route invalidates past port choices.

![Fictional Gateway on WAN A with separate values for the selected period and recent handshakes](../assets/guide/en/details.png)

## Read the state

| State | Meaning and next check |
| --- | --- |
| Learning | The pool is warming up. Check [cooldowns and retests](ports.md) and wait for the first ready ports |
| Observe | Probes and ordinary port isolation continue. No preferred assignments are made. Traffic gain may be blank |
| Pilot | Only designated sources and source ports qualify. Start a new target in Observe. See [pilot conditions](../reference/target.md) |
| Live | Matching new flows can request preferred ports. Check actual assignments and fallback counts |
| Paused, Offline | Check the core switch, outbound address and [load protection](monitoring.md) before retrying |
| Disabled, Unknown | Disabled retains the saved target. For Unknown, check snapshot age, API compatibility and [events](history.md) |

**Auto** is a configured policy. **Bands** or **Top 20%** shows the method currently in use. Auto can accept a distinct fast band directly. Without a clear split it shortlists the fastest fifth for independent retesting.

## Compare the two sample sets

**Status → RTT comparison** uses the selected period and statistic. In the example, 24-hour means are 97.19 ms for random controls, 87.58 ms for retests and 88.73 ms for live traffic. The traffic gain card uses only valid pairs with contemporary controls. Differences between the overall means need not match that card exactly.

**TCP handshakes** retains up to 256 recent valid RTTs per group in the current run. Success rate divides connections established by attempts. A successful handshake with retransmission counts as connected but adds no valid RTT. Jitter is the population standard deviation. P95 is the value at position ⌈0.95 × sample count⌉ in ascending order. Timing covers SYN to SYN-ACK, before TLS and application processing.

**Counters** shows live assignments, empty and inactive fallbacks, and conflicts. Use differences from the same run to check a single assignment. Take a new baseline after a restart or WAN change. Open **Trends** for changes over time, [Port pool](ports.md) to inspect a source port or [Events](history.md) for context.

## Retest or relearn

- **Retest** checks existing candidates. Confirmation queues up to eight eligible ports plus random controls within the shared probe budget. Check subsequent records for the outcome.
- **Relearn** addresses a confirmed change in the RTT distribution. It clears this target's learned state, withdraws unused stock and starts discovery again. Matching new flows fall back during warm-up. Existing sessions and cooldowns stay in place.
- Manual maintenance on the same target requires at least 125 seconds between accepted requests. Check for protection, an active batch, a retry delay or a lack of eligible ports before trying again.

Both actions take effect on confirmation. Resetting a draft cannot undo them. To pause assignments, edit the mode to Observe and apply. To stop probing and remove isolation, [disable the target](manage.md).
