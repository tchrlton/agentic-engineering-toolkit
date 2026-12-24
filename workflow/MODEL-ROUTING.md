# Model routing

Keep the user's selection. When asked to choose, check available models, tool access, input types and effort settings on the actual host. The role templates omit model and effort pins. Confirm the resulting choice before relying on it. If a requested model is unavailable, report that limitation.

## Choose by the unresolved question

| Codex / Claude role | When useful | Evidence to request |
|---|---|---|
| research_scout / research-scout | A bounded fact or file lookup | Primary reference, relevant line and uncertainty |
| implementation_worker / implementation-worker | An agreed change with narrow ownership | Diff and focused check |
| visual_analyst / visual-analyst | Compare supplied images with a vision-capable model | Visible difference at a matched viewport and state |
| specialist / specialist | Resolve a difficult tradeoff | Options, counterexample and recommendation |
| deep_investigator / deep-investigator | Distinguish competing explanations | Reproduction and evidence ruling alternatives out |

Use [coordination](COORDINATION.md) only for authorized delegation. A role describes work. Host permissions control access. Check [Claude subagents](https://code.claude.com/docs/en/sub-agents) or [Codex subagents](https://developers.openai.com/codex/subagents/) before customizing a role. Keep local pins in your own configuration and review differences before replacing managed files.

## Compare a change

Start with a task the current setup missed. Keep the fixture, tools, budget and acceptance check fixed. Change one setting at a time. Include a routine case to detect regressions. Record requested and executed model separately, effort if observable, retries, accepted outcomes and review time. Treat missing telemetry as unknown. Keep the cheaper option only if the required checks still pass. See [usage](CONTEXT.md).
