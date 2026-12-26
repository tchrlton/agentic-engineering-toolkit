# Coordinating agents

Use one integration owner for requirements, decisions, shared notes, the PR and the final checks. Helpers, when authorized, own a distinct outcome and set of files.

- Read the current handoff and the newest integration result before repeating a check or route. Mark an older request as superseded when the newer result resolves it.
- Agree on shared interfaces, such as a function signature, a data field or a save format, before dependent edits begin.
- Combine tasks that share files, fixtures or contracts, even indirectly through a shared module or test fixture. If one task would wait on or rebase over another, treat them as one.
- Work directly by default. When the user or project authorizes delegation, use one bounded helper at a time, including reviewers. Finish or retire it before starting another. A helper should save more owner work than its startup and review cost. Helpers never delegate.
- Reuse concise evidence. Take the helper's delivered result instead of rereading its history, and message it again only when that changes the work.
- Keep independent review for risky integrations. Compare review cost with defects caught.
- Give each helper a bounded brief: one question, its paths, fixed constraints, permitted edits, one acceptance check and the expected result.
- Compare committed branches when work is isolated. Use one shared checkout only when the edits are independent and the coordinator reviews the combined diff.
- Record the revision, dirty state and cache name with every result. A moved HEAD, uncommitted inputs or a mixed cache means the result must be rerun or labeled.
- Run browser, GPU and performance checks one at a time, after integration.
- Keep one reviewable PR per outcome, as in [Pull requests](PULL-REQUESTS.md). Helpers return evidence and do not wait on CI.

Briefs for helpers and specialists are in the toolkit's `prompts/` folder.

## Share the launch budget

Count owners, helpers and live evaluations together across projects using the same allowance. Start with two concurrent jobs total. Defer the rest. At the first quota or rate-limit error, stop new launches across that group, save completed work and verify recovery before resuming. Never loop on the error or change payment routes. Build and GPU locks protect separate resources.

Where the tools module is installed, wrap a foreground command with `node tools/agent/usage.mjs run <program> ...` or use `helper` for an authorized child. The toolkit's live collector already claims slots. For a host that launches its own sessions, coordinate in the host or keep a shared count manually. A detached submission releases its local slot as soon as the submitting process exits.
