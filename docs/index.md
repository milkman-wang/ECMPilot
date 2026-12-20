# ECMPilot

ECMPilot tests source ports on the current WAN for proxy, tunnel and cross-region services. Matching new connections can use ports with lower measured latency. Existing sessions keep their NAT mapping.

| Requirement | Check |
| --- | --- |
| System | OpenWrt or ImmortalWrt 24.10 or 25.12 |
| Architecture | x86_64 for the published packages |
| Network | The router controls outgoing source ports for forwarded or locally initiated IPv4 TCP connections |
| Service | A verifiable public IPv4 or hostname, a stable TCP port and permission for periodic short connections |

A public IPv4 directly on the WAN is ideal. With CGNAT, a routed modem or more than one NAT layer, check that external port mappings stay stable. A dynamic public IP works. The pool rebuilds when it changes. A single WAN is sufficient. PPPoE and server administration rights are optional.

[Check fit](guide/fit.md) · [Pre-installation checklist](start/preflight.md) · [Download](download.md) · [简体中文](zh/index.md)

## What changes

Routing selects the WAN first. Only matching new IPv4 TCP connections use the pool. An empty slot results in immediate ordinary NAT. Selection may offer no gain if latency differences do not persist. [How it works](design.md)

In an early observation, 3,626 of 3,636 connections received a preferred port. Mean handshake latency fell 4.15% against concurrent random probes, weighted by connection count. One target had a worse P95. [Methods and data](results.md)
