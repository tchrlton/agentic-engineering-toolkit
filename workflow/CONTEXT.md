# Context and usage

## Keep context lean

Make the mandatory startup reading small and let everything else load on demand. Load detail when it changes the decision. See [Guardrails](GUARDRAILS.md).

- **Startup.** Use the project index to find relevant detail. On resumption, compare the handoff with the branch and current result.
- **New pass.** Prefer a fresh context when the host supports it and the launch is authorized. Carry the acceptance case, scope and permissions, revision, latest evidence, unresolved risk and exact next command. Link older material and load only what the next decision needs. Avoid history forks and transcript replay by default. The host controls inherited context, startup files and compaction. If it forces reuse, checkpoint and continue from that summary.
- **Code.** Search for the symbol, then read its definition and callers by line range. A truncation warning means narrow the query. Do not page through the remainder.
- **Commands.** Run noisy checks through a summarizer that prints a label, exit status, elapsed time and revision, then an available failing assertion with a few lines around it. Keep the full log on disk and read a slice only when those facts are not enough. A summary that can hide a failure or a non-zero exit is a defect.
- **Images.** Start with one contact sheet. Open a full-size image only for a detail the sheet cannot resolve, and record the build and unresolved differences once.
- **Helpers.** Ask each helper for a compact handoff. The coordinator keeps the newest result and retires older requests it replaces. Agree who checks shared state, so several workers do not repeat the same status check.
- **Repeats.** Start long work once and wait for its completion event. Before repeating a check, see whether an earlier result still applies. See [reuse](VERIFICATION.md#reuse-a-result-only-while-its-inputs-match).

The toolkit's `tools` module has scripts for this. `brief.mjs` summarizes a command or a saved log, `focus.mjs` prints one definition or line range, and `inputs.mjs` says whether an earlier run still matches the files.

## Evaluate an output filter

A filter shortens command output before the agent reads it. It can also remove the one line that mattered. First remove avoidable calls and ask the command itself for less, such as `--stat`, `-l` or one test file. Then test a filter on the commands, shell and host you really use.

1. **Measure reach.** Count which commands your agents run with the [command audit](#command-audit). A filter that never sees your compound commands cannot help with them. Reach is not savings.
2. **Replay a passing run and a failing run.** The passing one catches a filter that breaks a working command. Use a copy with its own dependencies, because a shared `node_modules` link lets a package manager change the original.
3. **Compare facts before size.** Check each of these against the raw output: exit code, first failure, file and line, and every count, including skipped and flaky.
4. **Check the encoding.** Windows PowerShell 5.1 redirects write UTF-16. A tool that expects UTF-8 can report nothing found.
5. **Prove the way back.** You need an exact bypass for one command and the full raw log afterwards. Keep exact output for patches, machine-readable formats and final review.
6. **Treat the tool's savings counter as a claim.** Compare matched tasks, including follow-up reads, retries, latency and missed failures. Smaller output is not lower cost until the bill or accepted outcomes show it.

Prefer a wrapper you call by name over a hook that rewrites commands invisibly. Recheck after a version change, and avoid filtering the same output twice.

**Our trials.** We tested RTK and Context Mode on one Windows setup and adopted neither. See [tried and not adopted](https://github.com/tchrlton/agentic-engineering-toolkit/blob/main/research/not-adopted.md) for what worked, what failed and what would change the decision. Run the six steps on yours.

## When to check context

When logs crowd out requirements or the host signals compaction, save the acceptance case, evidence, open risk and next command. Near 80% of the window, do this at the next natural break instead of waiting for a compaction. Use the [local Codex audit](#local-codex-audit) only where relevant and authorized.

## Read usage figures carefully

| Figure | How to read it |
|---|---|
| Cached input | A reused prefix. It still counts toward cumulative input and the context window. |
| Cache writes | Record separately from ordinary input and reads. A large first write can include instructions, tools and history. It does not identify which source dominated. |
| Uncached input | New text the model had to read. The most useful reading-cost signal when compared per accepted outcome. |
| Output | Check whether reasoning is already included before adding any breakdown. |
| Context | Peak input is a proxy for context pressure. It is not a running total. |
| Active and elapsed time | Active time includes tools and waits. Elapsed time includes owner pauses. Tasks and hosted runs overlap, so durations cannot be summed into wall time. |
| Estimate and measurement | A scenario such as "if half the large reads shrank" is an estimate. A counted before and after is a measurement. Label which one you quote. |

Deduplicate repeated events by provider request ID where available. Prefer one terminal usage record per trial. Keep unpersisted trials separate from session scans and add only proven disjoint counts. Never add a scan to a second view of the same activity. Unknown coverage stays unknown.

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

## Command audit

Run this from a checkout to see how agents read files and run commands there. It reads local Codex and Claude Code transcripts and prints totals only. Use `--helper="npm run verify"` to count your own wrapper as a helper.

```powershell
node "$HOME/.agent-workflow/command-audit.mjs" --hours=168
```

| Kind | Meaning |
|---|---|
| helper | Only the toolkit's scripts or a wrapper you named |
| bounded | Searches, summaries and ranged reads |
| mixed | A compound command. Its output has several causes, so it is counted and never judged |
| largeRead | Only unbounded reads, returning over 8,000 characters. The likeliest place to improve |
| smallRead, other | Everything else |

The kinds come from command text and result size, so they are estimates. They cannot tell whether a read was needed. Removed worktrees, other machines and unsaved sessions are missing. Keep the two clients apart, because they record work differently.

## Compare fairly

Compare similar work and hardware. Track uncached input, peak input relative to the window, tool volume, compactions, verification and quality. Total input includes repeated cached context. Check the provider definition of output. These counts do not establish cost or time saved. Keep transcripts, IDs and machine paths out of project notes. Never start another agent just to measure usage.
