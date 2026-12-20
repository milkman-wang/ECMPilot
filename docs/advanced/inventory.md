# Plan ready inventory

Size the pool for bursts of **new TCP connections**. The floor is the number of source ports you want ready for each target. Count active, cooling, pending and spare ports separately.

## Refill budget

A new batch normally starts 15 minutes after the previous one finishes. Demand can trigger an earlier refill. Warm-up starts with 96 ports and can add batches of up to 32, for a total of 512. The table shows the limits for routine batches.

| Ready relative to target | Controls | Retests | Fresh |
| --- | ---: | ---: | ---: |
| Less than one quarter | 16 | 16 | 96 |
| At least one quarter, below target | 8 | 8 | 16 |
| At or above target | 8 | 8 | 0 |

## Scale up and down

A qualifying miss or sustained pressure can double the target through 32, 64 and 128. Sustained surplus for a day can halve it, down to the configured floor. A floor of 128 removes this room to shrink.

Enter the measured time between refills in the [calculator](../evaluation/calculators.md#inventory). Check both `available` and `spare`. A connection falls back if the next slot is empty, even when later slots contain usable ports. [Investigate a stock gap](../troubleshooting/inventory.md).
