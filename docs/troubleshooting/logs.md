# Missing history or stale status

Check time and storage before clearing anything. A counter from the process and a chart of completed windows can legitimately cover different intervals.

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

After restoring space, check the next completed interval for new rows. Record missing coverage explicitly. Share only the error category, versions and redacted aggregate counts.
