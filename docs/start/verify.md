# Verify a new connection

Check two different things. **Did a new connection receive a preferred source port? Did the measured business handshakes get faster?** A hit is a decision by the router. A gain needs a comparable set of measurements.

## Make a baseline

In **Overview → Target details**, check the remote address, TCP port, WAN and status. Wait for **Live** and ready stock. Record the target's preferred count and its empty and inactive fallback counts. You can also compare two read-only snapshots of the service.

```sh
ubus call ecmp-optimizer status
```

Find the target under `targets`. Record `issued`, `fallback_empty` and `fallback_inactive` at the same instant. Use the same running process and configuration for both readings. Do not publish a raw snapshot.

![Target details with egress, available stock, spares and active connections](../assets/guide/en/details.png)

If the target still says **Observe**, [switch its mode](first-target.md). If it says **Learning** or **Paused**, [check the pool and load](../troubleshooting/inventory.md).

## Create one more outer TCP connection

Keep the original connection open. On the device routed through this WAN, launch a second independent client connection to the same server. For a proxy, use a separate client process or an independent tunnel session with multiplexing disabled for the test. For a database, open an additional physical session outside the existing pool.

A second browser tab, a new HTTP/2 stream, a WebSocket ping and a request on a pooled connection can all reuse an existing TCP socket. Confirm a new accepted connection at your server or a distinct client socket. Do not disconnect an active session just to get a sample.

![Example ports showing individual handshakes and occupancy](../assets/guide/en/ports.png)

Wait for the next refresh and compare the same target. With no competing traffic, one additional `issued` and unchanged fallback counters indicate a preferred lookup. If other clients were active, use the time and the service-side socket to disambiguate. [Troubleshoot missing hits](../troubleshooting/hits.md).

## Read the allocation result

In Live mode, use **differences** for the same interval. `Hit rate = issued / (issued + fallback_empty + fallback_inactive)`. A zero denominator means no observed match. Neither marked probes nor non-initial packets belong in this denominator.

![Overview showing 97.66% hits with 12 ordinary fallbacks and 31 of 32 ready slots](../assets/guide/en/hits.png)

This example covers 500 preferred connections and 12 fallbacks over a 24-hour interval, a 97.66% hit rate. The **356 today** count starts at local midnight. The **31/32** figure is current stock. These values cover different periods. Check whether the service sees the same public source port if another NAT sits upstream.

## Measure business gains

Open **Gains → Summary**. Select the same target, WAN and a completed interval. Look at coverage, mean, median and P95. A dash means the selected statistic has no usable pair. A missing comparison is different from zero benefit.

![Example business gain of 8.70% from 500 business samples, alongside a distinct probe result](../assets/guide/en/benefits.png)

The example's **8.70%** uses 500 valid business samples. Its **9.89%** uses 1,536 retests. The raw status field `gain_ms` uses the previous round's control and retest means. It cannot establish business gains. The service may receive a SYN-ACK even if authentication or the application fails later.

Repeat over quiet and busy intervals. Report retransmissions, failed handshakes, fallbacks and worse tail latency alongside the average. [Methods and data](../evaluation/metrics.md) · [No visible improvement](../troubleshooting/benefit.md).

## Return to ordinary traffic

Switch this target back to **Observe** to stop assigning preferred ports while keeping measurements. Disable the target and apply to remove its port isolation. To remove all plugin NAT behavior, follow the [withdrawal procedure](uninstall.md) during a maintenance window. Never flush Conntrack for this test.
