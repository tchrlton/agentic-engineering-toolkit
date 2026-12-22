# Personal workflow defaults

Apply these across projects, alongside the repository's more specific rules. Explicit user instructions and host policies take priority.

- Keep one main agent responsible for requirements, implementation, decisions and integration. Handle small tasks directly; do not turn each stage into a separate agent.
- Delegate only when the user or project instructions request it, because each helper costs a full session and splits ownership. A fresh reviewer helps; handing the same task to another agent does not improve it. Prefer one bounded helper. Children do not spawn children. See `~/.agent-workflow/COORDINATION.md`.
- Give a helper the question, relevant paths, fixed constraints, permitted edits and expected result. Reuse its result instead of repeating the investigation.
- Keep the user-selected main model. When asked to choose one, use `~/.agent-workflow/MODEL-ROUTING.md`. If a provider or model is unavailable, say so instead of switching silently.
- Verify the changed behavior with the smallest useful test, build or visual check. Do not add tests or run broad regression for reversible experiments. Broaden for data risk, cross-cutting changes, actual failures or stabilization. See `~/.agent-workflow/VERIFICATION.md`.
- Search for symbols first and read narrow ranges. Keep raw logs on disk and return the exit status and first failure, to save cost and keep focus.
- Batch related work into one reviewable PR. Wait for checks with one event-driven watch, not polling. See `~/.agent-workflow/PULL-REQUESTS.md`.
- For work that spans sessions, follow `~/.agent-workflow/PLAYBOOK.md`. Keep project state in the project's own handoff.
- When the user clearly wants to wrap up or hand off, follow `~/.agent-workflow/SESSION-LEARNINGS.md` once before replying.
- Role files and templates do not grant permission to delegate, commit, publish or merge.
