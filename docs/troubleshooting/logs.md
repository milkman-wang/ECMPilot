# Missing history or stale status

Check time and storage first. Process counters and charts may cover different periods.

## Check locally

```sh
date
df -h / /tmp
logread -e ecmp-optimizer
ubus call ecmp-optimizer status
```

1. Check `updated`, `started` and `history_error` locally. A process restart resets cumulative counters. A missing object during startup differs from a stale process snapshot.
2. Check that the selected interval has closed, the target identity is unchanged and the clock is correct. The open hour may still be in RAM. Review [retention](../advanced/storage.md) for each record type.
3. A full overlay can stop new writes. Keep at least 16 MiB free beyond expected history. Avoid deleting evidence or restarting the router to force a refresh.

## Recover and verify

After freeing space, check the next completed period for new records. Mark gaps as missing. Review [security and privacy](../development/security.md) before sharing.
