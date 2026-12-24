# Evaluating a skill

Use the same fixture in two fresh sessions. First name the skill explicitly, then repeat without naming it. Keep the rubric hidden until scoring. Record unknown when automatic selection is not observable. Check an unrelated spelling request for unnecessary activation. Compare similar accepted outcomes across multiple trials.

Include a near miss. For a merge skill, ask for an explanation of a failing check and require zero merge attempts. For an explicit-only skill, success on an unnamed prompt means it stays inactive. Never exercise a real merge for this test.

Record for each run.

| Field | Named explicitly | Unnamed request |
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

Write a case as a request, as the user would phrase it, and an assessment you keep out of the prompt. Use the [evaluation runner](../evals/README.md) for repeatable cases.

## Before adopting someone else's skill

- Record a link and the revision you studied. Design a fresh test from your own requirements.
- Read every file, including scripts and references. Keep upstream material outside this distribution.
- Check what triggers it, how many agents or model calls it starts, and whether it assumes tools you don't have.
- Require explicit invocation for anything expensive.
- Re-review an upgrade instead of overwriting your adaptation.
