# Helper brief

Delegate one bounded question or change.

```text
Question or change: <one sentence>
Base: <commit or branch>
Known facts: <what is established, so the helper does not rederive it>
Paths or symbols: <exact files, functions or line ranges you own>
Fixed constraints: <interfaces, data rules and what must not change>
Permitted edits: <only these paths>
Acceptance check: <one focused command or observable result>
Return: changed files, check result with a short failure tail, uncertainties and next action, in at most eight bullets.
Do not: start helpers, wait on CI, run broad suites or paste raw logs.
```
