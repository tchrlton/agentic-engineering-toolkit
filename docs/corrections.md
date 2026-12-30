# Turn a correction into a check

“Did you run the recovery check, or just read it?” A summary can leave that question open even when every command exited successfully. Try a synthetic release with two required jobs. The recovery job found no tests after a file rename.

**Before** · Both commands exited zero. Ready to release.

**After** · Unit tests ran on r8. Restore ran zero cases. Hold the release, fix discovery and rerun restore on r8.

## Find the decision behind the correction

| Question | Decision for this release |
|---|---|
| [What must survive?](../skills/design-principles/SKILL.md) | People rely on recovery after an upgrade. Save time by reusing valid results. Never count a review as an execution. |
| [What would count as done?](../skills/project-goals/SKILL.md) | Freeze the required jobs and build first. Each job needs a successful exit and a positive count of executed cases on that build. |
| [What would disprove readiness?](../skills/empirical-research/SKILL.md) | Keep both exit codes at zero. Give one job zero executions. If the gate still passes, it cannot tell a skip from success. |

## Try the bad receipt first

From a checkout with Node 22+, run these separately. Neither command starts a model.

```sh
node tools/coverage.mjs examples/coverage/plan.json examples/coverage/skipped.json
node tools/coverage.mjs examples/coverage/plan.json examples/coverage/complete.json
```

The first exits 1 with `1/2 passed on r8` and `restore has no executed work`. The second exits 0 with `2/2 passed on r8`. It models a corrected run that executed one restore case.

Now try a successful restore from the previous build. Predict the result before running it.

```sh
node tools/coverage.mjs examples/coverage/plan.json examples/coverage/stale.json
```

Only the restore build changed to `r7`. Expect exit 1 and `restore has the wrong build`. Counting executions alone would miss this mistake. Run `node --test test/coverage.test.mjs` to repeat all three checks.

## Apply it to your runner

Preview `node bin/toolkit.mjs preview ../my-project tools`. After installation use `node tools/agent/coverage.mjs plan.json receipts.json` in that project. Supply two independent inputs.

- Freeze a plan like `{"build":"r8","required":["unit","restore"]}` before collection. Use an immutable build ID. Deriving the list from finished jobs would hide a missing one.
- Export one row per job from the runner in a JSON array. For example, `{"id":"restore","build":"r8","exit":0,"executed":1}`. Count cases that actually ran. Keep skipped cases out. Fix the selector and regenerate the receipt when discovery fails. Preserve the logs.

Exit 1 means a required result is missing, stale, unsuccessful or empty. Exit 2 means the input is unusable, including duplicate or unexpected jobs. Use the [project tools](../tools/README.md) to check whether earlier work still matches a checkout. A receipt alone cannot authenticate a build, detect a skipped case inside a partly executed job or prove that a restore produced the right bytes. For critical cases, give each its own job and assert the restored state.

## Decide what to keep

Keep a private note with the original choice, correction, evidence and scope. Reduce it to a portable failing case. If a program can recognize the failure, keep the test and explain the reason once. For judgment calls, try one sentence of guidance and compare it with the same task without that sentence. Reserve a different case for the final check and include an ordinary edit that should need no skill.

Use [blind review](../evals/README.md#blind-review-of-a-skill-edit) with routing reported separately. Keep the sentence only if it improves decisions, survives the reserved case and leaves ordinary work alone. Drop the extra wording on a tie. Hold a regression even when the total rises. Keep binding requirements in the contract.

In a live pilot, the same model answered five short requests once with the skills available and once without. Both groups scored 5/5 on decisions. The model never called a skill. These structured requests gave us no evidence for making a call mandatory. We still don't know whether reading the skills would help on harder decisions. The synthetic receipts above test a separate claim about the gate.

## Where the idea came from

[Lauren Tan](https://x.com/poteto/status/2137630422595231887) described three kinds of judgment. Her [diagrams](https://x.com/poteto/status/2137749795133354178) show blinded comparisons for skill edits and checks for skipped work. [Vox](https://x.com/Voxyz_ai/status/2137843243492532241) suggested turning enforceable rules into tests and trying them on past mistakes. The exercise and thresholds here are our own.
