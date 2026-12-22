# Agent tools

Small Node scripts with no dependencies, installed to `tools/agent/` in a project. Node 22 or later.

| Script | What it does |
|---|---|
| `brief.mjs` | Runs a noisy command, keeps the full log on disk, prints exit status, time and the first failure |
| `focus.mjs` | Prints one definition or line range within a small output budget |
| `checkpoint.mjs` | Records outcome, evidence, risk and next action for the next session |
| `prepr.mjs` | The gate before merging. **Merges `origin/<base>` into your branch**, runs the checks the diff needs, writes a receipt |
| `land.mjs` | Squash-merges a PR with `gh`, only when the receipt, checks, reviews and head commit all match. `--dry-run` only reports |
| `port.mjs` | Finds a free dev port, or stops a dev server that belongs to this checkout |
| `lock.mjs` | Lets one GPU, browser or timing job run at a time across worktrees |
| `compare-frames.mjs` | Compares two folders of screenshots pixel by pixel. Needs Playwright in the project |
| `commit-msg.mjs` | Conventional Commits check for a git hook |

`scope.mjs` and `lib.mjs` are shared helpers.

## Configure

`agent-tools.json` at the project root. Only `check` is required, and only for `prepr.mjs`.

```json
{
  "base": "main",
  "check": "npm test",
  "rules": [{ "paths": ["^src/save/"], "run": "npm run test:save" }]
}
```

`docs` lists the path patterns that count as documentation and skip `check`. `stopCheck` is the fast command for the optional Stop hook. Logs, receipts and checkpoints go to `.agent-work/`, which ignores itself in git.
