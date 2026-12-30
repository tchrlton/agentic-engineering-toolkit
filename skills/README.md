# Skill catalog

Preview any selection with `node bin/toolkit.mjs preview ../my-project skill/refine skill/spec`. Use install in place of preview after reviewing paths. The verification skill requires project setup. The PR landing skill requires the tools module. Check for name collisions with installed skills first. If you know the task but not the skill, describe it: `node bin/toolkit.mjs find merge my PR safely`.

| Skill | Use it to |
|---|---|
| [writing](writing/SKILL.md) | Draft or review docs, standards, product copy, and portfolio text |
| [design-principles](design-principles/SKILL.md) | Resolve a tradeoff using an established project constraint or default. |
| [project-goals](project-goals/SKILL.md) | Rank project outcomes and set an observable acceptance bar for a subsystem. |
| [empirical-research](empirical-research/SKILL.md) | Investigate an uncertain claim using a primary source and a falsifiable experiment. |
| [architect](architect/SKILL.md) | Explore design choices and capture an architecture brief |
| [handoff](handoff/SKILL.md) | Package context and dispatch authorized work |
| [verify](verify/SKILL.md) | Run the project the way a user would. Fill in the steps |
| [land-pr](land-pr/SKILL.md) | Merge an authorized PR safely. Needs the tools module |
| [html-visualization](html-visualization/SKILL.md) | Self-contained interactive explanations |
| [refine](refine/SKILL.md) | Turn a vague feature request into a specific problem before selecting a design |
| [challenge](challenge/SKILL.md) | Stress-test a proposed decision before adopting it |
| [spec](spec/SKILL.md) | Turn an accepted design into testable requirements |
| [review](review/SKILL.md) | Review a concrete change for regressions and missing evidence |
| [eval](eval/SKILL.md) | Compare agent performance across matched task trials |
| [audit](audit/SKILL.md) | Find repeated work and gaps in an agent workflow using a recorded run |
| [optimize](optimize/SKILL.md) | Reduce measured agent cost or latency without weakening acceptance checks |
| [postmortem](postmortem/SKILL.md) | Analyze a failed run or incident after stabilization |
| [test-garden](test-garden/SKILL.md) | Audit a test suite for tests worth copying and prune the rest with before and after numbers |

## Try the decision skills

[Turn a correction into a check](../docs/corrections.md) walks through all three decisions and a failing release gate.

Run `node bin/toolkit.mjs preview ../my-project skill/design-principles skill/project-goals skill/empirical-research`. After reviewing the paths, replace `preview` with `install`. Each skill works alone.

For a faster installer, start with the promise to preserve edits. Define success as a second install that keeps the edited file and restores a missing one. Then try to break the proposed shortcut with an edited file of the same size. If that fails, a favorable timing cannot rescue the shortcut. See the [blind review exercise](../evals/README.md#blind-review-of-a-skill-edit).

## Adding a skill

Give the skill one name that works in both clients: `/name` in Claude Code and `$name` in Codex. The installer writes the same folder for each.

When the same job can run on different tools, such as a local script, an installed app or a hosted service, keep one skill. Add a short **Choose a backend** section that names each option, what it needs and when to pick it, with a default. Ask the agent to record which backend it used, so a later run can repeat it. Split into separate skills only when the steps, not just the tool, differ.

If the skill produces something a person must judge, separate making it from reviewing it. End the making skill by handing its output, the brief and any measurements to a reviewer in a fresh context. The reviewer returns ranked suggestions, and the owner decides which to apply.
