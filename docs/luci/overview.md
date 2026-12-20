# Overview

[简体中文](../zh/luci/overview.md) · [First target](../start/first-target.md) · [Gains](benefits.md)

Open **Services → ECMPilot → Overview** in LuCI. Choose the WAN that carries your traffic, then follow a new connection through port assignment and the TCP handshake. For an empty list, [add a target](manage.md) first.

![New dashboard with eight fictional targets on two WANs and 230 available ports](../assets/guide/en/overview.png)

## Three time ranges on one screen

| Cards | Time range | What to check |
| --- | --- | --- |
| Live targets, Connections, Available ports | Latest snapshot. Only targets currently Live count toward available stock | All eight targets are live in the example. The pool holds 230 ready ports against a current target of 256 |
| Traffic gain, Probe gain, Hit rate | Settled data for the selected 1 h, 6 h, 24 h or 7 d | Check the reporting cutoff and sample counts. The latest few minutes may still be pending |
| Issued today, Probe traffic | Since midnight on the router. Traffic includes both directions | Changing the time range leaves the daily starting point unchanged. Incomplete coverage means some probes were unmetered |

The screenshot uses synthetic data. A 24-hour hit rate of 97.85% includes 75 fallbacks. The 2,452 assignments shown for **today** cover a different period. Adding those numbers would give the wrong denominator. The 3,411 samples under Traffic gain count valid pairs.

## Follow one fresh connection

1. Expand the WAN and search by name, IP or tag. Check for **Live**. See [Target details](details.md) for Learning, Observe, Pilot, Disabled and Offline.
2. Open another IPv4 TCP connection from a client on this path. Keep the existing session open. Check **New in 1 min**, then inspect assignments and fallbacks in the target details. An application pool may have reused a socket.
3. Choose **Connections** and **Port pool** for the two charts. In the new UI, select a time bucket to compare fallbacks with available stock. Use the arrow keys to move and `Esc` to release. The chart toolbar opens a data table or larger view and can collapse a chart.
4. After the first assignments, review [Gains](benefits.md). A hit can still be slower. A dash or missing control calls for checking successful selected handshakes and random controls in the same window.

## Refresh and switch views

The default interval is 5 seconds. Other options are 10, 30 or 60 seconds, or pause. Pausing affects the page only. A stale snapshot blocks writes. Refresh to read current status. For an incompatible version, pending configuration or limited access, see [Settings](settings.md).

**Classic** and **New UI** share the same service. Classic may list domains or addresses in place of display names. Match entries by WAN and remote IP and port. If the new assets fail to load, open `/cgi-bin/luci/admin/services/ecmp_optimizer?ecmp_ui=classic` on your signed-in router.

![Classic dashboard showing the same synthetic services grouped by WAN and domain](../assets/guide/en/classic.png)

## Offline help and online docs

The original v1.0.0 package uses Simplified Chinese and predates the built-in help shown here. The English screenshots and interactive example use the help-enabled UI, which follows the LuCI language. In either view, open **Help** to choose a topic. First-run links, field hints and alerts open the relevant instructions.

![Offline first-target instructions with related topics and an online documentation link](../assets/guide/en/help.png)

<!-- interactive -->

The short instructions ship with the panel. Selecting **Open docs** opens a fixed link for that language and topic in a new tab. The link omits the current LuCI address, target settings and form values. Visiting the website still makes a normal HTTPS connection.

For the next check, choose [No hits](../troubleshooting/hits.md), [Empty pool](../troubleshooting/inventory.md) or [Latency is unchanged](../troubleshooting/benefit.md).
