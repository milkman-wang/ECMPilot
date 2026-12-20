# Architecture

Routing policy picks the WAN, the kernel assigns a port and the service records handshakes. New connections never wait for a probe.

## From configuration to a new mapping

1. The init script reads `main.enabled` and supervises the core and its ucode status service. The Go core reads named UCI sections, validates the output tuple and tracks the current interface address.
2. The scheduler limits probe rate and concurrency. Before assigning a port, the pool checks existing mappings, cooldown and reservations.
3. nftables matches a new IPv4 TCP SYN on the final output device. Its NAT lookup either consumes an eligible source port or uses an ordinary one immediately. Conntrack retains the mapping.
4. Status, time windows and bounded archives feed the read APIs. A management RPC validates a versioned draft before applying it. Neither dashboard runs on the packet path.

## Source map

| Directory | Focus |
| --- | --- |
| [Core](../../packages/ecmp-optimizer/main.go) | Scheduling, reload, protection and publication |
| [Pool](../../packages/ecmp-optimizer/pool.go) and [NAT](../../packages/ecmp-optimizer/nft.go) | Reservations, slot maintenance and rule construction |
| [Management](../../packages/ecmp-optimizer/management/validate.go) | Validation, DNS policy and versioned writes |
| [Panel RPC](../../packages/luci-app-ecmp-optimizer/rpc/main.go) | Version and privilege boundary |
| [Current dashboard](../../packages/luci-app-ecmp-optimizer-next/src/App.vue) | Interactive views and drafts |

[Isolated debugging](debug.md) · [Privacy](security.md)
