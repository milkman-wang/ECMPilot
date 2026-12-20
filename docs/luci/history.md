# History and exports

[简体中文](../zh/luci/history.md) · [History and storage](../advanced/storage.md) · [Troubleshoot logs](../troubleshooting/logs.md)

Start with port records for a single connection or system events when several services change at once. To recover configuration, open [Saved versions](settings.md).

## Find the right records

| Question | Where to look | What to check |
| --- | --- | --- |
| When did this target begin falling back? | Target details → Events | Filter by event type. Check pool exhaustion, conflicts, retests and subsequent recovery |
| Did several services slow down together? | Monitor → Events | Compare rate limits, protection pauses, recovery and WAN changes. Global events may have no target |
| How did a particular source port perform? | Target details → Port pool → select a port | Inspect retests and traffic, then the daily summary |
| How did gains and stock change? | Overview or Gains | Set the period and open the chart data table. Compare samples and fallbacks |
| Does the archive cover the dates? | Monitor → Resources → Storage | Check space and retention. The same information is available in Settings → Storage |

![An example target's event history with event filter, timestamp, target ID and event details](../assets/guide/en/history.png)

Events record changes. The list may show a display name while an event uses the target ID. Check the WAN, server address and port before comparing similar names.

## Understand gaps and time zones

The browser displays local time. Daily totals use the router's local day boundary. Export timestamps are UTC with a trailing `Z`. Align time zones first. The first and last buckets may be partial. Check both the reporting cutoff and the actual archive dates.

The core aggregates resources by minute and normally closes a target window every 15 minutes. It caches the current hour temporarily and writes to persistent storage on the hour or during a clean shutdown. Power loss can leave a gap. After a restart, check history storage under **Health** and verify the router clock.

| Store | Intended retention |
| --- | --- |
| System and traffic, 64 MiB | Minute-level resources for 7 days, gains and stock for 30 days, daily totals and events for 90 days |
| Port history, 64 MiB | Individual records for 7 days and summaries for 30 calendar days |

Each store has its own cap. Actual coverage can be shorter. A 30-day query cannot restore expired minute-level data. The event selector in LuCI covers up to 30 days despite longer retention. For older events see the [read-only API reference](../reference/cli.md). Leave missing intervals blank.

## Export data for analysis

1. Select **Export** under **Gains** or **Monitor**. Choose CSV or JSON and select **Gains** or **Probe cost**.
2. Select a WAN, target and grouping. Start with 15-minute intervals by target to compare samples and fallbacks in a common window. Other options are the entire period, 1 h, 6 h and 1 d.
3. For gains include Gain, Samples and Assignments. Record the selected weighting separately. For probe cost check bytes in and out, metered attempts and coverage. Use the [aggregation rules](../evaluation/metrics.md) when combining time windows. A simple average of percentages gives each window the same influence.
4. **Hide WAN IP** removes only the outbound address. Check the remaining fields against [security and privacy guidance](../development/security.md) before sharing.

Exports contain aggregates and cannot restore settings or full history. **Clear history** permanently deletes local records. For read failures, check the logs first.
