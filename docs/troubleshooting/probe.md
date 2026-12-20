# Exploration has no valid results

Distinguish no attempts, rejected connections and successful connections with invalid timing. Use the remote TCP port on an endpoint you have permission to test.

## Check locally

```sh
ubus call ecmp-optimizer status
ubus call network.interface.wan status
```

1. Replace `wan` with the actual interface. Confirm the enabled target, `device`, IPv4 address and service state. No object just after reload can be transient. [Wait for startup](../install.md).
2. With no attempts, inspect `guard`, `pause`, `pending` and `retry_after`. A group of failures can delay this target by 15 minutes. Multiple targets share the schedule.
3. If attempts rise without valid samples, check timeouts, bind failures and retransmissions separately. Ask the owner to verify the service listener and source policy. A TLS or login failure is a separate layer.

## Recover and verify

Disable the target if probes are unwelcome. After correcting an authorized endpoint, expect valid exploration samples before [inventory](inventory.md) becomes available. Preserve the rate limits.
