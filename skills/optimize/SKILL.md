---
name: optimize
description: Reduce measured agent cost or latency without weakening acceptance checks.
---

# Reduce measured agent cost or latency without weakening acceptance checks

Pick one bottleneck from measured runs. Hold model, fixture and acceptance checks constant. Change one variable such as tool output size. Compare repeated trials including retries and rejected results. For filtered output, replay one passing and one failing run first, and check exit code, first failure, location and counts before size. Revert the proposal if quality falls. Report observed deltas separately from estimates.
