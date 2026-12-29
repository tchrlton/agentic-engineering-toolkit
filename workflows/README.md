# Run a workflow

From the toolkit checkout, run `npm run demo` with Node 22+ to simulate each route offline without launching agents.

For real work, the queue saves one job at a time in the Git-ignored `.agent-work` folder. Use the job name to resume work in another session on the same machine.

## Try a decision

```text
node workflows/queue.mjs cleanup new architecture codex "Expire unclaimed jobs without interrupting active work"
node workflows/queue.mjs cleanup 0 complete refine "Unclaimed for 24 hours. Active lease excludes a job."
node workflows/queue.mjs cleanup 1 complete architect "Queue owns leases and can check them atomically."
node workflows/queue.mjs cleanup 2 complete challenge "Renewal race requires a conditional delete."
node workflows/queue.mjs cleanup show
```

At revision 3 the job waits for the decision owner. Only that person should record approval. Use `node workflows/queue.mjs cleanup 3 approve approval "Owner accepted conditional delete"` or reject with a reason. Review the next packet, record a spec with its acceptance checks and finish the handoff.

Each transition requires the current revision, action, exact step name and evidence. A new job needs a new name.

## Choose a route

| Route | Use it for |
|---|---|
| architecture | Design alternatives through a draft ticket |
| delivery | Ticket through implementation, verification and a PR draft |
| review | Independent critique and findings |
| bug | Reproduction, diagnosis, approval and repair |
| parallel | Two bounded investigations followed by one integration |
| research | Source collection, claim checks and synthesis |
| approval | A proposal that requires a human decision |
| background | Leave a request for another session and track acknowledgement |
| recovery | Diagnose failure before retrying work |
| maintenance | Repeated audits using a fresh job name per scheduled run |
| evaluation | Trial scoring, review and follow-up |

Use fail with the observed error, then retry for that same step with the remediation. The queue never retries automatically. Rejection ends the job. Parallel branches can return in either order. Read the latest revision before recording each result.

Use `show` for the current [compact packets](../integrations/README.md) and `node workflows/queue.mjs cleanup history` for the complete local record. Review a blocked step there before retrying. Parallel steps describe independent work. The owner can perform both directly or use one authorized helper alongside the owner.

Use a private directory. Requests and evidence are plain text in files, command history and output. Supply redacted labels instead of secrets. The queue creates a local ignore file, which cannot hide files already tracked.

This is a local coordination log. Anyone with write access could change it. It does not authenticate approvers, run arbitrary instructions, schedule a service or grant permissions. Use the [integration guide](../integrations/README.md) to transfer a step.
