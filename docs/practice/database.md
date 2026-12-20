# Database pools and RPC

`Application workers → existing WAN → authenticated TCP gateway:443 → private service`

## Count physical connections

One handshake can serve thousands of queries. Size the pool using new TCP connections to the gateway per minute. Keep the database private. Avoid gateways that log short probes as failed sign-ins or block their source.

![Demonstration of service load and connection tracking usage](../assets/guide/en/monitoring.png)

## Set the initial floor

For a small pool, start with the disabled [single-WAN template](../../examples/single-wan.uci). Enter the gateway address and device, set the floor to 32 and use a fixed address with automatic selection. Enable Observe in LuCI. Keep the current retry and pooling policies.

```uci
config target 'rpc_gateway'
    option enabled '0'
    option wan 'wan'
    option device 'pppoe-wan'
    option address '192.0.2.44'
    option port '443'
    option mode 'observe'
    option stock '32'
    option strategy 'auto'
    option dns 'fixed'
```

<a id="verify-a-physical-checkout"></a>

## Verify a new connection

After [switching to Live](../start/first-target.md), open a fresh TCP connection from a separate client. Compare `issued` with the server’s connection count. Measure TCP, TLS, authentication and first read separately. An HTTP/2 stream or a pooled socket can reuse the existing port.

Return to observation if measured TCP benefit is small. Disable the target to stop probes. Close the test client only and confirm the original pool still serves requests.
