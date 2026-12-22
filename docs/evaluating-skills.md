# Evaluating a skill

Use the same fixture in two fresh sessions. First name the skill explicitly, then repeat without naming it. Keep the rubric hidden until scoring. Record unknown when automatic selection is not observable. Check an unrelated spelling request for unnecessary activation. Compare similar accepted outcomes across multiple trials.

Record for each run:

| Field | Named explicitly | Selected automatically |
|---|---|---|
| Client and version | | |
| Executed model and effort | | |
| Observed skill | | |
| Build and fixture | | |
| Elapsed seconds | | |
| Uncached input tokens | | |
| Output tokens | | |
| Unnecessary edits | | |
| Human interventions | | |
| Missed defects | | |
| Evidence or reason for rejection | | |
| Correctness | | |

Write a case as a request, as the user would phrase it, and an assessment you keep out of the prompt. `packs/gamedev/catalog.json` has twelve examples.

## Before adopting someone else's skill

- Pin the exact revision, keep the license and record both in `THIRD-PARTY.md`.
- Read every file, including scripts and references. Preserved upstream files are provenance, not instructions.
- Check what triggers it, how many agents or model calls it starts, and whether it assumes tools you don't have.
- Require explicit invocation for anything expensive.
- Re-review an upgrade instead of overwriting your adaptation.
