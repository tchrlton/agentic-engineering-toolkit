# Roadmap

Ideas for later. Add one when a real project needs it, then record how it was checked.

| Priority | Proposed skill | Benefit | Already covered by |
|---|---|---|---|
| 1 | `cross-model-review` | Independent adversarial review between Claude and Codex | Partly: `prompts/challenge-a-change.md`, `REVIEW.md` |
| 2 | `performance-audit` | Repeatable profiling and regression analysis | |
| 3 | `code-cleanup` | Behavior-preserving refactoring and dead-code removal | |
| 4 | `architecture-review` | Dependency, maintainability and boundary analysis | |
| 5 | `workflow-audit` | Find wasted tokens, repeated reads and unnecessary checks | Partly: `workflow/CONTEXT.md` |
| 6 | `context-recovery` | Resume interrupted or compacted sessions efficiently | Partly: `workflow/PLAYBOOK.md`, `checkpoint.mjs` |

Done from the original list: `html-visualization` (skill), `session-bootstrap` (`starter` module), `evidence-verification` (`verify` skill and Stop hook), `skill-audit` (`/doctor prompt-audit` and [Evaluating a skill](evaluating-skills.md)).
