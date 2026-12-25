# Tried and not adopted

Popular tools we tested for our own setup and decided against, with the reason and what would change our mind. Check here before repeating a trial.

These are dated results from one machine, not verdicts. Each tool may suit another platform, client or package manager, and a later version may fix what we saw. Run the [filter steps](../workflow/CONTEXT.md#evaluate-an-output-filter) on your own commands before deciding.

| Tool | Version | Tested | Outcome | Main reason |
|---|---|---|---|---|
| [RTK](#rtk) | 1.4.0 | 2026-12-24 | Not adopted | Reported failure for passing checks |
| [Context Mode](#context-mode) | 2.2.24 | 2026-12-24 | Not adopted | Its hook did nothing for one of our two clients |
| [tokf](#tokf) | 0.2.55 | 2026-12-24 | Could not test | No Windows release, and the source build failed |

All three shorten command output before an agent reads it. The setup was Windows 11 with PowerShell 5.1 and Git Bash, Node 26, pnpm, TypeScript, Vitest, oxlint and Playwright, with Claude Code and Codex as clients. We kept [`brief.mjs`](../tools/README.md), a wrapper that is called by name, preserves the exit code and saves the full log.

## RTK

[RTK](https://www.rtk-ai.app/) is a command line tool that filters the output of common commands. Its hooks can rewrite a command so the filter applies automatically.

**What worked.** Its Vitest summary was slightly shorter than ours and also listed the second failure. A broad `git diff` came out 64% smaller, with a printed way to get the full version. Its bypass returned output identical to the original.

**Why we did not adopt it**

- **A passing type check became a failure.** `pnpm exec tsc` exits 0 here. Through RTK it exited 1, because RTK looked for TypeScript in the wrong folder. On code with a real type error, the error message was lost.
- **A passing lint became a failure.** `pnpm lint` was rewritten to run ESLint. The project uses oxlint.
- **Searches failed in one shell.** `rg` in Claude Code's Git Bash is a shell function, so RTK could not find a program to run.
- **Logs lost the useful part.** It could not decode a UTF-16 log, which is what a Windows PowerShell 5.1 redirect writes. From a UTF-8 copy of the same Playwright log, `rtk log` dropped the failing test's name and the totals.
- **The shorter diff was incomplete.** It kept about 15% of the changed lines. `git diff --stat` was far smaller again and does not look like a full diff.
- **Little was left to save.** `git status`, a one-file diff and a file read came out about the same size. Replaying simple Git and search commands from past sessions saved under 1%.

**Not tested.** The rewrite hooks saw sample payloads only, never a live session. Compound commands could not be replayed, so total savings are unknown. No effect on cost or task quality was measured.

**What would change our mind.** A version where passing `tsc` and lint commands still pass through pnpm on Windows, UTF-16 logs are readable, and a matched task costs less with the same result.

## Context Mode

[Context Mode](https://github.com/mksglu/context-mode) keeps large output outside the conversation and lets the agent search it.

**What worked.** Its sandboxed command tool read the UTF-16 log and returned the failing assertion. Indexing and searching the log also found the totals.

**Why we did not adopt it**

- **No automatic help in Codex.** Its hook returned nothing there for the same output.
- **The automatic excerpt hid the failure.** In Claude Code, a sample hook call cut the log to a short excerpt without the assertion or the totals.
- **It has a standing cost.** Nine tool descriptions, about 8,000 characters with instructions, are offered to every session, and the hook added about 0.3 seconds to a call.

**Not tested.** The hooks saw sample payloads only, never a live session.

**What would change our mind.** Frequent open-ended searches through large logs. It is the first one we would try again.

## tokf

[tokf](https://github.com/mpecan/tokf) filters command output using configurable rules.

**Why we could not test it.** There was no Windows release. One source build stopped because a compiler tool was missing, and we did not install one. This says nothing about how well it works.

**Check first.** Its documentation says a failing command exits 0 by default, and `--no-mask-exit-code` turns that off. A check that must fail loudly needs that option.

**What would change our mind.** A Windows release that keeps exit codes.

## What we learned

- Try a passing command first. A filter that turns a pass into a failure costs more than it saves.
- Ask the command for less before adding a filter: `--stat`, `-l`, one test file.
- Count which commands your agents really run. Much of our output came from compound commands, where we could not measure a saving.
- A tool's own savings counter is a claim. Compare it with the raw output.

## Add an entry

Add a row and a section when a trial ends in no. Give the version, date and setup, what worked, what failed, what was not tested and what would change the decision. Separate what you ran from what you read. Leave out private paths, logs and project names. If a later trial succeeds, move the tool to the [register](register.md) and keep a one-line note here.
