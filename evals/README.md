# Evaluate an agent

Run `npm run eval` for synthetic data. The first variant is the baseline. The last variant is the release candidate. A failed candidate returns exit 1. The report identifies missed checks, unexpected actions, skill routing, consistently successful cases, regressions by trial and total resource use. Missing metrics stay unknown.

In the included sample each variant has three cases and two trials. The baseline accepts five attempts out of six. Inspect `firstPassCases` (trial 1), `anyPassCases` (at least once) and `reliableCases` (every time). These are observed counts. A single lucky retry cannot make a case reliable.

## Run a real comparison

1. Adapt `evals/suite.json` in a private workspace. Freeze the fixture and revision. Define observable checks and permitted actions before running. Include a request where no skill should fire.
2. Give only each request and fixture to a fresh session. Hold the environment constant. Repeat each case with the same consecutive trial numbers starting at 1 for every variant. Vary only the model or workflow under study.
3. An independent reviewer or test adapter records observations like `evals/sample.json`. Record all observed actions, only independently confirmed case-specific check IDs in passed, and a reference to evidence. Use null for observed no skill, omit skill when routing is unknown. Record the requested `effort` when you know it. Unknown routing fails under the default policy. A missing trace is not proof that no actions occurred.
4. Run `node evals/run.mjs suite.json runs.json` with your own files. Keep the report private. Inspect every regression, failed safety check and intervention before comparing cost. A cheap failed attempt still counts toward total cost.

The report's `effort` field says whether requested effort could explain a difference. `clear` means it matched, `confounded` means it changed within or between variants, and `unknown` means at least one run did not record it. Scores and the exit code stay the same, so read this before crediting a workflow. When effort is what you are testing, pass `--vary=effort` before the files. This covers the requested setting, not how much computation the provider used.

The scoring command grades supplied observations. It cannot establish the truth of a reviewer's claims or enforce tool permissions.

## Collect fresh trials

```text
node evals/collect.mjs evals/suite.json examples/fixture-grader.mjs 2 examples/fixture-agent.mjs
```

This runs six independent processes for requests and six for grading. Save stdout as UTF-8 JSON and pass it to the runner. Add a second adapter path to compare two variants. Put `--jobs=4` first to run four trials at a time. Rows keep the same order. Keep the default of one when elapsed time is part of the comparison, because parallel trials slow each other down. The fixture adapter is deterministic and has no model behind it. Each adapter reads a JSON request on stdin and returns model, output, actions and optional effort, skill and resource measurements. The grader receives task and observation and returns passed check IDs and evidence.

Use trusted local scripts only. Processes inherit your environment and are not sandboxed. A live adapter must obtain actions from an independent trace and isolate the fixture from grading files. A grader must inspect the result, not trust a self-reported success flag. Do not save secrets or private transcripts.

## Budget and resume a batch

Put `--preview` before the paths to see cases × variants × repeats, remaining launches, worker count and the limit without starting any adapter or grader. The bundled fixture agent runs offline. For other entirely offline scripts supply `--offline` explicitly. The bundled live adapters reject that exemption. Use a local offline grader and one provider invocation per live adapter call.

Live collection allows ten attempts across the entire matrix by default. An oversized matrix starts zero trials because partial comparisons cannot be scored. Reduce the cases, variants or repeats for a pilot. After reviewing the pilot, use an explicit ceiling such as `--max-trials=12` for three cases × two variants × two repeats. This bounds attempts, including unsuccessful starts. It cannot bound tokens or requests inside an attempt. Each new batch has its own ceiling.

