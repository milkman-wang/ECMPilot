# Frequently asked questions

## Does the same source port prove that the route stayed the same?

No. Similar handshake RTT can recur with different forward and reverse paths. A changing WAN address, upstream NAT or a hash update can change the outcome. [See the measurements](../results.md).

## Why does observation still send traffic?

It opens real TCP connections to build a baseline and isolates matching ordinary source ports. A disabled target is the right choice when you cannot probe. Probe traffic consumes bandwidth and can create server log entries.

## Does one faster probe qualify a port?

Clear bands and continuous distributions have different [selection rules](../advanced/selection.md). A successful TCP handshake alone says nothing about TLS, authentication, bandwidth or application latency.

## Why did my existing tunnel stay slow?

Conntrack preserves its mapping. Start an independent outer TCP connection with the original session still running. A new inner request can reuse a long-lived tunnel.

## Can I select a carrier or speed up UDP?

The router chooses the uplink first. Only matching new IPv4 TCP connections are eligible. UDP, IPv6 and established flows remain outside this mechanism.

## Is 2% a cutoff?

It is a reporting category. Low or negative results deserve [a comparison of paired windows](../troubleshooting/benefit.md). The plugin does not retire a target for a small gain.

## Does the router upload its history?

No telemetry service is required. Help links are opened by the reader. Files you export can contain private details. Keep them local and [redact reports](../development/security.md).
