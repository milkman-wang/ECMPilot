# Is my network a good fit?

Pick one service and follow its **actual outbound connection**. Answers stay on this page. The check sends no data or probes.

<a id="six-checks"></a>

<!-- interactive -->

## Step 1. Check the system and device

In LuCI, open **Status → Overview** for the firmware and RAM. Read `DISTRIB_ARCH` in `/etc/openwrt_release`.

- The public kit supports `x86_64` on stable OpenWrt and ImmortalWrt 24.10 and 25.12. The ARM64 candidates are unreleased. Other systems, releases and architectures are outside the release scope.
- Aim for at least 512 MiB of total RAM and over 256 MiB available under normal load. With 256 MiB or less in total, probing may fail to resume after a pressure pause. See [system requirements](../compatibility.md).

## Step 2. Identify who controls egress

Find the device that forwards or initiates the connection. This could be a main gateway, a side router performing source NAT, or a router running the proxy client. A device cannot help when traffic bypasses it, it only bridges or monitors traffic, or it cannot set the source port.

Check the WAN IPv4 address under **Network → Interfaces**. A single WAN works. A dynamic public address requires fresh measurements after each change. For [multiple WANs](../practice/multi-wan.md), confirm the actual exit for this target.

With a private or shared WAN address, an upstream NAT gateway, CGNAT or nested NAT, [verify the public mapping](../troubleshooting/nat.md) first. Match repeated connections by time and target using authorized server records. Keep the target disabled if reusing a source port produces unstable public addresses or ports. Even a fixed rewrite needs verification across probes and real traffic.

## Step 3. Check the service and permission

Open the proxy, VPN, remote access or application client settings. Find the **outer IPv4 TCP** connection and confirm its public destination IPv4 address, TCP port and WAN. UDP, QUIC and IPv6 are outside scope. For a hostname, [verify the public IPv4 address in use](../practice/dynamic-ip.md). Select that address manually if DNS returns more than one. Keep the target disabled if the endpoint or WAN cannot be pinned.

The service operator must allow periodic TCP handshakes followed by immediate close. Observe mode also sends probes. Keep probing disabled until authorized. See [choose a service](../start/prepare.md).

## Step 4. Estimate opportunities

Count new outer TCP connections. A tunnel can carry thousands of requests while offering only one chance to choose a port. Existing connections stay in place.

Check whether handshake latency differences between source ports recur on the same WAN and target. The service operator may be able to verify the public IP and port seen at the peer. A preserved port alone does not guarantee lower latency.

## Read the result

| Finding | Next step |
| --- | --- |
| System compatibility | For a supported system with enough resources, continue to the [preflight checks](../start/preflight.md). |
| Network readiness | Before enabling a target, verify source port control, predictable egress, a stable endpoint, probe permission and a reliable mapping. Resolve any unknowns first. |
| Expected benefit | No measurements yet? [Test for a gain](../evaluation/experiment.md). With frequent new connections and repeatable latency bands, observe one target and [compare real handshakes with concurrent controls](../evaluation/metrics.md). Infrequent reconnects or no clear gap [limit the potential benefit](../troubleshooting/benefit.md). |
