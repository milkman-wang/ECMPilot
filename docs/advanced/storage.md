# History and storage

For gaps in recent charts, check the router clock, selected period and last reporting time. A restart can lose entries from the current hour that have yet to reach persistent storage.

## Retention targets

| Records | Days |
| --- | ---: |
| Resource samples and individual port events | 7 |
| Target intervals and port summaries | 30 |
| Daily rollups and events | 90 |

System and traffic history share 64 MiB. Port records have a separate 64 MiB limit. Writes leave 16 MiB free. Allow at least 144 MiB after installation for full retention, plus space for upgrades. Older files may expire early under storage pressure.

<a id="know-what-is-private"></a>

## Storage locations and recovery

The core stores history in `/etc/ecmp-optimizer/history`, working records in `/var/run/ecmp-optimizer/history` and up to ten earlier configurations in `/etc/ecmp-optimizer/versions`. Clearing history is irreversible. For missing data, [check logs](../troubleshooting/logs.md) first. Review [security and privacy](../development/security.md) before sharing records.
