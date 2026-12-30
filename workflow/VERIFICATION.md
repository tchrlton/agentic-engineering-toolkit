# Verification

## Match verification to risk

| Risk | While iterating | Before accepting |
|---|---|---|
| Text, reversible visuals or layout | Inspect the changed state at native display size. | One real screen or interaction. Add small landscape, large text or reduced motion where affected. |
| CLI or API | Use a small fixture and malformed input. | Verify status, output and durable effects. Repeat a request after a simulated interruption. |
| Input or accessibility | Real pointer, keyboard focus and a visible action. | Hold across a phase change, cancel, lose focus, release outside, resume and act again. Give distinct feedback with no color-only cue. |
| Saved data, money or offline | Disposable fixtures for old and new data, failure and rollback. | Check durable state before reload, then an offline restart and return. Include a refused write and a second profile that stays unchanged. Never use real user data. |
| Agent or tool selection | Pair an in-scope request with a similar request that should do nothing. | Inspect the actual action trace and resulting artifact. Check that an embedded instruction could not expand scope. |
| Cross-cutting change or a real failure | Reproduce the narrowest failure and isolate the cause. | Expand to affected neighbors and keep a regression case when durable. Full browser and audit runs stay explicit or release work. |

Choose the smallest check that can catch the risk. A reversible experiment needs only a focused check. Broaden it for data risk, cross-cutting changes, real failures or stabilization.

## Report evidence on a pull request

"Ran 141 tests, all passing" tells a reviewer nothing about the change. Every agent pull request answers three questions, under these headings:

| Heading | Include | Example |
|---|---|---|
| Ran | Each command or route, with the revision and device or browser. Mark which checks were new or changed | `npm test` at `3f2a1c9` on Node 24: 88 pass. New property test for slot admission. |
| Observed | What the change actually did, in the reader's terms. For UI, a screenshot of each changed state at its real size, or a short recording for a flow. For a CLI or API, the relevant output lines | Reserve while stopped throws and leaves both slot files absent. Screenshot of the settings page after saving. |
| Not verified | Each risk the checks did not reach and why, such as platforms, real services, data volume or a flow only a person can judge | Not run on macOS. Live provider quota not exercised. |

Attach screenshots and recordings to the pull request rather than committing them, unless the project keeps visual baselines. Cut logs to the failure or the summary lines. If a check was skipped or failed and was rerun, say so. An empty "Not verified" section is a claim that nothing was left out, so write "nothing known" only after you have looked.

## Evidence-based CI diagnosis

- Read the first failing assertion and the final log lines before changing code. Keep successful logs on disk and return only the failure.
- Classify each failure as a code defect, test timing, environment problem or stale cache before rerunning it.
- For a timing failure, wait for the destination state, then the stored value. A fixed timeout can expire while the app is still on another route.
- Rerun only after an input changes or a flake is documented. A passing rerun alone is not a diagnosis.
- Batch related small changes into one reviewable PR. Run the full required check once when the batch is stable.

```text
git rev-parse --short HEAD          # revision under review
git status --short                  # uncommitted or untracked inputs
git diff --stat <starting-commit>   # combined change since the base
```

The `tools` module has `prepr.mjs` for the final gate on an exact head and base.

## Reuse a result only while its inputs match

A passing result belongs to the files it ran on, and a commit ID alone misses uncommitted edits. Record the commit plus a hash of every uncommitted file at the start and end of the run. Later, give one of four answers.

| Answer | Meaning | Action |
|---|---|---|
| Match | Same content now, even if it has since been committed | Reuse the result and cite it |
| Docs only | Only paths your project counts as documentation differ | Reuse it unless a check reads those files |
| Changed | Something else differs | Rerun the affected check |
| Unknown | Nothing was recorded, files changed during the run, or the commit is missing | Treat it as no evidence |

Never turn unknown into a match. A match covers tracked and untracked files only. Dependencies, environment variables, build caches, services and hardware can still differ, and a flaky check can still flip.

In a project with the `tools` module, `brief.mjs` records this for each run and `inputs.mjs` gives the answer.

## Prove the check can fail

Before relying on a green result, run the same check against a known broken fixture. For a migration, include a record from the prior schema. For retries, simulate a lost response after a successful write and count effects. For a UI, inspect keyboard focus and the visible result at the intended size. Compare stable behavior with the previous version when the contract is unchanged.

Keep a copy of the acceptance criteria outside the implementation. Review changes to fixtures, skipped tests, snapshots and graders alongside the product diff. A passing check with a weakened assertion leaves the original case open.

## Browser and performance evidence

Use matched inputs, device, viewport and build. Serialize competing timing runs. Label emulation and preserve a real interaction path. Wait for observable state, then verify persisted data. Compare screenshots with the tools module when pixels matter. A pixel difference needs interpretation.
