# A new connection missed the pool

Compare the same target twice without restarting or editing it. Keep the previous connection and open an independent outer TCP connection. Record only counter deltas.

## Check locally

```sh
ubus call ecmp-optimizer status
nft list table ip ecmp_optimizer
```

1. All three counters flat? Check socket reuse, IPv6, UDP, DNAT and the actual output device. Verify the remote address and port after any proxy or DNS change.
2. An increase in `fallback_inactive` indicates no active assignment for this arrival. Check `observe`, `pilot` restrictions, warm-up, guard state and permit expiry.
3. A rise in `fallback_empty` means the slot lookup missed. Inspect [stock and cooldown](inventory.md). A rise in `issued` means the local lookup succeeded. It does not prove the upstream port or final handshake.

## Recover and verify

Correct only the mismatched target. Observe another independent connection, then [evaluate paired samples](benefit.md). Keep normal fallback available during diagnosis.
