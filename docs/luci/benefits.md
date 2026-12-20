# Gains

[简体中文](../zh/luci/benefits.md) · [Metrics](../evaluation/metrics.md) · [Field results](../results.md)

Under **Gains → Summary**, choose one WAN, one target and a period spent entirely in Live mode. Check paired samples and target coverage first. Then compare milliseconds saved, percentage reduction and handshake success. Start at 24 hours or select a shorter period if little history exists.

![Synthetic results with 500 matched live handshakes and 1,536 matched retests](../assets/guide/en/benefits.png)

## Start with the denominators

- **Traffic gain** compares selected live handshakes against concurrent random TCP probes. In the example, 500 / 500 means every valid live handshake had a corresponding control window. The control count can differ from 500.
- **Probe gain** compares independent same-port retests with random probes. The 1,536 retests are a separate sample. When probe gain looks good but no traffic is counted, check whether the client opened a new connection.
- **Coverage** counts targets with paired results. One high-volume service can supply most of the handshakes. Check other WANs and targets separately.
- **Hit rate** = live assignments ÷ (live assignments + empty fallbacks + inactive fallbacks). It measures port allocation. Handshake success divides connections established by attempts. Live assignments exclude Pilot traffic.

The illustration uses synthetic data. For field measurements, keep Observe, Pilot and Live periods separate. Operational state and stock determine which flows fall back, so they make unsuitable controls. TCP probes and application connections are different populations. This comparison cannot establish a randomized traffic A/B result.

## Statistics and weighting

Pairing happens within a target, WAN, outbound address, remote endpoint and reporting window. A window normally spans 15 minutes. One probe batch belongs to its completion window. Across windows for one target, both group means use the same weight, the number of paired traffic samples or retests in each window.

**Reduction = (paired random mean − paired preferred mean) ÷ paired random mean × 100%.** A positive value is faster. A negative value is slower. Median and P95 change the corresponding RTT statistics. Gain cards continue to use paired means. Percentiles without enough data to merge reliably appear as a dash.

Across targets, traffic gain defaults to **By traffic**, weighting each target's reduction by its matched live sample count. Probe gain defaults to **Equal targets**, giving each eligible target one vote. By traffic on the probe card uses matched retest counts. Large differences between weighting methods warrant a per-target comparison.

## Locate a regression

| Tab | Action | What to check |
| --- | --- | --- |
| WANs | Clear the single-target filter and compare samples and fallbacks by WAN | Different WANs can carry different services. Check the target mix first |
| Distribution | Choose a specific target, then an outbound IP if the WAN address changed | Use the histogram to spot bands, the CDF for the share at or below an RTT, and the box plot and P95 for the slow tail |
| Aging | Switch between time since verification and time since use | Bucket edges are 0, 5, 10, 15, 30, 45 and 60 minutes. Drift equals current RTT minus the corresponding earlier RTT. Positive drift means slower handshakes |
| Ranking | Choose live traffic or probes and set a minimum sample count | Check losses and coverage first. Revisit high rankings based on very few handshakes |

Record worse P95, retransmissions or application first-byte time even when mean RTT improves. A low gain leaves selection enabled. [Switch to Observe](manage.md) to pause assignments on that WAN, or disable the target to stop probes. See the [local calculator](../evaluation/calculators.md#benefit) and [export options](history.md).
