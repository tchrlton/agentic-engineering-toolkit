# Context and usage

## Keep context lean

Make the mandatory startup reading small and let everything else load on demand. Load detail when it changes the decision. See [Guardrails](GUARDRAILS.md).

- **Startup.** Use the project index to find relevant detail. On resumption, compare the handoff with the branch and current result.
- **Code.** Search for the symbol, then read its definition and callers by line range. A truncation warning means narrow the query. Do not page through the remainder.
- **Commands.** Run noisy checks through a summarizer that prints a label, exit status, elapsed time and revision, then an available failing assertion with a few lines around it. Keep the full log on disk and read a slice only when those facts are not enough. A summary that can hide a failure or a non-zero exit is a defect.

The toolkit's `tools` module has scripts for this: `brief.mjs` summarizes a command and `focus.mjs` prints one definition or line range.

## When to check context

When logs crowd out requirements or the host signals compaction, save the acceptance case, evidence, open risk and next command. Use the [local Codex audit](#local-codex-audit) only where relevant and authorized.

## Read usage figures carefully

| Figure | How to read it |
|---|---|
| Cached input | A reused prefix. It still counts toward cumulative input and the context window. |
| Uncached input | New text the model had to read. The most useful reading-cost signal when compared per accepted outcome. |
| Output | Check whether reasoning is already included before adding any breakdown. |
| Context | Peak input is a proxy for context pressure. It is not a running total. |
| Active and elapsed time | Active time includes tools and waits. Elapsed time includes owner pauses. Tasks and hosted runs overlap, so durations cannot be summed into wall time. |
| Estimate and measurement | A scenario such as "if half the large reads shrank" is an estimate. A counted before and after is a measurement. Label which one you quote. |

Do not convert usage figures into dollars, allowance or effort without a source. To test a change, compare two similar slices on the same model, build mode and hardware. Record accepted outcomes, uncached input, output, peak context, compactions, tool characters, retries and owner rework. Keep the change only if quality holds and effort falls.

## Audits

Keep one owner for integration, judgment and shared notes. Use existing commands before building tools. Script repeated measurements or checks when they save work. Return a short summary with paths to local evidence and review exceptions in detail. Run competing benchmarks one at a time.

## Local Codex audit

At a substantial milestone involving delegation or context pressure, use this once when the host exposes local Codex rollouts. Run from the project checkout. Skip if unavailable. This is separate from routine closeout.

```powershell
node "$HOME/.agent-workflow/session-usage.mjs"            # completed turns, for a handoff
node "$HOME/.agent-workflow/session-usage.mjs" --current  # active turn, provisional
```

For explicitly requested comparisons across independent local sessions, run from their shared checkout. Pass a comma-separated list of their verified local Codex UUIDs with `--sessions=$ids --turns=1 --json`. Keep IDs private. T3 thread identifiers are different. The command returns completed turns in argument order, excludes children, and rejects duplicates or missing and wrong-checkout records. Group different checkouts separately. `largeOutputs` counts tool responses above 20,000 text characters and `largeChars` sums those characters. Use them to find broad reads, never as billing estimates.

The default covers completed parent turns. Use `--turns=3` for the first three or `--from=4 --turns=6` for turns four through six. `--current` reports the active parent turn through the latest saved record. Add `--json` for exact fields. Direct children are grouped by their start time. A child spanning turns is attributed to its starting turn. Active results are provisional.

Compare similar work and hardware. Track uncached input, peak input relative to the window, tool volume, compactions, verification and quality. Total input includes repeated cached context. Check the provider definition of output. These counts do not establish cost or time saved. Keep transcripts, IDs and machine paths out of project notes. Never start another agent just to measure usage.
