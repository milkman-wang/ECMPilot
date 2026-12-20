# Plan ready inventory

The floor is the desired number of ready source ports per target. Active connections, cooling ports, unanswered retests and quality records outside the published slots are separate. Size for bursts of **new TCP sockets**.

## Refill budget

The usual cycle starts 15 minutes after a batch completes. Demand can bring it forward. Cold start explores 96 ports first, then at most 32 per additional initial batch up to 512. These ceilings for subsequent batches are shared with scheduling and capacity checks.

| Ready relative to target | Controls | Retests | Fresh |
| --- | ---: | ---: | ---: |
| Less than one quarter | 16 | 16 | 96 |
| At least one quarter, below target | 8 | 8 | 16 |
| At or above target | 8 | 8 | 0 |

## Scale up and down

A qualifying miss or sustained pressure can double the target through 32, 64 and 128. Sustained surplus for a day can halve it, down to the configured floor. A floor of 128 removes this room to shrink.

Use the [calculator](../evaluation/calculators.md#inventory) with a measured replenishment gap. Inspect `spare` alongside `available`. If total inventory is high but the next slot is empty, that connection falls back immediately. A larger floor cannot guarantee a populated first slot. [Investigate a stock gap](../troubleshooting/inventory.md).
