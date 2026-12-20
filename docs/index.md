# ECMPilot

Choose lower-latency TCP source ports on OpenWrt and ImmortalWrt. Your routing policy selects the WAN. Only matching new IPv4 TCP connections can take a preferred port. Established connections retain their mapping.

[Start here](start/here.md) · [How it works](design.md) · [Download](download.md) · [简体中文](zh/index.md)

## What changes

The router opens short TCP probes against a service you control. Where a stable latency difference exists, it keeps a pool of recently tested ports. If no slot is ready the next connection uses ordinary NAT immediately.

In an early field observation, 3,626 of 3,636 matching connections used a preferred port. The connection-weighted mean improvement was 4.15% against random probes. One target had a worse P95. [Scope and data](results.md).

## Before using it

Probe only authorized endpoints. An upstream NAT, a changing address or a network that ignores ports can erase the benefit. A handshake cannot measure application response time.
