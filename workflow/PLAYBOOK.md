# Agentic engineering playbook

Start with the smallest check that proves the user-visible outcome. One owner integrates the work and delegates only when authorized. See the [resource directory](RESOURCES.md) for background and original sources.

## Choose the smallest useful workflow

| Situation | How to proceed | Evidence to keep |
|---|---|---|
| One clear fix | Reproduce the failure. Change one behavior and run the smallest meaningful check. | Before and after result, plus remaining risk. |
| Unclear or multi-session work | Write a short spec. Separate stable requirements from the changing feature list and progress log. Start with one unblocked item. | Base revision, acceptance case, proof and next command. |
| Independent investigations | When authorized, divide by question or file ownership. Give each writer an isolated checkout and test state. Run GPU measurements serially. | Concise findings, uncertainty and exact paths. One owner integrates. |
| Coupled changes or debugging | Keep shared contracts and dependent hypotheses together. Revisit the plan when evidence contradicts it. | Rejected hypotheses and the observation that ruled each out. |

## Prepare a repeatable start

Check the branch, base, working tree and existing evidence before editing. Use the project’s setup instructions. Reuse installed dependencies when valid. Start the app on a free port with disposable storage, or run the relevant CLI against a fixture. Prove the baseline once. Distinguish a pre-existing failure from a regression.

**Brief for a longer task**

```
Outcome and user-visible acceptance case
Fixed constraints and out-of-scope work
Base revision, owner, allowed paths and dependencies
Setup, baseline result and exact verification command
Evidence location, remaining uncertainty and release authority
```

For a long chain, keep a task-local spec.md, features.json and progress.jsonl together. Use the project’s existing equivalents when present. Preserve acceptance criteria across retries. Start each item unverified and set passes to true only after observing its expected result. Reopen it if the relevant inputs change.

**One feature in features.json**

```
[
  {
    "id": "resume-01",
    "requires": [],
    "action": "Reopen the saved draft after restarting offline.",
    "expected": "The draft is intact and belongs to the same profile.",
    "passes": false,
    "evidence": null
  }
]
```

## Run and verify one outcome

- Keep instructions and stable facts at the front. Append the current diff, failure and decision. Load skills, logs and references only when needed. Correct stale facts at their source.
- Use low effort for extraction, medium for routine implementation and high for hard diagnosis when supported. Keep the selected owner. Reserve batch processing for authorized, independent work that can wait.
- Check the real artifact. Exercise a failure or boundary case, verify the resulting state and check an adjacent behavior. For scenes, inspect motion, native framing and the return route.
- For an authorized independent review, provide the diff, invariants and a failure to try. A different model family can challenge assumptions when requested. Require reproduction or a precise counterexample. Resolve findings before acceptance.
- Move repeated mistakes into the interface, types, actionable lint or a regression check. Remove redundant instructions once coverage is demonstrated. Keep necessary safety and permission rules.

**Challenge a change**

```
Inspect the diff against the stated acceptance case. Try the likeliest failure and one boundary condition. Return a reproducible finding with file, impact and evidence, or state what remains untested. Do not edit, delegate or publish.
```

## Resume without replaying the conversation

Append a short entry after a meaningful check. Keep the latest handoff compact. At restart, compare the saved revision to the current tree and read the last few entries. Resume the next unmet case. Reuse valid evidence and rerun stale checks. Start a fresh thread only when authorized. Verify its model, first activity and files.

**Progress entry**

```
{"item":"resume-01","revision":"<sha>","outcome":"draft restored","evidence":"<label>","risk":"second profile untested","next":"<exact command>"}
```

At integration, review the combined diff and run the project gate against the final head and base. Use one event-driven watch while waiting. Confirm the result and carry the outstanding risk forward. Never infer permission to publish or merge.

## Measure whether the change helped

Start with real failures. Classify a small set by cause before building an evaluation suite. Hold task, environment and acceptance constant. Check the final app or file independently of the transcript. Compare first-attempt success, any success across k trials (pass@k) and success on every trial (pass^k). Track missed defects and human rework alongside speed.

**Outcome scorecard**

```
Task family / revision / device / routing and actual effort
Attempts and outcomes / independent acceptance evidence
Uncached input / cached input / output / review and retry usage
Elapsed time / human rework / missed defects / accepted outcomes
Decision and next regression to add
```

Include rejected attempts and review costs in the numerator. Divide by accepted outcomes only when the denominator is positive and counters are complete. Keep provider units separate. Report spend only with actual billing data. Revisit stale rules, orphaned evidence and unused tools at a milestone before removing anything.
