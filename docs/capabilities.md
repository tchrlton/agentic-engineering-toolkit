# What you can run

Find your problem in the table. Try the first action, then check the result in the last column. Keep the evidence for next time. Run commands from the toolkit checkout with Node 22+ and Git.

| Problem | First action | What success looks like |
|---|---|---|
| Unsure what installation changes | Run `node examples/first-win.mjs` | A temporary project detects an edit and refuses to replace it |
| A README, standard, or page needs copy | Preview `skill/writing` or read the [writing skill](../skills/writing/SKILL.md) | Readers can find what they need and the prose preserves the source facts |
| A one-off task is vague | Fill in a [task brief](../prompts/task-brief.md) | One observable result and a clear stopping point |
| New sessions repeat setup | Preview `starter` using [project setup](getting-started.md#set-up-a-project) | The project names a working check and preserves existing instructions |
| A change needs review | Try the [review example](../examples/README.md#review-a-change-in-an-existing-repository) | A reproducible finding or a named coverage gap |
| Risky actions need limits | Walk through [guardrails](../workflow/GUARDRAILS.md) | A harmless forbidden operation is denied in the intended client |
| Repeated checks bury errors | Install [tools](../tools/README.md) and run `node tools/agent/brief.mjs node --version` in a Git project | Status and a local log path appear |
| A check may already have run | Run `node tools/agent/inputs.mjs` after using `brief.mjs` | The earlier run is listed as match, docs only, changed or unknown |
| A tool promises shorter output | Follow the [filter steps](../workflow/CONTEXT.md#evaluate-an-output-filter) | A passing and a failing run keep their exit code, location and counts |
| A popular tool looks worth adding | Check [tried and not adopted](../research/not-adopted.md) | You know whether someone tried the tool and what would change the decision |
| A decision spans sessions | Follow the [queue example](../workflows/README.md#try-a-decision) | Revision 3 waits for the owner and produces no work packet |
| Another host needs context | Inspect a [packet](../integrations/README.md) in the queue output | You can see the step and its scope before sending anything |
| A specialist might help | Choose a [role](../workflow/MODEL-ROUTING.md) and write a [helper brief](../prompts/helper-brief.md) | Ownership and evidence are clear before any authorized launch |
| A recurring task needs a rule | Apply one [standard](../standards/README.md) to a past defect | A failing fixture catches the original mistake |
| A green report hides skipped work | Try the [correction exercise](corrections.md) | The same build passes only after both required jobs execute work |
| A change claims to improve results | Run `npm run eval`, then [adapt the fixture](../evals/README.md) | Compare the same cases and see which failed on retry |
| A practice might be outdated | Use the [research ledger](../research/README.md) | An original case could disprove the recommendation |
| Personal defaults vary across projects | Preview `home workflow instructions` using [setup](getting-started.md) | Review the paths and editable seeds before opting in |

The [field guide](../guide/index.html) works offline. Use its search, workflow selector and evaluation worksheet without installing a client. For live services, first check [rollout requirements](roadmap.md).
