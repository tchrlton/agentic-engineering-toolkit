# Context and usage

## Keep context lean

Make the mandatory startup reading small and let everything else load on demand. Current models rarely run out of context, so keep it lean for cost, focus and hosts with smaller windows. See [Guardrails](GUARDRAILS.md#7-context-guidance-with-the-right-reason).

- **Startup.** Require only a short index of where detail lives and a current-state note with the branch, objective, latest result and next action. Link to detail by name. Read both once, and again only when their inputs change.
- **Code.** Search for the symbol, then read its definition and callers by line range. A truncation warning means narrow the query. Do not page through the remainder.
- **Commands.** Run noisy checks through a summarizer that prints a label, exit status, elapsed time and revision, then the first failing assertion with a few lines around it. Keep the full log on disk and read a slice only when those facts are not enough. A summary that can hide a failure or a non-zero exit is a defect.
- **Measured example.** One project cut its mandatory startup reading from 11,463 to 2,205 characters, 81% shorter, by moving detail behind an index. These are characters, not tokens, from one project. They show reading volume, not answer quality or cost.

The toolkit's `tools` module has scripts for this: `brief.mjs` summarizes a command and `focus.mjs` prints one definition or line range.

## When to check context

At **65–70%** of the context window, look for repeated file reads, long logs and large images. Near **80%**, save the current result, evidence location, remaining uncertainty and next action in the handoff. Continue the work. Use these thresholds as reminders. A coordinator thread that reached 95% needed six compactions, so split the next batch or write the handoff before 80% rather than relying on compaction.

For a substantial milestone, run the [local Codex audit](#local-codex-audit).

## Read usage figures carefully

| Figure | How to read it |
|---|---|
| Cached input | A reused prefix. It still counts toward cumulative input and the context window. In one long run about 99% of cumulative input was cached. |
| Uncached input | New text the model had to read. The most useful reading-cost signal when compared per accepted outcome. |
| Output | Includes reasoning. Do not add reasoning on top. |
| Context | The largest single input, which drives compaction. It is not a running total. |
| Active and elapsed time | Active time includes tools and waits. Elapsed time includes owner pauses. Tasks and hosted runs overlap, so durations cannot be summed into wall time. |
| Estimate and measurement | A scenario such as "if half the large reads shrank" is an estimate. A counted before and after is a measurement. Label which one you quote. |

Do not convert either into dollars, allowance or effort without a source. To test a change, compare two similar slices on the same model, build mode and hardware. Record accepted outcomes, uncached input, output, peak context, compactions, tool characters, retries and owner rework. Keep the change only if quality holds and effort falls.

## Audits

Keep one owner for integration, judgment and shared notes. Use existing commands before building tools. Script repeated measurements or checks when they save work. Return a short summary with paths to local evidence and review exceptions in detail. Keep visual and motion review for art. Run competing benchmarks one at a time.

## Working targets

- When delegation is requested, give each helper a fresh brief with exact symbols or file ranges, known facts, change boundaries and one useful check. Leave integration to the parent. Reuse each result.
- Aim for 25–35k peak input on bounded research and 35–50k on implementation when practical. Prefer smaller tasks and concise output. Exceed the ranges when correctness or the requested scope requires it.
- Context is rarely the hard limit on current models, which compact on their own. Keep these targets for cost, focus and hosts with smaller windows: one recorded session reached 90% of a 258,400-token window. Subagents are for parallel work, noisy output and independent review, not for saving context.
- At a natural break before a configured compaction point, keep the current outcome, evidence, decision, risks and next step together. Avoid breaking a matched comparison. Elsewhere narrow reads around 65% and checkpoint by 80%. Stay with warm work. After a long idle gap in a completed large session, prefer a compact handoff for an authorized fresh start. Never create a thread solely to save tokens.

## Local Codex audit

At a substantial milestone involving delegation or context pressure, use this once when the host exposes local Codex rollouts. Run from the project checkout. Skip if unavailable. This is separate from routine closeout.

```powershell
node "$HOME/.agent-workflow/session-usage.mjs"            # completed turns, for a handoff
node "$HOME/.agent-workflow/session-usage.mjs" --current  # active turn, provisional
```

For explicitly requested comparisons across independent local sessions, run from their shared checkout. Pass a comma-separated list of their verified local Codex UUIDs with `--sessions=$ids --turns=1 --json`. Keep IDs private. T3 thread identifiers are different. The command returns completed turns in argument order, excludes children, and rejects duplicates or missing and wrong-checkout records. Group different checkouts separately. `largeOutputs` counts tool responses above 20,000 text characters and `largeChars` sums those characters. Use them to find broad reads, never as billing estimates.

For a requested multi-topic review, assign each question once. Give technical researchers the baseline, relevant symbols and a small set of exact evidence paths. Reserve an unannotated route for an independent visual critic. Filter web output to relevant passages and apply a shared output budget to batched reads before printing. Return evidence, an action or a reason to defer, the smallest useful check and direct sources. The integrator reconciles disagreements and marks shipped work before assigning implementation.

The default covers completed parent turns. Use `--turns=3` for the first three or `--from=4 --turns=6` for turns four through six. `--current` reports the active parent turn through the latest saved record. Add `--json` for exact fields. Direct children are grouped by their start time. A child spanning turns is attributed to its starting turn. Active results are provisional.

Compare similar work and hardware. Track uncached input, peak input relative to the window, tool volume, compactions, verification and quality. Total input includes repeated cached context. Output includes reasoning. These counts do not establish cost or time saved. Keep transcripts, IDs and machine paths out of project notes. Never start another agent just to measure usage.
