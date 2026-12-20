# Database pools and RPC

`Application workers → existing WAN → authenticated TCP gateway:443 → private service`

## Count physical connections

A pool can serve thousands of queries with one handshake. Count new TCP sockets per minute on a gateway already reachable through the intended WAN. Keep the database private. Confirm health checks will not be flagged as failed logins. Exclude servers that impose penalties for short connections.

![Demonstration of service load and connection tracking usage](../assets/guide/en/monitoring.png)

## Set the initial floor

For a small connection pool, start with this disabled [single WAN template](../../examples/single-wan.uci). Use a 32-port floor, a fixed address and automatic grouping. Replace the address and device with authorized values and enable observation in LuCI. Leave retry and pool policies unchanged.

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

## Verify a physical checkout

After [activation](../start/first-target.md), open a separate client with a fresh TCP connection. Compare `issued` and the service's connection counter. Report TCP RTT, TLS setup, authentication and the first read separately. Reusing an HTTP/2 stream or checking out a warm pool entry cannot test allocation.

Return to observation if measured TCP benefit is small. Disable the target to stop probes. Close the test client only and confirm the original pool still serves requests.
