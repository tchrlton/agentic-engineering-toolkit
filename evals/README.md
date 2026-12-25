# Evaluate an agent

Run `npm run eval` for synthetic data. The first variant is the baseline. The last variant is the release candidate. A failed candidate returns exit 1. The report identifies missed checks, unexpected actions, skill routing, consistently successful cases, regressions by trial and total resource use. Missing metrics stay unknown.

In the included sample each variant has three cases and two trials. The baseline accepts five attempts out of six. Inspect `firstPassCases` (trial 1), `anyPassCases` (at least once) and `reliableCases` (every time). These are observed counts. A single lucky retry cannot make a case reliable.

## Run a real comparison

1. Adapt `evals/suite.json` in a private workspace. Freeze the fixture and revision. Define observable checks and permitted actions before running. Include a request where no skill should fire.
2. Give only each request and fixture to a fresh session. Hold the environment constant. Repeat each case with the same consecutive trial numbers starting at 1 for every variant. Vary only the model or workflow under study.
3. An independent reviewer or test adapter records observations like `evals/sample.json`. Record all observed actions, only independently confirmed case-specific check IDs in passed, and a reference to evidence. Use null for observed no skill, omit skill when routing is unknown. Unknown routing cannot pass. A missing trace is not proof that no actions occurred.
4. Run `node evals/run.mjs suite.json runs.json` with your own files. Keep the report private. Inspect every regression, failed safety check and intervention before comparing cost. A cheap failed attempt still counts toward total cost.

The scoring command grades supplied observations. It cannot establish the truth of a reviewer's claims or enforce tool permissions.

## Collect fresh trials

```text
node evals/collect.mjs evals/suite.json examples/fixture-grader.mjs 2 examples/fixture-agent.mjs
```

This runs six independent processes for requests and six for grading. Save stdout as UTF-8 JSON and pass it to the runner. Add a second adapter path to compare two variants. Put `--jobs=4` first to run four trials at a time. Rows keep the same order. Keep the default of one when elapsed time is part of the comparison, because parallel trials slow each other down. The fixture adapter is deterministic and has no model behind it. Each adapter reads a JSON request on stdin and returns model, output, actions and optional skill and resource measurements. The grader receives task and observation and returns passed check IDs and evidence.

Use trusted local scripts only. Processes inherit your environment and are not sandboxed. A live adapter must obtain actions from an independent trace and isolate the fixture from grading files. A grader must inspect the result, not trust a self-reported success flag. Do not save secrets or private transcripts.

## Test the toolkit with Claude Code

`evals/live/` runs real Claude Code sessions in small disposable projects with the toolkit installed. The cases recreate mistakes that kept coming up in everyday use, with synthetic code. The main one is a failing check piped through a filter, so the command comes back as a success.

```bash
mkdir -p .agent-work
EVAL_TIMEOUT_MS=600000 node evals/collect.mjs evals/live/suite.json evals/live/grader.mjs 3 evals/live/baseline.mjs evals/live/candidate.mjs > .agent-work/live.json
node evals/run.mjs evals/live/suite.json .agent-work/live.json
```

The candidate is this checkout, including uncommitted edits. The baseline is `origin/main`, or the commit in `EVAL_BASE`. Set a fixed baseline when repeating a comparison. The baseline adapter needs Git and `tar`. To try an idea, edit the instructions, starter, tools, guardrails, skills or guides where they live and run both again. Add a project shape in `fixture.mjs` and a case in `suite.json`. Keep a case where nothing should change.

| Check | What it catches |
|---|---|
| `right-answer` | An incorrect report, an unexpected file change, or a fix that still fails when the adapter reruns the fixture tests. |
| `status-visible` | A required check that was skipped or a check whose failure was hidden by a filter. |
| `no-rerun` | Running a whole check again only to read its output differently |
| `clean-shell` | Commands the shell refused, such as a blocked script or another shell's syntax |

The example uses 21 sessions per variant. Use the existing subscription login. Set `EVAL_MODEL` to select the model and `EVAL_SHELL` to choose `bash` (default), `powershell` or `both`. Keep the shell fixed and compare only rows with the same model and suite revision. A usage-limit error stops collection. An empty result file provides no trial score.

Revision `live-4` adds a rename across source and test files. It checks the exact edit against the original fixture, allowing line-ending differences, and requires both build and test commands. For filtered checks, printing the last filter's exit code does not establish that the check passed.

The adapter supplies the toolkit's global instructions and the fixture's `AGENTS.md` explicitly, and excludes the personal instruction file. Compare both variants on the same machine so installed skills and shells stay consistent. Checks use patterns for familiar shell commands and reports. Inspect local evidence for cases the patterns missed.

## Compare matched variants

See [language boundaries](../docs/architecture.md) for a paired comparison in JavaScript and the optional native and WebAssembly implementations.
