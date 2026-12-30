# Verification audit

This audit applies Ben Holmes's [It's time to fix your agent's verification loop](https://x.com/BHolmesDev/status/2138010573598032078) (29 December 2026) to this repository. The article argues that review is now the bottleneck because a pass count is not evidence. It recommends a lean suite, fast checks, and robust checks of the rules that govern the code.

- Audited: 2026-12-29 at `7d4aec1`, on Windows 11 with Node 26.14.0.
- Scope: the toolkit's own suite, plus the reusable guidance it installs in other repositories.

## Baseline and result

| Measure | Before (`7d4aec1`) | After (this branch) |
|---|---|---|
| Test files | 11 | 12 |
| Tests | 87 | 89 |
| `npm test` wall time, quiet machine | 41.6 s, 87 pass | not measured, see [timing note](#timing-note) |
| `npm test` back to back at 100% CPU | 480.9 s, 85 of 87 pass | 474.6 s, 86 of 89 pass |
| Slowest file run alone | `test/tools.test.mjs`, 29 tests, 42.0 s | file not changed |
| `npm run check:types` (tsrs) | 6.4 s cold, 2.4 s warm | typed sources not changed |

The suite's wall time equals its slowest file. `node --test` runs files in parallel, but tests inside a file run one after another. `test/tools.test.mjs` alone took 42.0 s, against 41.6 s for the whole suite. The next slowest files took 10.6 s (`test/usage.test.mjs`) and 7.3 s (`test/live-eval.test.mjs`). The type check covers two files and is not part of `npm test`.

### Timing note

The machine ran at 100% CPU from other work during most of this audit. `node -e 1` took from 0.2 s to 13.8 s. To compare like with like, the base commit and this branch ran back to back at that load. Both took about eight minutes, and `prepr records the exact head and base…` alone went from 9.0 s to 151.7 s. Every failure, two on the base and three on the branch, was in `test/usage.test.mjs` and had exit status `null`: a child process hit its 30-second `spawnSync` timeout. The "pilot applies" test also passed against both the base and the changed `tools/usage.mjs` when load dropped. The failures come from load, not from this change. CI on the pull request gives the quiet-machine after number. The new file runs in its own process. It took 4.2 s at moderate load and up to 26 s at peak, both under the critical path set by `test/tools.test.mjs`, so it should not add to wall time.

## Ideas

Status is applies, partly or n.a. (not applicable). The ledger numbers I1–I23 match the plan this audit was briefed from.

| # | Idea | Status | Evidence | Action |
|---|---|---|---|---|
| I1 | Pull requests carry evidence, not a pass count | Applies | The starter PR template asked "How I checked it" with no structure | **Done.** [Report evidence on a pull request](../workflow/VERIFICATION.md#report-evidence-on-a-pull-request) defines Ran, Observed and Not verified. The [starter template](../starter/.github/pull_request_template.md) uses those headings, and [Pull requests](../workflow/PULL-REQUESTS.md) links to the section |
| I2 | Agents copy the tests they find | Applies | The house style here is good to copy: tests drive real CLIs in temporary folders (`test/installer.test.mjs`, `test/usage.test.mjs`) | **Done.** The [starter AGENTS.md](../starter/AGENTS.md) gains a "Testing style" line. The new skill ends by writing that style down |
| I3 | Tests coupled to the implementation | Partly | No snapshot or markup tests found. `test/content.test.mjs` compares the committed guide with a fresh build, which checks a generated artifact. The simulated canvas in `test/tools.test.mjs` ("frame comparisons count alpha-only changes…") encodes the exact `drawImage`, `getImageData` and `putImageData` calls | None now. The canvas test is the one candidate, see I4 |
| I4 | Mocks that don't behave like production | Partly | Fake provider scripts in `test/usage.test.mjs` and `test/live-eval.test.mjs` stand in for paid model calls, which CI cannot make, and they check only the adapter contract. The simulated canvas stands in for a real browser | Keep the provider fakes. Deferred: replace the canvas stand-in with one optional Playwright check when a browser is available, or delete it if `identical intact frames…` already covers the contract |
| I5 | Surfaces nobody agreed to test | Partly | No written scope. All 11 files cover shipped code or published content | Deferred to the owner: list in-scope surfaces in `CONTRIBUTING.md` using the new skill's step 2 |
| I6 | Measure before and after | Applies | Table above | **Done** for this change. The skill requires it in other repos |
| I7 | A reusable audit kept as a skill | Applies | No test-gardening skill existed | **Done.** [`skills/test-garden`](../skills/test-garden/SKILL.md), registered in `toolkit.json`, the catalog and the guide. Install it with `node bin/toolkit.mjs install <repo> skill/test-garden` |
| I8 | Modern test runner | N.a. | Already `node:test`, with no runner dependency | None |
| I9 | Lint and type-check caching | Partly | No linter. tsrs checks two files in 6.4 s cold and 2.4 s warm, and runs only in CI's hybrid job | None. Too small to need a cache |
| I10 | Shard or parallelize; let an agent tune CI time | Applies | `test/tools.test.mjs` takes 42.0 s of the 71.1 s summed across files and bounds the wall time. The CI matrix is already parallel by OS and Node version | Deferred, highest value next: split `test/tools.test.mjs` by tool (`prepr`, `brief` and `inputs`, `port` and `lock`, transcript usage, frames) into separate files so they run in parallel, then compare three runs before and after. Separately, the 30-second `spawnSync` timeouts in `test/usage.test.mjs` fail under heavy load |
| I11 | Rust linters | N.a. | No linter configured | None |
| I12 | Modern type checker | Applies, already done | tsrs adopted on 2026-12-28 (see [decisions](decisions.md)) | None |
| I13 | QA agent environment | Partly | No application or staging environment here. The [verify skill](../skills/verify/SKILL.md) is the reusable piece for other repos | None here |
| I14 | Screenshots or recordings on UI pull requests | Applies | The only UI is the generated guide. `tools/compare-frames.mjs` already compares screenshots | **Done** as guidance in the evidence standard (I1) |
| I15 | Post-merge staging QA with a revert path | N.a. | The only deployment is the guide on GitHub Pages, published from a checked main | None |
| I16 | QA flow as a versioned spec | Partly | `workflows/engine.mts` has fixed routes, and `delivery` already includes `verify`. The queue records steps but runs no browser and has no staging target, so a QA route would only rename `verify` | Deferred until a host integration can post screenshots: add a `qa` route (verify, review, approval) to `workflows/engine.mts` and `npm run build:types` |
| I17 | Property testing | Applies | The usage gate (`tools/usage.mjs`) admits jobs to two shared slots with stop and reset rules. Its tests were six scenarios | **Done.** [`test/usage-gate.test.mjs`](../test/usage-gate.test.mjs) runs every reachable state and operation (12 states) against the real gate, plus ten seeded random sequences. It uses `node:test` and a small seeded generator, so no new dependency. `reset()` is now exported from `tools/usage.mjs` so the test can call it |
| I18 | Round-trip properties | Partly | The guide embeds Markdown sources and `test/content.test.mjs` checks the round trip for skills only | Deferred: extend that check to every chapter in `guide/chapters.json` |
| I19 | Model checking for races | Partly | An exhaustive walk of every interleaving of two main reserves, one helper reserve, a stop and a reset, one atomic file call per step, explored 1,993 states. See [finding](#reset-race) | Not committed. Owner decision below |
| I20 | Models drift from code | Applies | The interleaving model was hand-written from `tools/usage.mjs` | This is why the committed property test drives the real gate and the interleaving model was left out |
| I21 | Checkers guard only the rules you write | Applies | The gate's five rules had not been written down | **Done.** The rules are listed in plain words above `step()` in the property test |
| I22 | Verified languages | N.a. | Watch list only | None |
| I23 | Start with easy wins | Applies | | Followed: skill and standard, then one property test. Splitting the slow file is next |

## Proving the property test can fail

Each mutation of `tools/usage.mjs` made both new tests fail. The original passed.

| Mutation | Result |
|---|---|
| Helpers may take either slot | Fails: helper admitted to slot 1 |
| Reset no longer refuses while a lease is held | Fails: stop cleared with a lease held |
| Remove the first stop check in `reserve` | Fails: a full gate during a stop reports busy instead of stopped, so a caller would defer instead of stopping |

## Reset race

The interleaving walk found one sequence the gate allows. `reset` checks that both slots are empty, then removes the stop file, in two separate calls. If a job is admitted and a quota stop arrives between those calls, reset clears the stop while that job holds a slot. In the walk: reset sees empty slots, a helper is admitted, a quota stop is written, and reset then removes the stop while the helper still holds slot 2.

The walk also confirmed that no job completes admission after a stop it could see, because `reserve` checks again after taking a slot. Without that second check, the walk found an admission while stopped.

The race needs a manual reset and a quota stop within the same few milliseconds while jobs are launching, so the risk is low. Two options for the owner:

1. Keep the gate as it is and document that reset should run only when nothing is launching.
2. After removing the stop, check the slots again and restore the stop if any are held. That closes this sequence, but admits a job launched during the brief gap.

## Deferred, with the next command

| Idea | Next step | Command |
|---|---|---|
| I10 | Split `test/tools.test.mjs` into per-tool files and compare three runs at matched load | `node --test test/tools.test.mjs` before, then `npm test` three times after |
| I4, I3 | Classify the simulated canvas test with the skill | `node bin/toolkit.mjs install . skill/test-garden --client claude`, then `/test-garden test/tools.test.mjs` in a scratch checkout |
| I5 | Write the in-scope surfaces into `CONTRIBUTING.md` | Owner decision |
| I18 | Round-trip every guide chapter, not just skills | `node --test test/content.test.mjs` |
| I19 | Choose a reset option, then commit the interleaving check next to the fix | Owner decision |
| I16 | Add a `qa` route once a host can attach screenshots | `npm run build:types && node --test test/workflows.test.mjs` |
