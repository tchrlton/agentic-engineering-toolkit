---
name: test-garden
description: Audit a test suite for tests worth copying, then prune or rewrite the rest with before and after numbers. Use when tests are slow, brittle or written by copying weak patterns.
---

# Garden a test suite

Agents copy the tests they find. Leave the suite in a state you would want copied, and record what that state is.

## 1. Measure the baseline

Record the revision, test count, file count and wall time of the command agents run on each turn, plus CI time if visible. Run it twice and report both runs, because the first one warms caches. Note machine load when timings look noisy. List the ten slowest tests and the file that bounds the wall time.

## 2. Agree the scope

Write down which surfaces must be tested: user-facing flows, saved data, money, permissions and published contracts. Name the surfaces that need no automated tests, such as internal playgrounds or throwaway demos. Get the owner's agreement before deleting tests outside that scope.

## 3. Sort every test file into one bucket

| Bucket | Signs | Action |
|---|---|---|
| Keep | Asserts behavior a user or caller can observe and fails for a real defect | Keep. Point to it as the house example |
| Coupled to the implementation | Snapshots of markup or styles, regexes over generated output, private state, call counts on internal functions | Delete, or rewrite against the observable result |
| Unrealistic mock | Homemade stand-in for a browser, database, network or third-party script that behaves unlike the real one | Replace with the real tool (a browser driver, a disposable database, a recorded fixture) or delete |
| Out of scope | Covers a surface the scope says needs no tests | Delete, or move to an explicit opt-in command |
| Duplicate | Fails only when a neighboring test also fails | Merge into the stronger test |

For each deletion or rewrite, name a defect the remaining suite still catches. Before you trust a rewrite, break the code on purpose and confirm the new test fails.

## 4. Change one bucket at a time

Make each bucket its own commit or pull request. Rerun the agent-facing command after each one. Never weaken an assertion to make a test pass. A deleted test that guarded a real behavior needs a replacement first.

## 5. Record the result

Report a before and after table: tests, files, agent-facing wall time and CI time, with the revision for each. List deleted and rewritten files by bucket, the defect each remaining check catches, and what is still untested. Write the house testing style into the project instructions in a few lines: what to test, what to avoid, and one example file to copy.

Stop and ask before deleting a test you cannot classify, or one that is the only check on saved data, money or permissions.
