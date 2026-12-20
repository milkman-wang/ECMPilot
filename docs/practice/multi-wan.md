# Keep multi-WAN routing in place

Two client groups use one gateway. An upstream policy already directs each group to a different exit on the router. A similarly named interface in iKuai may correspond to a different OpenWrt device. Identify the device on OpenWrt before enabling probes.

## Two separate pools

- `Client group A → iKuai policy → OpenWrt wan / pppoe-wan → gateway:443`
- `Client group B → iKuai policy → OpenWrt uplink / eth2 → gateway:443`

Confirm that the traffic passes through the ECMPilot router and that both WANs have IPv4 addresses. An upstream NAT may rewrite the source port. Correct routing errors in the original policy.

```sh
ubus call network.interface.wan status
ubus call network.interface.uplink status
```

![Example target list grouped by logical egress with individual modes](../assets/guide/en/manage.png)

<a id="configure-each-observed-tuple"></a>

## Configure one target per WAN

Create a target for each combination of outbound device, server IPv4 address and TCP port. To optimize just one WAN, keep only its target.

The busier group uses a 64-port floor and `auto`. The lighter group uses 32 and `percentile` to require an independent retest even if it appears to have two bands. The global exclusion protects 62000–62009 and 64500. The first target also excludes 8080 and 9000–9010 from ordinary allocation. Use the reservations on your router.

[Download example](../../examples/multi-wan.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

```uci
# Both targets are disabled. Existing routing policy chooses the uplink.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'
	option exclude_preferred_ports '62000-62009,64500'

config target 'api_primary'
	option enabled '0'
	option label 'API primary'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.20'
	option port '443'
	option domain 'api.example.org'
	option dns 'notify'
	option mode 'observe'
	option strategy 'auto'
	option stock '64'
	option exclude_ports '8080,9000-9010'
	option tags '["api","primary"]'

config target 'api_secondary'
	option enabled '0'
	option label 'API secondary'
	option wan 'uplink'
	option device 'eth2'
	option address '192.0.2.20'
	option port '443'
	option dns 'fixed'
	option mode 'observe'
	option strategy 'percentile'
	option stock '32'
```

## Verify each exit

Enable the service and set the selected target to Observe. Check the WAN, samples and cooldown before switching to `live`. Open a new outer TCP connection from the corresponding client group. [Read counters before and after](../start/verify.md) on both targets. With other traffic idle, only the selected WAN’s counters should increase.

When both WANs point to one device, keep the duplicate target disabled until you can distinguish the routes. A change to the public IP requires new measurements.

## Recover one group

Revert that target's mode or disable it to stop probing. Apply the reviewed diff, check the second group and preserve its connection state. Retain the external policy, reserved ports and existing NAT rules.
