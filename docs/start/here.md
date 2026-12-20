# Start here

Pick a remote service that opens new TCP connections through a predictable WAN. A proxy listening on your laptop is only the local end. You need the **server address, remote port and actual outgoing network device**.

<!-- interactive -->

## The first connection

Use [one WAN](../practice/single-wan.md) and a single target. Start in observation mode. It sends probes and isolates two source port ranges, so plan for a NAT change even before you enable preferred allocation. Do this only on a service that allows connection probes.

1. [Check the network and router](preflight.md), then [choose the service and WAN](prepare.md).
2. [Install the signed kit](../install.md). New installations start disabled.
3. [Add your first target](first-target.md). Wait for exploration, retests when needed, and cooldown.
4. [Create a separate TCP connection](verify.md). First confirm allocation, then compare completed, paired intervals.

## Choose a different starting point

| Task | Read |
| --- | --- |
| Determine whether selection can help | [Local checklist](../guide/fit.md) · [Simulation](../design.md) |
| Keep an existing routing policy | [Multi-WAN and iKuai](../practice/multi-wan.md) |
| Investigate missing ports | [Inventory](../troubleshooting/inventory.md) · [Missed allocations](../troubleshooting/hits.md) |
| Estimate the cost of more targets | [Calculators](../evaluation/calculators.md) |
| Understand measurements | [Study data](../results.md) · [Methods and data](../evaluation/metrics.md) |
| Already using the original pair | [Update LuCI only](upgrade.md#panel-update) |
| Restore the previous setup | [Roll back](upgrade.md) · [Withdraw NAT and uninstall](uninstall.md) |
| Work from source | [Architecture](../development/architecture.md) · [Build](../build.md) · [AI packs](../development/ai.md) |

A single long-lived tunnel only gets one chance to receive a preferred port when it connects. ECMPilot never moves an established connection.
