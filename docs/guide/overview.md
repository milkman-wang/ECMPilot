# What ECMPilot changes

A TCP tunnel can stay on one route for hours. On networks that hash the five-tuple, another source port may take a route with a shorter handshake. ECMPilot looks for that difference in advance and gives **new** connections a chance to use it.

## A concrete example

A proxy client reaches a fixed gateway on TCP `443`. Its WAN is already chosen by routing. Repeated handshakes can form two latency bands, for example 129 and 141 ms in the [local simulation](../design.md). The router tests candidate ports on that WAN. When a fresh gateway connection arrives, it can receive a recently qualified port. Its predecessor keeps the same NAT binding.

| Decision | Owner |
| --- | --- |
| Choose WAN and next hop | Existing routing policy |
| Choose which service to measure | Operator, by device, destination IPv4 and TCP port |
| Measure, rank and reserve ports | ECMPilot core |
| Assign a source port to a matching new connection | Kernel NAT and Conntrack |
| Retry, authenticate or multiplex a stream | Client and server |

## What to expect

One early deployment recorded 3,626 preferred assignments out of 3,636 connections. Against contemporaneous random probes, the average reduction was 2.60 ms after weighting by eligible business handshakes. One target's P95 increased. [See the counts and counterexamples](../results.md).

A stable server address and port, the correct WAN and favorable retest results all matter. Address churn, upstream port rewriting and a changing return route can remove the advantage. The software does not move established connections or offer a separate route around a firewall.

[Check suitability](fit.md) · [Pre-installation checklist](../start/preflight.md)
