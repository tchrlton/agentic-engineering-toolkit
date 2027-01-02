# Changelog

## Unreleased

- The guide shows its chapter while the page loads, keeps the current chapter in view in the sidebar, names it in the tab and fits phones better.
- Suggest the closest module when a name is mistyped, and read "hand work to another agent" as a handoff in `toolkit find`.
- Rank guide search by chapter title, then heading, then text. Separate words match in any order. Press `/` to search and Enter to open the first result. Back returns to the results.
- Add `toolkit find <task>` to suggest modules from a plain description, such as `find merge my PR safely`. The skill catalog now explains how to offer several backends in one skill and how to hand made work to a fresh-context reviewer.
- Add a live comparison of a skill alone against the same skill with a standing pointer in `AGENTS.md`.
- Evaluation reports flag runs whose requested effort differs. Live trials record it. Pass `--vary=effort` to compare effort on purpose.
- Add a [goated prompts](prompts/goated/README.md) section with Theo's ten codebase agent prompts and four everyday diff prompts.
- `brief.mjs` reports the first failure's own block, its location and the totals, reads saved and UTF-16 logs, and records each run's inputs. It warns when a command exits 0 but its totals report failures.
- `lock.mjs` names the process holding the slot. Add `--who` to ask without waiting and `--name` to label a job.
- Add `inputs.mjs` to say whether an earlier run still matches the files, and `command-audit.mjs` to count how agents read files in a checkout.
- Add context advice for images, helper handoffs and saving state before a compaction.
- Add steps for evaluating an output filter, and a [tried and not adopted](research/not-adopted.md) page covering RTK, Context Mode and tokf.
- Add a disposable install walkthrough, offline chapters for every skill and a dated research index.
- Harden backup handling, local state, verification and merge checks. Skipped checks block the landing helper.
- Leave role models and effort to the host. Make PR landing explicit-only. Omit guardrails from Codex-only module selections.
- Replace the optional Stop hook retry counter with one continuation and suppress project logs.
- Require consecutive trial numbers from 1 and known grader check IDs. Report first, any and all-trial success.

## 0.2.0

- Add eight skills, a local workflow queue, host packets and repeatable evaluations.
- Separate game-specific work and retire bundled third-party skills. The installer no longer accepts the old pack and ideation names. Existing copies stay in place.

## 0.1.0

First public release for Claude Code and Codex.

- Explore architecture, record a decision and prepare an authorized handoff.
- Preview, install and audit selected guides, skills, roles and project tools.
- Search the offline field guide, copy examples and compare skill evaluations.
- Install optional game development skills with their original license notices.
