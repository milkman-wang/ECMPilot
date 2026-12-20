# Many targets and sudden bursts

`Client groups → one existing WAN → several independent TCP gateways`

## Share the probe budget

With 3 targets, 96 initial attempts each require 288 starts. At a minimum 252 ms spacing the last start cannot occur before 72.324 seconds, even before cooldown and independent retests. Add targets in small batches with permission. Use 32 per target first to learn which one has sustained demand.

![Illustrative dashboard comparing available stock and fallbacks across targets](../assets/guide/en/overview.png)

[Download example](../../examples/multi-target.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'gateway_a'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.40'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'

config target 'gateway_b'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.41'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'

config target 'gateway_c'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.42'
	option port '8443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
```

## Size the busy endpoint separately

For 12 new sockets per minute, 125 seconds without replenishment, 8 extra arrivals and 20% headroom, the [stock calculator](../evaluation/calculators.md#inventory) estimates 40 ready slots. Start with 64 for that endpoint. A 128-port pool can still exhaust during synchronized restarts. This second file is an alternative example. Merge only its target when a service section already exists.

[Download example](../../examples/high-concurrency.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'busy_rpc'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.50'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'fixed'
	option stock '64'
```

## Verify and recover

Activate one authorized endpoint at a time. Compare `fallback_empty` against `issued` and the lowest observed `available` during natural peaks. Inspect occupied and cooling ports, active probes and protection transitions. A positive stock reading taken later cannot rule out a gap at the allocation cursor.

Reduce that target's floor or disable the latest additions when probe work grows without useful coverage. Verify the earlier targets and established sessions. Keep the global rate and resource limits intact.
