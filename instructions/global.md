# Personal workflow defaults

Apply these across projects, alongside the repository's more specific rules. Explicit user instructions and host policies take priority.

- Keep one main agent responsible for requirements, implementation, decisions and integration. Handle small tasks directly; do not turn each stage into a separate agent.
- Work directly unless the user or project requests delegation. Use one bounded helper at a time. Children do not spawn children. Count owners, helpers and live trials against two shared slots across projects. Stop new launches on a quota error. See `~/.agent-workflow/COORDINATION.md`.
- Give a helper the question, relevant paths, fixed constraints, permitted edits and expected result. Reuse its result instead of repeating the investigation.
- Honor explicit selections. Otherwise use a lower-cost capable model at moderate effort for routine work. Reserve high effort for hard questions. Report unavailable choices without switching silently. See `~/.agent-workflow/MODEL-ROUTING.md`.
- Verify the changed behavior with the smallest useful test, build or visual check. Do not add tests or run broad regression for reversible experiments. Broaden for data risk, cross-cutting changes, actual failures or stabilization. See `~/.agent-workflow/VERIFICATION.md`.
- Search for symbols first and read narrow ranges, to save cost and keep focus.
- Run a noisy test or build once. Save its full output and report its exit status before filtering the log. A pipeline can return the filter's status and hide a failed check. Where installed, use `node tools/agent/brief.mjs <command>` to keep the log and report the check's exit status.
- Batch related work into one reviewable PR. Wait for checks with one event-driven watch, not polling. See `~/.agent-workflow/PULL-REQUESTS.md`.
- For repeat passes, prefer fresh context and the project's compact handoff with acceptance criteria, evidence and next command. Follow `~/.agent-workflow/PLAYBOOK.md`.
- When the user clearly wants to wrap up or hand off, follow `~/.agent-workflow/SESSION-LEARNINGS.md` once before replying.
- Role files and templates do not grant permission to delegate, commit, publish or merge.
