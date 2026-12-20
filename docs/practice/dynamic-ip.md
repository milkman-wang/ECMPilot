# A gateway with a changing address

`Client → selected WAN → gateway.example.org → one public A record`

## Check which address moves

A change to the WAN IPv4 address invalidates the pool. A change to the gateway’s A record requires a new destination. Use a trusted resolver over TCP and check for a single public IPv4 answer. Avoid rotating CDNs and Fake IPs.

![DNS review showing the saved address and the newly observed value](../assets/guide/en/dns.png)

## Start with notification

Select `notify`. The default interval is 30 minutes. The old address stays in place while you check the new address and update any external routes. Start with a 32-port floor during relearning.

[Download example](../../examples/dynamic-dns.uci) · Both the service and the target are disabled. Replace the hostname, address and device before enabling.

```uci
# Replace all example values before enabling. Keep existing routing policies.
config service 'main'
	option enabled '0'
	option mode 'observe'
	option stock '32'
	option dns_interval '30'
	option resolver '127.0.0.1:53'

config target 'dynamic'
	option enabled '0'
	option wan 'wan'
	option device 'pppoe-wan'
	option address '192.0.2.60'
	option port '443'
	option mode 'observe'
	option strategy 'auto'
	option dns 'notify'
	option domain 'gateway.example.org'
```

## Follow a change

Check the new address against the service and the existing routing policy. Suspend probing if the old address is no longer yours. Review the proposed endpoint, apply it and verify fresh probes and a new independent TCP connection. Existing sessions retain their old mapping.

Use `auto` only when the gateway stays under the same control and routing can follow address changes. Two checks at least one interval apart must return the same single valid answer. Errors, multiple answers and conflicts keep the previous address.

## Recover

Disable the target during an ownership dispute. Once confirmed, restore a trusted address with `fixed` and verify the selected WAN before enabling it again. Never roll back to a reassigned IP merely because it appears in a saved version.
