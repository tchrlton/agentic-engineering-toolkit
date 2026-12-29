# From a question to a verified handoff

A worker is about to delete an expired queue entry while a second worker renews it. The team needs a decision before writing a ticket.

1. Start the [architecture example](../workflows/README.md). Cleanup could delete a job after renewal. Choose a conditional delete that the queue can enforce, then wait for the owner's decision.
2. After approval, record the requirement. If cleanup reads an old snapshot, the queue must keep any entry with an active lease. A retry must leave the renewed lease intact.
3. Include a negative test in the handoff. Have a worker try cleanup twice against a stale version. Confirm you can still retrieve the renewed record. Leave deployment and external submission out of scope.
4. Run the [evaluation fixture](../evals/README.md) to check the mechanics of scoring. Add an independent test of the actual queue before claiming that a real system passed.
5. Record the result with the [outcome scorecard](../prompts/outcome-scorecard.md). If a case fails, reduce it to an original, publishable regression fixture.

## Review a change in an existing repository

Choose a trusted project with a small unstaged diff. Run these commands from the toolkit checkout, replacing `../my-project` with its path. Check the preview for collisions before installing.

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
