# Agent tools

Small Node scripts with no dependencies, installed to `tools/agent/` in a project. Node 22 or later.

| Script | What it does |
|---|---|
| `brief.mjs` | Runs a noisy command, keeps the full log on disk and prints exit status, time, the first failure, its location and the totals, from the last 1 MiB. `--log <file>` summarizes a saved log, including UTF-16 |
| `inputs.mjs` | Says whether an earlier `brief.mjs` run still matches the files: match, docs only, changed or unknown |
| `focus.mjs` | Prints one definition or line range within a small output budget |
| `checkpoint.mjs` | Records outcome, evidence, risk and next action for the next session |
| `prepr.mjs` | The gate before merging. **Merges `origin/<base>` into your branch**, runs the checks the diff needs, writes a receipt |
| `land.mjs` | Squash-merges a PR with `gh`, only when the receipt, checks, reviews and head commit all match. `--dry-run` only reports |
| `port.mjs` | Finds a free dev port, or stops a dev server whose command line references this checkout (a heuristic) |
| `lock.mjs` | Lets one GPU, browser or timing job run at a time across worktrees. `--who` says who holds the slot and since when |
| `compare-frames.mjs` | Compares two folders of screenshots pixel by pixel. Needs Playwright in the project |
| `commit-msg.mjs` | Conventional Commits check for a git hook |

The landing helper blocks skipped checks and missing review data. It accepts neutral results and an empty check list, so configure required checks and review policy on the server. A local receipt can be edited. Only a confirmed merge with a commit counts as complete. Reconcile any queued request before retrying.

`scope.mjs` and `lib.mjs` are shared helpers.

## Reuse a result

`node tools/agent/inputs.mjs` lists the last eight `brief.mjs` runs with their exit code and whether the files still match. Add a run's `.json` path to check just that one. It exits 0 only when the run passed and at most documentation changed, 1 otherwise and 2 for a missing record. Ignored files, dependencies, the environment and hardware are not covered. See [verification](../workflow/VERIFICATION.md#reuse-a-result-only-while-its-inputs-match).

A summary is a reading aid. Its patterns cover common test runners and compilers, so open the log when the excerpt does not explain the failure. A saved log cannot say how its command exited.

## Configure

`agent-tools.json` at the project root. Only `check` is required, and only for `prepr.mjs`.

```json
{
  "base": "main",
  "check": "npm test",
  "rules": [{ "paths": ["^src/save/"], "run": "npm run test:save" }]
}
```

Commands in configuration, brief and lock run through a shell. Use only trusted inputs. Verify process ownership before using `port.mjs --stop`. Check logs for sensitive data before sharing.

By default only Markdown under `docs/` and the root README.md, CHANGELOG.md and LICENSE can skip the main check. Set `docs` to an empty array if documentation is executable or published. `docs` lists the path patterns that count as documentation and skip `check`. `stopCheck` is the fast command for the optional Stop hook. Logs, run records with their command text, receipts and checkpoints go to `.agent-work/`, which ignores itself in git.
