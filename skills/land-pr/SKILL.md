---
name: land-pr
disable-model-invocation: true
description: Merge an open PR once its checks pass, reviews are clear and no conflicts remain. Use only when the user has authorized landing that PR.
---

# Land a PR

Loading this skill does not authorize a merge. Needs the toolkit's `tools` module in `tools/agent/` and an authenticated `gh`.

1. Confirm the repository, PR, base and authorization for any local merge and push. Run `node tools/agent/prepr.mjs` on the final branch head, then push only if authorized. It merges the base branch in, runs the checks and records the exact head and base. Skip this if a receipt for the current head and base already exists.
2. Run `node tools/agent/land.mjs <number> --dry-run` and read the decision. If it says not merging, report the reason and stop.
3. Merge. Both routes refuse if the head moved after the check.
   - Connected PR tools, such as T3 Code: read the PR, then squash with `pull_request_merge`, passing the full head SHA as `expectedHeadSha`.
   - Otherwise: `node tools/agent/land.mjs <number>`.
4. Confirm the merged state and commit. A queue acknowledgement leaves the merge pending. Stop any watch on the PR.

If neither route can run, report the missing capability. Do not guess that checks passed.

- Never use `--admin` or `--no-verify`. If a hook or check fails, fix the cause.
- This skill does not resolve conflicts. Report them.
- A routine preview-deployment comment needs no action and never authorizes a merge. Always handle failures, review feedback, conflicts and unclear events.
