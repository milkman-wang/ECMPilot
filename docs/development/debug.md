# Debug in isolation

Use a disposable router guest with a separate management interface and a controlled test server. Keep its traffic confined to the lab. Never attach a cloned guest with production WAN identities.

## Reproduce one behavior

1. Begin with a clean [signed installation](../install.md). Use one authorized endpoint and an explicit device. Record the release, kernel, mode and time source.
2. Keep one long TCP session open. Use a lab network with a known per-flow delay difference and a second run with equal delays. Verify that ordinary connections work before selection.
3. Observe exploration and cooldown. In live mode compare new arrivals, server-side source ports, `issued` and both fallback counters. Check that the long session continues to exchange data.
4. For a specific regression, isolate one condition such as a missing front slot. Compare with the previous build using the same inputs. Record unsupported conclusions separately.

## Finish cleanly

Stop issuing test traffic. [Withdraw](../start/uninstall.md) only the guest's plugin table after stopping the guest service. Confirm ordinary forwarding and shut down the guest. Retain only redacted aggregates for [contribution](contribute.md).
