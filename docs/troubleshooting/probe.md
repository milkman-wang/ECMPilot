# Exploration has no valid results

Check the server address and TCP port. Distinguish a lack of attempts from refused connections or successful handshakes with unusable timings.

## Check locally

```sh
ubus call ecmp-optimizer status
ubus call network.interface.wan status
```

1. Replace `wan` with the actual interface. Confirm the enabled target, `device`, IPv4 address and service state. No object just after reload can be transient. [Wait for startup](../install.md).
2. With no attempts, inspect `guard`, `pause`, `pending` and `retry_after`. A group of failures can delay this target by 15 minutes. Multiple targets share the schedule.
3. If attempts rise without valid samples, check timeouts, bind failures and retransmissions separately. Verify the listener and source restrictions on the server. Diagnose TLS and login failures separately.

## Recover and verify

Disable the target when the service rejects short connections. After correcting the address or port, check for valid measurements before reviewing [inventory](inventory.md). Keep the rate limits in place.
