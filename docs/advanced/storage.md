# History and storage

The open hour is held in runtime storage. A reboot can lose unflushed data. Empty recent charts can also mean that a measurement interval has not closed. Check the router clock and selected time range first.

## Retention targets

| Records | Days |
| --- | ---: |
| Resource samples and individual port events | 7 |
| Target intervals and port summaries | 30 |
| Daily rollups and events | 90 |

System and business history share 64 MiB. Port files have their own 64 MiB. Older files can disappear earlier under pressure. Persistent writes preserve 16 MiB of free space. Budget at least 144 MiB free after installation for full history, plus room for upgrades. Consider flash endurance.

## Know what is private

`/etc/ecmp-optimizer/history` contains persisted metrics. `/var/run/ecmp-optimizer/history` contains working records. `/etc/ecmp-optimizer/versions` stores up to 10 previous managed configurations, separate from history. Clearing history is destructive. Avoid it when diagnosing gaps. Use [log checks](../troubleshooting/logs.md) and export only approved aggregates.
