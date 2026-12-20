# Gains

[简体中文](../zh/luci/benefits.md) · [Metrics](../evaluation/metrics.md) · [Field results](../results.md)

Under **Gains → Summary**, choose one WAN, one target and a period spent entirely in Live mode. Check paired samples and target coverage first. Then compare milliseconds saved, percentage reduction and handshake success. Start at 24 hours or select a shorter period if little history exists.

![Synthetic results with 500 matched live handshakes and 1,536 matched retests](../assets/guide/en/benefits.png)

## Start with the denominators

- **Traffic gain** compares selected live handshakes against concurrent random TCP probes. In the example, 500 / 500 means every valid live handshake had a corresponding control window. The control count can differ from 500.
- **Probe gain** compares independent same-port retests with random probes. The 1,536 retests are a separate sample. When probe gain looks good but no traffic is counted, check whether the client opened a new connection.
- **Coverage** counts targets with paired results. One high-volume service can supply most of the handshakes. Check other WANs and targets separately.
- **Hit rate** = live assignments ÷ (live assignments + empty fallbacks + inactive fallbacks). It measures port allocation. Handshake success divides connections established by attempts. Live assignments exclude Pilot traffic.

Keep Observe, Pilot and Live periods separate. Pool availability and runtime state determine fallbacks, so they make poor controls.

## Statistics and weighting

Compare samples for the same target, WAN, outbound IP and server within each reporting period, usually 15 minutes. Gains include only periods with valid samples in both groups.

Positive gain means faster handshakes. Negative gain means slower ones. Median and P95 change the RTT display. Gain cards always compare means. A dash indicates that a percentile could not be combined reliably.

Traffic gain defaults to **By traffic**, so busy targets carry more weight. Probe gain defaults to **Equal targets**. When the results differ widely, check each target separately.

## Locate a regression

| Tab | Action | What to check |
| --- | --- | --- |
| WANs | Clear the single-target filter and compare samples and fallbacks by WAN | Different WANs can carry different services. Check the target mix first |
| Distribution | Choose a specific target, then an outbound IP if the WAN address changed | Use the histogram to spot bands, the CDF for the share at or below an RTT, and the box plot and P95 for the slow tail |
| Aging | Switch between time since verification and time since use | Positive drift means slower handshakes. Check how long it takes for the advantage to fade |
| Ranking | Choose live traffic or probes and set a minimum sample count | Check losses and coverage first. Revisit high rankings based on very few handshakes |

Check P95, retransmissions and application time to first byte even when mean RTT improves. A low gain leaves selection enabled. [Switch to Observe](manage.md) to pause assignments for that target, or disable it to stop probes. See the [calculator](../evaluation/calculators.md#benefit) and [export options](history.md).
