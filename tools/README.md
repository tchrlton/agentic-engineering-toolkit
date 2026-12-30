# Agent tools

Small Node scripts with no dependencies, installed to `tools/agent/` in a project. Node 22 or later.

| Script | What it does |
|---|---|
| `coverage.mjs` | Checks a frozen plan against runner receipts. Try `node tools/agent/coverage.mjs plan.json receipts.json` after installation. See the correction exercise in the toolkit field guide. |
| `brief.mjs` | Runs a noisy command, keeps the full log on disk and prints exit status, time, the first failure, its location and the totals, from the last 1 MiB. `--log <file>` summarizes a saved log, including UTF-16 |
| `inputs.mjs` | Says whether an earlier `brief.mjs` run still matches the files: match, docs only, changed or unknown |
| `focus.mjs` | Prints one definition or line range within a small output budget |
| `checkpoint.mjs` | Records outcome, evidence, risk and next action for the next session |
| `prepr.mjs` | The gate before merging. **Merges `origin/<base>` into your branch**, runs the checks the diff needs, writes a receipt |
| `land.mjs` | Squash-merges a PR with `gh`, only when the receipt, checks, reviews and head commit all match. `--dry-run` only reports |
| `port.mjs` | Finds a free dev port, or stops a dev server whose command line references this checkout (a heuristic) |
| `lock.mjs` | Lets one GPU, browser or timing job run at a time across worktrees. `--who` says who holds the slot and since when |
| `usage.mjs` | Shares two foreground model slots and a quota stop across projects |
| `compare-frames.mjs` | Compares two folders of screenshots pixel by pixel. Needs Playwright in the project |
| `commit-msg.mjs` | Conventional Commits check for a git hook |

The landing helper blocks skipped checks and missing review data. It accepts neutral results and an empty check list, so configure required checks and review policy on the server. A local receipt can be edited. Only a confirmed merge with a commit counts as complete. Reconcile any queued request before retrying.

`scope.mjs` and `lib.mjs` are shared helpers.

## Limit concurrent model jobs

Run these from a project with the tools module. For a toolkit checkout, replace `tools/agent/` with `tools/`.

```text
node tools/agent/usage.mjs status
node tools/agent/usage.mjs run node owner.mjs
node tools/agent/usage.mjs helper node review.mjs
```

Supply a trusted foreground executable and separate arguments. Use the host's approved model and effort. The wrapper preserves arguments without a shell, forwards standard streams and returns the child status. A busy slot defers the command with a nonzero exit. Only one of the two slots accepts helpers. A wrapped owner can launch a helper, which cannot launch further wrapped jobs. Live collection reserves its own slots per trial. Run the collector directly.

The local pool defaults to `~/.agent-usage`. Set `AGENT_USAGE_DIR` to the same absolute private directory for all launchers sharing an allowance. Use separate pools only for independent allowances. Build locks remain separate. The wrapper sees only participating processes. Keep it alive through completion. Detached work, host-managed helpers, other machines and retries inside a provider need host-side controls.

Exit 75 signals quota exhaustion. A failed command with a recognizable rate-limit message on stderr also pauses the pool. Jobs in flight may finish. After verifying recovery and waiting for all jobs to exit, run `node tools/agent/usage.mjs reset`. Never automate reset. Interrupted wrappers can leave a slot occupied. Use `status` to check the PID and start time, verify that the owner and its descendants are gone, then remove only that abandoned slot file.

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
