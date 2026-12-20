# Measure your own connections

[简体中文](../zh/evaluation/experiment.md) · [Metric definitions](metrics.md) · [Published comparison](../results.md)

Use an IPv4 TCP service you operate or have permission to probe repeatedly. Pick one stable remote address, remote TCP port and existing WAN policy. Record a business metric that matters to you, such as the time until an authenticated tunnel becomes usable.

| Question | Method | Evidence |
| --- | --- | --- |
| Did the next TCP connection get a preferred port? | Quick | Counter changes around a new connection |
| Are preferred business handshakes faster? | Standard | 1–24 hours of closed target intervals |
| Does the effect persist during peak demand? | Long | 7 or 30 days of available history with coverage gaps |

## Before collecting

1. Follow [first-target setup](../start/first-target.md). Check the final L3 device. Keep the client route, server and application version stable. An upstream NAT may rewrite the source port. Confirm it at your own server when possible.
2. Begin in `observe`. This still probes the service and isolates matching new connections in the ordinary NAT range. Check successful discovery and spare ports. Use `live` for a separate business period. Keep an old connection open to test continuity.
3. Decide which changes would matter before looking at the results. Record expected peak hours and unacceptable increases in failures or application latency. The project's 2% reporting category is not a deployment requirement.
4. Note restarts, address changes, mode changes and competing NAT policies privately. A history row can span a mode change. Exclude such transitions from a steady-state comparison.

The [collector](../../tools/research/collect.sh) runs on the router. Review it before copying it to `/tmp/collect.sh`. It uses `ubus` for current status. For history it checks panel API 1 via `jsonfilter` and asks the installed core for a single target's closed intervals. It does not install packages, open test connections, change configuration or upload data. Actual traffic comes from the service and your test client.

The [analyzer](../../tools/research/experiment.py) runs offline on a workstation with Python 3.9 or later. The two tools need no extra Python packages. Use the same release for the running service and the installed binary. Avoid collection during an upgrade.

**Keep captures private.** Quick snapshots contain all target addresses and may include port details. Historical files include the selected endpoint and times. Use a new owner-only directory on each machine. Set `umask 077` in the shell performing the redirection, since the file opens before the collector runs. Keep directories at 0700 and files at 0600. Do not post the captures, logs, UCI or screenshots with live values.

## Quick check

On the router, choose a new directory. Check the free RAM-backed space first.

```sh
df -h /tmp
umask 077
mkdir -m 700 /tmp/ep-eval
sh /tmp/collect.sh quick > /tmp/ep-eval/before.json
```

Use your client to open a **different TCP connection** through the expected WAN. Open a separate tunnel or a fresh database session with pooling disabled for that test. Sending another request on a persistent connection will not consume a port. Confirm the old session is still usable. Allow at least one 4-second status refresh and let pending handshakes settle.

```sh
umask 077
sh /tmp/collect.sh quick > /tmp/ep-eval/after.json
```

Transfer the two files privately to the workstation. Run from the source root, substituting the UCI target name for `gateway` and supplying the local capture paths.

```sh
python3 tools/research/experiment.py quick gateway before.json after.json
```

Look for `allocation.preferred` increasing and `observed.optimized.Connected` recording replies. A miss increments `empty`. Observation or a bypass increments `inactive`. A value of `null` means no denominator. The tool rejects stale snapshot pairs, configuration changes and reset counters. It reports no quick RTT gain because current RTT statistics are rolling windows.

Other clients can open connections between the two snapshots. Use a quiet endpoint or corroborate the timing on your server. Check [missing hits](../troubleshooting/hits.md) when no counters change.

## Standard comparison

Choose a period contained within an unchanged `live` deployment. For example, collect the last 24 hours **after** they have elapsed. The command reads existing history once and returns immediately after the read. It does not wait for new samples.

```sh
umask 077
sh /tmp/collect.sh standard gateway 24 > /tmp/ep-eval/standard.jsonl
```

Transfer the file to the workstation.

```sh
python3 tools/research/experiment.py standard standard.jsonl
```

Read `covered_s` and `uncovered_s` first. The open interval, incomplete edges and missing archives reduce coverage. Within a segment:

- `allocation` counts preferred and ordinary outcomes. `counters` includes failures, timeouts, retransmissions, probe attempts and attributed bytes.
- `business` pairs valid preferred handshakes with same-interval random controls. `probe` pairs independent retests with those controls. Both report matched intervals, sample counts, means and reductions. A missing comparison returns `null`.
- Control means are weighted by the number of measured handshakes in each matched interval. Median and P95 pool each side's own frequency bins across matched intervals. Without full bins the analyzer withholds multi-interval quantiles. `p95_worse_intervals` counts intervals in which the measured P95 rose.
- `valid` covers all retained intervals, including those that lack a counterpart. Check `dropped` for sample limits. A faster mean alongside more retransmissions or slower application responses deserves investigation.

## Long comparison

Use the same collection directory only while it remains private and has enough free space. For larger histories, redirect output over your trusted management connection to a protected workstation file. The collector streams rows and keeps no local archive of its own.

```sh
umask 077
sh /tmp/collect.sh long gateway 7 > /tmp/ep-eval/long.jsonl
```

Use `30` in place of `7` for the longer lookback. After transferring the file:

```sh
python3 tools/research/experiment.py long long.jsonl
```

The report separates changes in logical WAN, WAN IPv4 and remote endpoint. The `by_day` entries group intervals by their start, in 24-hour blocks relative to the requested start. A crossing interval belongs to its starting day. Missing days have no entries. Check coverage in seconds, the number of matched intervals and whether one period dominates the total.

The collector cannot reconstruct expired records or all policy changes from historical files. Separate materially different conditions before drawing conclusions. Compare the same hours across several days. Record negative results too. [Stability](stability.md) explains why a successful short retest says little about day-to-day performance.

## Isolated validation

A local lab can test the forwarding mechanism without involving an outside service. Use a router with no Internet route, a downstream client and an isolated TCP server. Assign two reply delays using the translated port's parity. Confirm the server's view of the source port. Keep one stream open across observation, activation and withdrawal. A burst larger than available stock should include ordinary connections that can still complete.

This synthetic split tests assignment and fallback. Only a permitted measurement on your actual network can assess whether low latency recurs there. [Verified systems and limits](../compatibility.md)

## Share an aggregate

Use anonymous labels unrelated to actual hostnames. Omit exact timestamps, addresses, port numbers, providers, equipment identifiers and raw files. Review the combination of fields for identifying details.

```text
Software and release family
Duration, usable coverage and gaps
Anonymous target count, egress count, mode and strategy
Preferred / matching, empty / inactive, conflicts
Valid business / control, matched intervals, dropped samples
Mean reduction in ms and percent, weighting rule
Median and P95, intervals with a slower P95
Failures, timeouts, retransmissions and retest retention
CPU, peak memory, storage and probe bytes
Application outcome, limits and changes during the run
```

After analysis, retain only the private evidence you need. To stop the experiment, [disable the target or withdraw the service](../start/uninstall.md). Observation continues to probe and isolate ports.
