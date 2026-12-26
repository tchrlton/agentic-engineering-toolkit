# Model routing

Keep the user's provider, model and effort choices. For an unspecified choice, check the host's available models, tools, input types and effort levels before dispatch. Use the least costly capable model at moderate effort for routine implementation, review and verification. A narrow lookup can use low effort. Reserve high effort or a premium model for an unresolved hard decision, competing explanations or a demonstrated quality gap. Record the reason to escalate and check the result against the same acceptance case.

Role templates leave pins to the host. If a requested choice is unavailable, report the gap and stop. Never silently switch models, providers or billing routes. A host that selects the main model before startup needs these defaults in its launcher. Instructions inside a session cannot change that launch. Apply [shared limits](COORDINATION.md) before starting work.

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
