# Goated prompts

Prompts from other people that are worth keeping word for word. Our own templates are in [Prompts and templates](../README.md).

## Theo's codebase agent prompts

Ten prompts by [Theo](https://x.com/theo/status/2136193752117252340), posted 24 December 2026. The [full file](theo-codebase-agent-prompts.md) has every prompt ready to copy.

| # | Prompt | What you get | Before you run it |
|---|---|---|---|
| 1 | [Keep agent history for 6 months](theo-codebase-agent-prompts.md#1-keep-agent-history-for-6-months) | Longer history in every agent tool | Run once per machine. Prompts 2, 3, 5 and 9 read that history |
| 2 | [Compute wins](theo-codebase-agent-prompts.md#2-compute-wins) | PRs that cut CPU and RAM use | Theo says to do this one first |
| 3 | [Improve tooling for your agents](theo-codebase-agent-prompts.md#3-improve-tooling-for-your-agents) | PRs that speed up slow tool calls | |
| 4 | [10x win hunt](theo-codebase-agent-prompts.md#4-make-your-codebase-faster-10x-win-hunt-inspired-by-tobi) | Measured performance PRs from a second thread | The follow-up loop has no end. Set one |
| 5 | [Turn your history into evals](theo-codebase-agent-prompts.md#5-turn-your-history-into-evals) | An eval built from real failures | Change "It resets in 4 hours". Keep private history out of fixtures |
| 6 | [Kill slop in your codebase](theo-codebase-agent-prompts.md#6-kill-slop-in-your-codebase) | A report on what can be removed | Makes no code changes |
| 7 | [Save money and improve app perf](theo-codebase-agent-prompts.md#7-save-money-and-improve-app-perf) | One small PR per win | Lets the agent merge easy wins |
| 8 | [Clean up useless PRs and issues](theo-codebase-agent-prompts.md#8-clean-up-useless-prs-and-issues) | A shorter backlog | Waits for approval before closing. Uses about 30 agents at once |
| 9 | [Kill useless unit tests](theo-codebase-agent-prompts.md#9-kill-useless-unit-tests) | One PR that trims the test suite | Runs the full suite 10 times |
| 10 | [Make your CI way faster](theo-codebase-agent-prompts.md#10-make-your-ci-way-faster-and-cheaper) | PRs ranked by time and cost saved | May suggest paid CI platforms |

Several ask for many agents at once. Set a limit that suits your machine, and say whether the agent may push, open PRs or merge.

## Everyday diff prompts

Four short prompts for finishing a change. The author is unknown. The [full file](everyday-diff-prompts.md) has the text.

| Prompt | Use it to |
|---|---|
| [Simplification](everyday-diff-prompts.md#simplification) | Cut code from a diff before review |
| [Incremental commits](everyday-diff-prompts.md#incremental-commits) | Split work into commits people can review |
| [API](everyday-diff-prompts.md#api) | Document a diff and tidy its names. Written for Go |
| [Handoffs](everyday-diff-prompts.md#handoffs) | Turn an agreed plan into a prompt for another agent |

## Add another

Save the original in this folder with its author, link and date. If the author is unknown, say so. Keep the wording unchanged, add it to this page and to [chapters.json](https://github.com/tchrlton/agentic-engineering-toolkit/blob/main/guide/chapters.json), and record it in [provenance](https://github.com/tchrlton/agentic-engineering-toolkit/blob/main/THIRD-PARTY.md).
