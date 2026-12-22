# Verification

## Match verification to risk

| Risk | While iterating | Before accepting |
|---|---|---|
| Text, reversible visuals or layout | Inspect the changed state at native display size. | One real screen or interaction. Add small landscape, large text or reduced motion where affected. |
| Rule, balance or timing | Fixed seeds, boundary values, old against new state. | One live success and one rejection path. Record elapsed time in the application, not copied frame counts. |
| Input or accessibility | Real pointer, keyboard focus and a visible action. | Hold across a phase change, cancel, lose focus, release outside, resume and act again. Give distinct feedback with no color-only cue. |
| Saved data, money or offline | Disposable fixtures for old and new data, failure and rollback. | Check durable state before reload, then an offline restart and return. Include a refused write and a second profile that stays unchanged. Never use real user data. |
| Renderer, audio or performance | Matched frames or a short serial trace on the same build, settings and camera. | Compare frame tails, interaction, startup bytes and added draws. Use physical hardware for release claims. |
| Cross-cutting change or a real failure | Reproduce the narrowest failure and isolate the cause. | Expand to affected neighbors and keep a regression case when durable. Full browser and audit runs stay explicit or release work. |

Choose the smallest check that can catch the risk. A reversible experiment needs only a focused check. Broaden it for data risk, cross-cutting changes, real failures or stabilization. Keep creative quality in scope: look at the result in motion and at play size, and use it once without instrumentation.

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

## Prevent slow or flaky browser and CI repeats

- **Wait on readiness, not time.** Wait for the destination state, then the stored value, using the app's own ready signal such as a loaded route, usable controls or an active worker. Avoid fixed sleeps and repeated stable-frame waits. Keep every assertion and real input.
- **Share the fixture.** Build one lightweight replay or saved-data fixture for related routes instead of replaying the same setup in each test.
- **Run heavy routes serially.** Competing GPU, WebGL, offline-worker and timing checks interfere with each other, including through file selection and worker settings. Scope extra time to the slow route rather than raising a global limit. A passing retry is not a diagnosis.
- **Right-size, then confirm for real.** Replay logic at a smaller size or fixed ticks, which suits software-rendered CI. Confirm layout, touch targets and frame pacing at true size, and release claims on a real device. Keep one unaccelerated input path for motion and hit testing.
- **Estimate, not promise.** In one audit, 7 of 25 pull request workflows failed in browser tests, and 82 of their 119 minutes ran with no agent working. Preventing half of the most exposed time was estimated at about 20 minutes. That is retrospective opportunity, not measured savings.

## Serial browser and GPU evidence

- Run browser, GPU and timing checks one at a time. Parallel runs can invalidate frames and measurements. Heavy routes that compete for the GPU or a worker run serially even when logic checks do not.
- Check the size and device that matter. Replay logic at a reduced size, then inspect one real screen at true display size. Confirm touch, thermal behavior, audio unlock and suspend or resume on a physical device, and label emulated results as emulated.
- Label each run with its start and finish revision, dirty state and cache name. Without them, say the build is unknown.
- Review one contact sheet first. Open a full-size frame only for a detail the sheet cannot resolve, such as a grip, a touch target or a small shift.
- For interruption checks, record visibility, freeze and resume events. Claim a freeze only when the page observed one, and label simulated events separately.
- Ask a visual helper for one artifact and one acceptance check. The coordinator runs the shared comparison once, after integration.

The `tools` module has `lock.mjs` for running one heavy job at a time and `compare-frames.mjs` for screenshot differences.
