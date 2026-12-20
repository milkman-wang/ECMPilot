# A gateway with a changing address

`Client → selected WAN → gateway.example.org → one public A record`

## Check which address moves

A change to the WAN IPv4 invalidates learned ports. A change to the remote A record changes the destination itself. The gateway must stay under the same owner's control, with permission covering future addresses. Use a trusted resolver that returns real, unique A records over TCP. A rotating CDN or Fake IP is unsuitable.

![DNS review showing the saved address and the newly observed value](../assets/guide/en/dns.png)

## Start with notification

Choose `notify` and a 30-minute DNS interval. A notification leaves the last address unchanged while you verify ownership and update external routing separately. Use a small stock floor of 32 during relearning. Replace the sample name, address and device together before enabling.

[Download example](../../examples/dynamic-dns.uci) · Service and targets are disabled. Replace reserved addresses and device names before enabling.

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

Choose `auto` only where all possible answers are authorized and routing follows the change independently. Two identical, unique, acceptable answers must be separated by at least the configured interval. Errors, multiple answers and conflicts leave the prior address in place.

## Recover

Disable the target during an ownership dispute. Once confirmed, restore a trusted address with `fixed` and verify the selected WAN before enabling it again. Never roll back to a reassigned IP merely because it appears in a saved version.
