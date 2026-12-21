# Is my network a good fit?

Pick one service and follow its **actual internet connection**. Answers stay on this page. The check sends no data or probes.

<a id="six-checks"></a>

<!-- interactive -->

## Step 1. Check the router and system

Open **Status → Overview** in LuCI to check the firmware, version and RAM. For the processor architecture, check `DISTRIB_ARCH` in `/etc/openwrt_release`.

- The public kit supports `x86_64` on stable OpenWrt and ImmortalWrt 24.10 and 25.12. Snapshot builds are outside the release scope. The ARM64 kit is still a release candidate.
- Aim for at least 512 MiB of total RAM. On a device with 384–511 MiB, check that more than 256 MiB remains available under light load. Below 384 MiB there is little headroom. At 256 MiB or less in total, probing may fail to resume after a pause. [System requirements](../compatibility.md)

## Step 2. Check the internet connection

Continue if the computer or phone uses this router, or the proxy or VPN client runs on it. Traffic that bypasses the router cannot benefit. A bridge or network monitor alone cannot assign ports. A side router can work when it controls the source port for this connection.

In **Network → Interfaces**, compare the IPv4 address of the WAN carrying the service with the public address seen on the same connection.

- **Static or dynamic public IPv4** lets you proceed to the service checks. An address change triggers fresh measurements. Confirm source port control before installing.
- **Private or shared addresses** may involve upstream translation. Private ranges include `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`. The shared range is `100.64.0.0/10`. Unsure? [Compare the addresses](../start/preflight.md#compare-wan-ipv4-addresses).
- **IPv6 only or no IPv4** rules out this connection.

For upstream translation, get permission to reconnect to the same server IP and port after different idle intervals. Reuse the same local source port and WAN. Ask the provider which public IP and port the server sees. Keep the target disabled if either changes frequently. With a fixed rewrite, check that tests and real traffic use the same port. Repeat the check for shared or nested NAT. [How to test](../start/preflight.md#check-an-upstream-nat)

## Step 3. Check the service and permission

Confirm that the client uses **IPv4 TCP** to reach the server. TCP inside a UDP or QUIC tunnel is outside scope. Identify the public IPv4 address, TCP port and outgoing WAN. For a hostname, [verify the address the client uses](../practice/dynamic-ip.md). A single WAN works. With [multiple WANs](../practice/multi-wan.md), pin the service to one.

Each test opens a TCP connection and closes it immediately after the handshake. Observe mode also runs tests. Keep the target disabled until the service provider grants permission. [Choose a service](../start/prepare.md)

## Step 4. Estimate potential gains

Each new outer TCP connection is a chance to choose a port. A long-lived tunnel can carry many requests with few chances to improve latency. Existing connections stay in place.

Change only the source port and repeat the test with the same WAN and server. Occasional spikes alone cannot establish a gain. No measurements yet? [Test for a gain](../evaluation/experiment.md).

## Read the result

| Finding | Next step |
| --- | --- |
| System compatibility | Check the system, architecture and resources, then complete the [preflight checks](../start/preflight.md). |
| Network readiness | Confirm source port control, a fixed endpoint and WAN, and permission to test. [Check the mapping](../troubleshooting/nat.md) if upstream translation is uncertain. |
| Expected benefit | With frequent new connections and repeatable latency differences, observe one target and [compare real handshakes with concurrent controls](../evaluation/metrics.md). For small differences, [review limited gains](../troubleshooting/benefit.md). |
