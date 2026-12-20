# Measure your own connections

[简体中文](../zh/evaluation/experiment.md) · [Metric definitions](metrics.md) · [Published comparison](../results.md)

Choose an IPv4 TCP service that accepts regular short connections. Keep its address, port and WAN fixed. Pick an application metric such as the time until an authenticated tunnel becomes usable.

| Question | Method | Evidence |
| --- | --- | --- |
| Did the next TCP connection get a preferred port? | Quick | Counter changes around a new connection |
| Are preferred business handshakes faster? | Standard | 1–24 hours of closed target intervals |
| Does the effect persist during peak demand? | Long | 7 or 30 days of available history with coverage gaps |

## Before collecting

1. Follow [first-target setup](../start/first-target.md). Check the final L3 device. Keep the client route, server and application version stable. An upstream NAT may rewrite the source port. Confirm it at your own server when possible.
2. Begin in `observe`. This still probes the service and isolates matching new connections in the ordinary NAT range. Check successful discovery and spare ports. Use `live` for a separate business period. Keep an old connection open to test continuity.
3. Decide what improvement matters, when demand peaks and how much additional latency or failure you can tolerate.
4. Record restarts, address changes, mode switches and NAT policy changes. Exclude periods spanning a change from steady-state comparisons.

Review the [collector](../../tools/research/collect.sh) and copy it to `/tmp/collect.sh` on the router. It reads current status through `ubus`. History queries require `jsonfilter` and a core supporting panel API 1. Avoid upgrades during collection and use the same release for the running service and the installed binary.

Run the [analyzer](../../tools/research/experiment.py) on a workstation with Python 3.9 or newer. It uses the standard library.

Captures can contain addresses and ports for every target. Use a dedicated directory on each machine. Set `umask 077` before redirecting output so directories have mode 0700 and files 0600.

## Quick check

On the router, choose a new directory. Check the free RAM-backed space first.

```sh
df -h /tmp
umask 077
mkdir -m 700 /tmp/ep-eval
sh /tmp/collect.sh quick > /tmp/ep-eval/before.json
```

Open a **new TCP connection** through the selected WAN. Start a separate tunnel or a fresh database session with pooling disabled for this test. Check that the old session still works. Wait for at least one 4-second status refresh and for pending handshakes to finish.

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

Choose an uninterrupted `live` period with the same server address and port. Let the service run for 24 hours before collecting a full day. The command reads existing history once.

```sh
umask 077
sh /tmp/collect.sh standard gateway 24 > /tmp/ep-eval/standard.jsonl
```

Transfer the file to the workstation.

```sh
python3 tools/research/experiment.py standard standard.jsonl
```

Check `covered_s` and `uncovered_s` first. Open intervals, incomplete edges and missing archives reduce coverage.

- `allocation` counts preferred and ordinary outcomes. `counters` includes failures, timeouts, retransmissions, probe attempts and attributed bytes.
- `business` pairs valid preferred handshakes with same-interval random controls. `probe` pairs independent retests with those controls. Both report matched intervals, sample counts, means and reductions. A missing comparison returns `null`.
- Control means are weighted by the number of measured handshakes in each matched interval. Median and P95 pool each side's own frequency bins across matched intervals. Without full bins the analyzer withholds multi-interval quantiles. `p95_worse_intervals` counts intervals in which the measured P95 rose.
- `valid` covers all retained intervals, including those that lack a counterpart. Check `dropped` for sample limits. A faster mean alongside more retransmissions or slower application responses deserves investigation.

## Long comparison

Check free space before reusing the collection directory. For a large history, redirect the output over your management connection to a protected file on the workstation.

```sh
umask 077
sh /tmp/collect.sh long gateway 7 > /tmp/ep-eval/long.jsonl
```

Replace `7` with `30` for a longer comparison. Transfer the file and run this command on the workstation.

```sh
python3 tools/research/experiment.py long long.jsonl
```

The report separates changes in logical WAN, WAN IPv4 and remote endpoint. The `by_day` entries group intervals by their start, in 24-hour blocks relative to the requested start. A crossing interval belongs to its starting day. Missing days have no entries. Check coverage in seconds, the number of matched intervals and whether one period dominates the total.

The collector cannot reconstruct expired records or all policy changes from historical files. Separate materially different conditions before drawing conclusions. Compare the same hours across several days. Record negative results too. [Stability](stability.md) explains why a successful short retest says little about day-to-day performance.

## Isolated validation

A local lab can test the forwarding mechanism without involving an outside service. Use a router with no Internet route, a downstream client and an isolated TCP server. Assign two reply delays using the translated port's parity. Confirm the server's view of the source port. Keep one stream open across observation, activation and withdrawal. A burst larger than available stock should include ordinary connections that can still complete.

A simulated split verifies assignment and fallback. Measure the latency effect on the actual network. [Verified systems and limits](../compatibility.md)

## Share an aggregate

Follow the [security and privacy guidance](../development/security.md) and share aggregate results only.

```text
Software and release family
Duration, usable coverage and gaps
Anonymous target count, egress count, mode and strategy
Preferred / matching, empty / inactive, conflicts
Valid business / control, matched intervals, dropped samples
Mean reduction in ms and percent, weighting rule
Median and P95, intervals with a slower P95
Failures, timeouts, retransmissions and retest pass rate
CPU, peak memory, storage and probe bytes
Application outcome, limits and changes during the run
```

To end the experiment, [disable the target or withdraw the service](../start/uninstall.md). Observe continues to probe and isolate ports.
