---
name: eval
description: Compare agent performance across matched task trials.
---

# Compare agent performance across matched task trials

Freeze the fixture revision and acceptance check before comparing variants. Include one negative case. Record observed actions, delivered artifacts, missed requirements, elapsed time and interventions per attempt. Use the toolkit eval runner when available. Report sample sizes, failures and unknowns. Never count a simulated result as live evidence.

Try a plausible but wrong output against the grader first. Separate observed routing from content quality. Report first-trial, any-trial and all-trials success per case. Keep failed attempts in resource totals.

Preview cases × variants × repeats before live collection. Start with at most ten attempts total and expand only with an explicit budget. Count each trial against the shared launch limit. Stop on the first quota or rate-limit error, save results and resume only missing work after recovery. Use the toolkit collector's `--preview`, `--max-trials` and `--resume` when available. Never switch billing routes to finish a batch.
