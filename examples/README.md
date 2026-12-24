# From a question to a verified handoff

A worker is about to delete an expired queue entry while a second worker renews it. The team needs a decision before writing a ticket.

1. Start the [architecture example](../workflows/README.md). The threat is deletion after renewal. Choose a queue-owned conditional deletion, then pause for the owner.
2. After approval, record the requirement. Given an active lease, when cleanup sees an old snapshot, the queue must preserve the entry. A retry must leave the renewed lease intact.
3. Draft the handoff with an explicit negative check. A worker should attempt cleanup twice against a stale version. Confirm the renewed record is still retrievable. Leave deployment and external submission out of scope.
4. Run the [evaluation fixture](../evals/README.md) to check the mechanics of scoring. Add an independent test of the actual queue before claiming that a real system passed.
5. Record the result with the [outcome scorecard](../prompts/outcome-scorecard.md). If a case fails, reduce it to an original, publishable regression fixture.

## Review a change in an existing repository

From the toolkit checkout, substitute a trusted project path. Choose a project with a small unstaged diff. Check the preview for collisions before continuing.

```text
node bin/toolkit.mjs preview ../my-project skill/review --client codex
node bin/toolkit.mjs install ../my-project skill/review --client codex
node bin/toolkit.mjs audit ../my-project skill/review --client codex
```

Expect `same` for the skill and license. Start a fresh Codex session in the project. For Claude Code substitute `--client claude` throughout and invoke `/review` if it resolves to the installed skill. If the name collides with a built-in command, use the full file path and ask the client to read that file.

```text
$review Inspect the unstaged diff only. The CSV importer must reject duplicate
headers before writing any rows. Trace the failure path. Give one input that
would reveal a partial write and name the check that could prove it.
Do not run commands, edit, delegate or post.
```

Replace the CSV condition with your actual invariant. For this example, try a header of `id,id` with a row of `1,2`. A useful review locates validation relative to the first write and identifies how to check zero persisted rows. A code trace alone leaves runtime behavior unverified.

## Try the same standard on a documentation site

Use the [task brief](../prompts/task-brief.md) without installing anything. Ask for a renamed heading to preserve its old deep link. Open the built page at the old fragment, check the intended section and try a nonexistent fragment. A build that exits successfully cannot establish where the browser landed.
