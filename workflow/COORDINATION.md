# Coordinating agents

Use one integration owner for requirements, decisions, shared notes, the PR and the final checks. Helpers, when authorized, own a distinct outcome and set of files.

- Read the current handoff and the newest integration result before repeating a check or route. Mark an older request as superseded when the newer result resolves it.
- Agree on shared interfaces, such as a function signature, a data field or a save format, before dependent edits begin.
- Combine tasks that share files, fixtures or contracts, even indirectly through a shared module or test fixture. If one task would wait on or rebase over another, treat them as one.
- Delegate only when the user or project authorizes it. A helper should own an outcome that can be accepted on its own and save more owner work than its startup and review cost. One is usually enough. Add a second only for another independent result. No nested helpers.
- Reuse concise evidence. Take the helper's delivered result instead of rereading its history, and message it again only when that changes the work.
- Keep independent review for risky integrations. In one audit, late reviews reproduced real defects, while helper startup was a visible cost at a median of about 17.6k uncached input per start. Both are observations from one run.
- Give each helper a bounded brief: one question, its paths, fixed constraints, permitted edits, one acceptance check and the expected result.
- Compare committed branches when work is isolated. Use one shared checkout only when the edits are independent and the coordinator reviews the combined diff.
- Record the revision, dirty state and cache name with every result. A moved HEAD, uncommitted inputs or a mixed cache means the result must be rerun or labeled.
- Run browser, GPU and performance checks one at a time, after integration.
- Keep one reviewable PR per outcome, as in [Pull requests](PULL-REQUESTS.md). Helpers return evidence and do not wait on CI.

Briefs for helpers and specialists are in the toolkit's `prompts/` folder.