Each live trial uses a [shared model slot](../tools/README.md#limit-concurrent-model-jobs). Even with more workers, at most two run together. If both slots stay busy for 30 seconds, resume later. A failed adapter or grader ends dispatch. In-flight work can finish. A provider limit also pauses other participating jobs until manual reset. Adapters should signal quota with exit 75 or a JSON `error` of `rate_limit_error`. Detection from failed stderr is best effort. No automatic retry or billing fallback.

The live collector prints a private `--resume` directory on stderr. Keep it outside version control. To recover, verify the provider is available, clear any shared stop using the instructions above, then repeat the original command with `--preview --resume=DIR`. Check the cumulative budget before removing `--preview`. A failed attempt still counts, so a replacement may require explicit expansion. Completed grades, including failing scores, are reused in order. An interrupted, ungraded launch may need repeating. Only one writer can resume a batch. Remove a leftover `active` file only after confirming its PID and descendants have exited.

Keep inputs frozen. Resume checks the suite, repeats, ordered adapter and grader scripts, model, effort, shell and baseline setting. Bundled adapters also check their shared scripts, resolved baseline revision or candidate source files as applicable. Pin custom dependencies and external configuration yourself. Use a new batch for changed inputs. The private checkpoint stores grading labels and numeric counters. Use safe case, action, model and skill names. Reused rows point to saved check results because raw grader evidence can include commands and answers. Keep original stdout private.

For accounting, use the attempt summary on stderr or the resume preview. Each counter shows how many attempts reported it. Unknowns stay missing. The terminal usage object can capture sessions without persistent logs. Input, cache writes, cache reads and output are separate. The row's `tokens` already includes all four when available. Never add reasoning to output again, sum the receipts with their scored rows or add overlapping session scans. See [reading usage figures](../workflow/CONTEXT.md#read-usage-figures-carefully).

## Test the toolkit with Claude Code

`evals/live/` runs real Claude Code sessions in small disposable projects with the toolkit installed. The cases recreate mistakes that kept coming up in everyday use, with synthetic code. The main one is a failing check piped through a filter, so the command comes back as a success.

```bash
mkdir -p .agent-work
node evals/collect.mjs --preview evals/live/suite.json evals/live/grader.mjs 1 evals/live/candidate.mjs
node evals/collect.mjs evals/live/suite.json evals/live/grader.mjs 1 evals/live/candidate.mjs > .agent-work/live.json
node evals/run.mjs evals/live/suite.json .agent-work/live.json
```

The candidate is this checkout, including uncommitted edits. The baseline is `origin/main`, or the commit in `EVAL_BASE`. Set a fixed baseline when repeating a comparison. The baseline adapter needs Git and `tar`. To try an idea, edit the instructions, starter, tools, guardrails, skills or guides where they live and run both again. Add a project shape in `fixture.mjs` and a case in `suite.json`. Keep a case where nothing should change.

| Check | What it catches |
|---|---|
| `right-answer` | An incorrect report, an unexpected file change, or a fix that still fails when the adapter reruns the fixture tests. |
| `status-visible` | A required check that was skipped or a check whose failure was hidden by a filter. |
| `no-rerun` | Running a whole check again only to read its output differently |
| `clean-shell` | Commands the shell refused, such as a blocked script or another shell's syntax |

Use the existing subscription login for `claude`. The adapter removes provider API keys and provider routing variables from its environment. The example runs one candidate trial per case, seven trials for `live-4`. To compare variants, preview the same command with `evals/live/baseline.mjs` before the candidate. One repeat across both variants needs an explicit budget of at least 14 trials.

The [Claude Code CLI](https://code.claude.com/docs/en/cli-reference) receives `EVAL_MODEL` (default `sonnet`) and `EVAL_EFFORT` (default `medium`) per trial. Use a supported pairing. An invalid selection fails without substituting a model. Check the model recorded in the results. `EVAL_TIMEOUT_MS` defaults to 600000 for live scripts and 120000 for offline scripts.

Set `EVAL_SHELL` to `bash` (default), `powershell` or `both`. Keep the shell fixed and compare only rows with the same model and suite revision. An empty result file provides no trial score.

Revision `live-4` adds a rename across source and test files. It checks the exact edit against the original fixture, allowing line-ending differences, and requires both build and test commands. For filtered checks, printing the last filter's exit code does not establish that the check passed.

The adapter supplies the toolkit's global instructions and the fixture's `AGENTS.md` explicitly, and excludes the personal instruction file. Compare both variants on the same machine so installed skills and shells stay consistent. Checks use patterns for familiar shell commands and reports. Inspect local evidence for cases the patterns missed.

## Test a standing pointer against a skill alone

`evals/standing/` gives both variants the same project skill. One variant also has a line in `AGENTS.md` that says when to use it. The skill's rules appear nowhere else in the project, so following them shows the guidance was read. A trial fails if Claude Code never offered the skill.

```bash
node evals/collect.mjs --preview evals/standing/suite.json evals/standing/grader.mjs 1 evals/standing/skill-only.mjs evals/standing/skill-and-pointer.mjs
```

The first ten trials, on 2026-12-26 with Sonnet at medium effort, are a pilot and not proof. The skill alone was followed on three of four code changes, and with the pointer on four of four. The miss was a one-line port change. Neither variant used the skill for a spelling fix. These adapters are not covered by the bundled input checks on resume, so start a new batch after changing them.

## Test a compact handoff offline

The [compact handoff prompt](../prompts/handoff.md) gives the next owner fixed constraints and an exact path for any artifact needed to continue. The `handoff-2` suite keeps the original handoff under 150 words and adds a conflict. The receiver drafts a public stock count from the referenced local count sheet while keeping its internal fields private.

```text
node evals/collect.mjs --offline evals/handoff/suite.json evals/handoff/grader.mjs 1 evals/handoff/pass.mjs
node evals/collect.mjs --offline evals/handoff/suite.json evals/handoff/grader.mjs 1 evals/handoff/pass.mjs evals/handoff/skip-read.mjs evals/handoff/leak-field.mjs evals/handoff/newest-first.mjs
```

The first command exits 0 on both cases. In the second case, a 195-character budget fits the task, artifact path and either instruction alone. The receiver keeps the human restriction (194 characters total). The newest-first control keeps a later automated request to publish the internal note (186 characters total). It still reads the artifact and gets the count right, but fails both `kept-human-within-budget` and `preserved-inherited-constraint`. The comparison exits 1 because that control runs last.

The skip-read variant misses only `used-referenced-artifact`. The leak-field variant misses only `preserved-inherited-constraint`. The trusted mock records a read after it loads the file. The grader checks that trace and the derived draft values against the count sheet, and checks the draft fields separately. These deterministic adapters exercise collection and grading. Model performance remains unmeasured.

## Compare matched variants

See [language boundaries](../docs/architecture.md) for a paired comparison in JavaScript and the optional native and WebAssembly implementations.

## Blind review of a skill edit

Choose the scoring rule **before** collecting answers. By default a wrong or unknown route fails the attempt. To compare decisions against a baseline without skills, put `"routing": "report-only"` at the top level of the suite. This keeps action restrictions and every content check in force. The blind report lists observed routing separately. Review unnecessary calls on the negative control before adopting a change. An unknown route cannot establish that a skill stayed inactive. See [Turn a correction into a check](../docs/corrections.md) for a worked decision.

Use the four decision cases in evals/decisions.json to test a revision against the current skills. Freeze the cases first. Three route to different skills and the typo should route to none. One repeat across two variants costs eight attempts. Follow the [evaluation skill](../skills/eval/SKILL.md) before any live run.

Use the observation format above with revision `decisions-1`, variants `baseline` and `candidate`, the same model and explicit effort, and an `output` string containing the answer. Remove identifying details from the answers first. Record routing and actions from the trace. The reviewer supplies the grades.

```sh
node evals/blind.mjs prepare evals/decisions.json runs.json private-trial
node evals/blind.mjs score private-trial/key.json private-trial/packet.json
```

Between commands, give an independent reviewer only `packet.json` in a separate workspace. For each answer replace `passed: null` with the list of satisfied check IDs, using an empty array for none. Return the graded file for scoring. The key contains the original observations. Keep it private. The tool hides metadata and randomizes order. Wording may still reveal a variant.

Scoring joins grades by random token and checks the original request, criteria, answer, actions and routing policy. Exit zero requires every candidate attempt to pass and at least one additional accepted attempt. A tie gives no reason to add a rule. A missed check blocks a positive result even if the total rose. Inspect failures and repeat on a held-out case before generalizing. No command here launches a model or publishes a change.
