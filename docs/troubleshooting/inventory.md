# Available stock stays at zero

Check the mode first. Observation can have candidates and usable reserve with no published slots. A gap at the next slot can also cause a fallback even when other slots are ready.

## Check locally

```sh
ubus call ecmp-optimizer status
```

1. Compare `available`, `spare`, `cooling`, `candidates` and `stock` for one target. No measurements leads to [probe diagnosis](probe.md).
2. A recent start, uplink change or reuse needs Conntrack release and a 125-second cooldown. Continuous distributions require independent retesting and another cooldown. A retry timer can extend both.
3. Look for repeated bursts near a low-water mark. Check excluded ranges, occupied entries and the change in `fallback_empty`. A snapshot several minutes later cannot describe the exact cursor at issue time.

## Recover and verify

Use the [sizing guide](../advanced/inventory.md) before raising one floor. Confirm new assignments resume and fallbacks subside under comparable demand. Never force reuse by clearing connection tracking.
