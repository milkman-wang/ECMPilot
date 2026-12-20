# What changed in a live network

[简体中文](zh/results.md) · [How ports qualify](design.md) · [Tested systems](compatibility.md)

A short field observation of an earlier deployment of the selection algorithm covered 24 fixed TCP endpoints on three uplinks. It measured handshake latency, allocation and fallback. The public v1.0.0 packages were evaluated separately in an isolated network.

**3,626 of 3,636 matching connections received a preferred port.** The other ten used ordinary ports when a live lookup missed. All 3,636 received a handshake response, four involved retransmission and no port conflicts were reported. Of 2,104 graded independent retests, 1,958 passed again (93.06%).

## Handshake RTT

| Uplink | Targets | Preferred / new | Hit rate | Valid preferred / control RTTs | Mean reduction | Reduction |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 15 | 2,550 / 2,560 | 99.61% | 2,269 / 1,301 | 2.83 ms | 4.72% |
| B | 7 | 966 / 966 | 100% | 864 / 528 | 1.78 ms | 2.72% |
| C | 2 | 110 / 110 | 100% | 94 / 176 | 4.50 ms | 3.50% |
| All | 24 | 3,626 / 3,636 | 99.72% | 3,227 / 2,005 | 2.60 ms | 4.15% |

Mean and median handshake RTT were lower on all 24 targets. On 21 targets either the mean or the median improved by at least 2%. This is an effect-size threshold. It does not establish statistical significance. P95 improved on 23 targets and rose by 0.748 ms on one. Uplink C has far fewer business samples than A or B.

## How to read the numbers

- Connection counters span 2 h 41 min 03 s. Two matched capture windows cover 2 h 22 min 03 s. The windows include 3,230 preferred and 2,008 random-control handshakes. Three retransmissions in each group were excluded from RTT calculations. Eight ordinary fallbacks in those windows were kept separate.
- Each target's reference was its random ordinary-range TCP probes during the capture windows. Real traffic was never diverted into a control group. The reduction in milliseconds is the control mean minus the observed preferred mean. The relative reduction divides that difference by the corresponding control mean.
- Both reductions are averaged across targets using the count of valid preferred business handshakes as weights. This gives a busy target more influence. The percentages are computed per target before weighting.
- Target names, addresses, ports, exact timing and raw traffic records are omitted. All dashboard screenshots use illustrative data.

A SYN-ACK establishes neither application availability nor the route taken. Probe timing, upstream NAT, traffic mix and return paths can bias this comparison. A longer run could produce different results. Track fallback, failures and P95 alongside the mean on your own permitted endpoints.
