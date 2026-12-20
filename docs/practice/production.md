# Three uplinks, two different warning signs

[简体中文](../zh/practice/production.md) · [All measurements](../results.md) · [Multi-WAN routing](multi-wan.md)

Two targets in an early deployment illustrate why the first decision is diagnostic. **T19 missed seven preferred allocations. T02 missed none, but its slowest handshakes got slower at P95.** Adding more inventory only addresses the first question, and only when the cause is a shortage.

## Deployment boundary

Existing routing sent matching traffic to one of three uplinks. A downstream client could open several independent TCP connections to the same destination. ECMPilot saw each new connection after the route was chosen. Changing an allocation left existing Conntrack mappings in place.

```text
Clients → routing policy → OpenWrt postrouting → A → 15 targets
                                             → B →  7 targets
                                             → C →  2 targets
```

The field counters cover 2 h 41 min 03 s on core 0.2.0-r1. The addresses and device names below are examples for a new installation. No original configuration or packet trace is published.

| Observation | T19 · A | T03 · A | T02 · B |
| --- | ---: | ---: | ---: |
| Preferred / new | 223 / 230 | 46 / 49 | 191 / 191 |
| Empty lookups | 7 | 3 | 0 |
| Ready / goal at the end | 88 / 128 | 84 / 128 | 24 / 32 |
| Valid preferred / random RTTs | 200 / 144 | 38 / 149 | 170 / 72 |
| Control → preferred mean, ms | 54.730 → 53.605 | 158.381 → 151.181 | 56.620 → 55.983 |
| Control → preferred P95, ms | 56.708 → 55.170 | 165.217 → 154.694 | 75.772 → 76.520 |

[Target aggregates](../public/data/targets.csv) use shorter captures for latency than for allocation. T19 had five ordinary handshakes in those captures. Its other two misses fall outside them. All ten fallbacks across the three uplinks received a SYN-ACK.

## Start with one endpoint

Choose a stable IPv4 address and remote TCP port on a service you have permission to probe repeatedly. Confirm that the expected uplink actually carries the traffic and that the service accepts connections without application data. With upstream NAT, check the port visible at a server you control. A rewrite can invalidate the choice.

On an existing installation, check for others' staged edits first. Read `l3_device` and the current IPv4 address.

```sh
uci changes ecmp_optimizer
ubus call network.interface.wan status
```

Resolve pending edits before continuing. Add a uniquely named section to the existing `/etc/config/ecmp_optimizer`. This section starts disabled. Replace the reserved address, remote port, logical WAN and device before enabling it. LuCI rejects documentation addresses.

```uci
config target 'sample'
    option enabled '0'
    option wan 'wan'
    option device 'pppoe-wan'
    option address '192.0.2.20'
    option port '443'
    option mode 'observe'
    option strategy 'auto'
    option stock '32'
```

- Start with `auto`. It can recognize a distinct fast band and uses percentile screening when there is no clear gap. A floor of 32 limits the initial replenishment work. A goal of 128 still allowed misses at T19.
- Follow [first-target setup](../start/first-target.md) to enable the service and this target in `observe`. Observation sends probes and isolates matching flows in the ordinary NAT range. Existing policy still chooses the uplink.
- Wait for the initial 96-port exploration, cooling and any required retests. Check `stats.explore.Valid` and `spare`. In observation, `available` can stay at zero. Change only this target to `live`, confirm the diff, apply it and wait for usable stock. Bring in additional targets one at a time. Use distinct sections for the same destination on different devices.

## Verify the result

Keep an existing session open. Record status, create a separate TCP connection through the intended route, wait for the counters to refresh and read status again. A request on a pooled connection provides no new handshake.

```sh
ubus call ecmp-optimizer status
ubus call ecmp-optimizer history '{"kind":"target","target":"sample","limit":8}'
```

Compare the deltas of `issued`, `fallback_empty` and `fallback_inactive`. Check that the old session still transfers data. Open the target and choose **Port inventory** (端口库存) for availability, last verification and past use. The screenshot shows illustrative data.

![LuCI target details showing ready, spare and cooling ports alongside port RTT and use history](../assets/screen/next-ports.png)

**For T19**, match the miss interval to the arrival burst, cooling ports, spares and resource state. A retired map entry can miss even with usable ports later in the queue. Closing inventory cannot distinguish that case from a shortage. Check [inventory and replenishment](../advanced/inventory.md) before changing a floor.

**For T02**, the mean improved by 0.637 ms but P95 rose by 0.748 ms. Raising inventory cannot establish a tail-latency benefit. Repeat the comparison at different loads and inspect application response times. The [local experiment](../evaluation/experiment.md) keeps timeouts and retransmissions visible.

## Restore the previous behavior

To stop preferred allocation while retaining probes and ordinary isolation, change this target to `observe`. To return its new connections to the pre-existing NAT policy, disable only this target. Review the pending diff and apply it in LuCI. For the example above, the equivalent command sequence requires no unrelated pending UCI changes.

```sh
uci set ecmp_optimizer.sample.enabled='0'
uci changes ecmp_optimizer
```

Proceed only when the diff contains the intended change alone.

```sh
uci commit ecmp_optimizer
/etc/init.d/ecmp-optimizer reload
ubus call ecmp-optimizer status
```

Confirm the target is absent from the active list, new sessions use the original NAT behavior and other targets continue. Existing mappings expire naturally. Stopping the whole service leaves ordinary isolation in place. [Full withdrawal](../start/uninstall.md) is a separate operation.
