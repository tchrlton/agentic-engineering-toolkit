# Case studies

Measured runs from one game project. They show what to measure, not what to expect.

## What a visual implementation and merge used

16 completed turns · 15 December 2026 · 90.1% peak context

| Measure | Reading |
|---|---|
| Peak context | 232,748 / 258,400 |
| Uncached input | 406,396 tokens |
| Tool calls | 164 |
| Tool output | 486,864 characters |
| Images | 22 |
| Compactions | 0 |

Across those turns, 26,334,651 input tokens included 25,928,255 cached tokens. Output totaled 58,294 tokens including reasoning. Peak context measures the largest single input. These figures alone cannot establish cost or savings.

**Next comparison.** Start with one contact sheet. Open full-size images only for details the sheet cannot resolve. Record the build, run label and unresolved differences once. On similar work and hardware, compare peak context and uncached input alongside defects caught and checks completed.

## What a 34-turn coordinated run used

This run is separate from the 16-turn example above.

34 completed turns · parent audit · 95.2% peak context

| Measure | Reading |
|---|---|
| Peak context | 245,999 / 258,400 |
| Compactions | 6 |
| Tool calls | 1,274 |
| Images | 137 |

The coordinator reached the window limit and compacted six times. The audit noted repeated Git status checks by several workers and a dated replay suggestion that outlived the integration result. These are observations from one run, with no estimate of money or time saved.

**Next run.** Near 80% context, record the next action and evidence at a natural break. Ask each helper for a compact handoff, and let the coordinator keep only the newest results.
